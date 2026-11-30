/* ==========================================================================
   Data loader — reusable JSON loader with cache, timeout and clear errors.

   SCA.Data.load("data/courses.json")  -> Promise<object>
   SCA.Data.getConfig() / getCourses() / getLessons() / getQuiz(id)
   SCA.Data.bootstrap()                -> loads everything the app shell needs

   All learning content lives in /data/*.json. To add content, edit or add
   JSON files — no HTML or JavaScript changes are needed for new courses,
   lessons or quizzes.
   ========================================================================== */
(function (SCA) {
  "use strict";

  var TIMEOUT_MS = 10000;
  var cache = {};
  var inflight = {};

  function DataError(message, file, cause) {
    this.name = "DataError";
    this.message = message;
    this.file = file;
    this.cause = cause;
  }
  DataError.prototype = Object.create(Error.prototype);

  /** Fetch + parse one JSON file. Results are cached for the session. */
  function load(path, options) {
    options = options || {};
    if (!options.force && cache[path]) return Promise.resolve(cache[path]);
    if (inflight[path]) return inflight[path];

    var controller = typeof AbortController !== "undefined" ? new AbortController() : null;
    var timer = controller ? setTimeout(function () { controller.abort(); }, options.timeout || TIMEOUT_MS) : null;

    var p = fetch(path, controller ? { signal: controller.signal, cache: "no-cache" } : { cache: "no-cache" })
      .then(function (res) {
        if (!res.ok) throw new DataError("HTTP " + res.status + " while loading " + path, path);
        return res.text();
      })
      .then(function (text) {
        try {
          return JSON.parse(text);
        } catch (e) {
          throw new DataError("Invalid JSON in " + path + ": " + e.message, path, e);
        }
      })
      .then(function (json) {
        cache[path] = json;
        return json;
      })
      .catch(function (err) {
        if (err instanceof DataError) throw err;
        var msg = err && err.name === "AbortError" ? "Timed out while loading " + path : "Could not load " + path;
        throw new DataError(msg, path, err);
      })
      .then(
        function (v) { clearTimeout(timer); delete inflight[path]; return v; },
        function (e) { clearTimeout(timer); delete inflight[path]; throw e; }
      );

    inflight[path] = p;
    return p;
  }

  var PATHS = {
    config: "data/config.json",
    courses: "data/courses.json",
    lessons: "data/lessons.json"
  };

  var Data = {
    DataError: DataError,
    load: load,
    clearCache: function () { cache = {}; },

    getConfig: function () { return load(PATHS.config); },

    getCourses: function () {
      return load(PATHS.courses).then(function (j) {
        if (!j || !Array.isArray(j.courses)) throw new DataError("courses.json must contain a \"courses\" array", PATHS.courses);
        return j.courses;
      });
    },

    getLessons: function () {
      return load(PATHS.lessons).then(function (j) {
        if (!j || !Array.isArray(j.lessons)) throw new DataError("lessons.json must contain a \"lessons\" array", PATHS.lessons);
        return j.lessons;
      });
    },

    /** Quiz files are named data/<quizId>.json (for example data/quiz-fire-safety.json). */
    getQuiz: function (quizId) {
      var file = "data/" + String(quizId).replace(/[^a-zA-Z0-9_-]/g, "") + ".json";
      return load(file).then(function (q) {
        if (!q || !Array.isArray(q.questions) || !q.questions.length) {
          throw new DataError("Quiz file has no questions: " + file, file);
        }
        return q;
      });
    },

    /** Load everything the app shell needs and build lookup indexes. */
    bootstrap: function () {
      return Promise.all([Data.getConfig(), Data.getCourses(), Data.getLessons()]).then(function (r) {
        var config = r[0], courses = r[1], lessons = r[2];
        var lessonById = {};
        lessons.forEach(function (l) { lessonById[l.id] = l; });
        var courseById = {};
        courses.forEach(function (c) { courseById[c.id] = c; });
        var categoryById = {};
        (config.categories || []).forEach(function (c) { categoryById[c.id] = c; });
        return {
          config: config,
          courses: courses,
          lessons: lessons,
          lessonById: lessonById,
          courseById: courseById,
          categoryById: categoryById
        };
      });
    }
  };

  SCA.Data = Data;
})((window.SCA = window.SCA || {}));

/* ==========================================================================
   Storage — progress kept locally on this device (localStorage).
   There is no account, no backend and no cloud sync.
   ========================================================================== */
(function (SCA) {
  "use strict";

  var KEY = "sca.progress.v1";
  var memory = null; // fallback if localStorage is unavailable

  function dayKey(d) {
    var y = d.getFullYear();
    var m = String(d.getMonth() + 1).padStart(2, "0");
    var day = String(d.getDate()).padStart(2, "0");
    return y + "-" + m + "-" + day;
  }

  function blank() {
    return {
      seeded: false,
      name: "",
      completed: [],     // lesson ids
      bookmarks: [],     // lesson ids
      quizzes: {},       // quizId -> { best, attempts, last }
      activity: {}       // "YYYY-MM-DD" -> minutes
    };
  }

  function read() {
    if (memory) return memory;
    try {
      var raw = localStorage.getItem(KEY);
      if (raw) {
        var parsed = JSON.parse(raw);
        return Object.assign(blank(), parsed);
      }
    } catch (e) { /* ignore */ }
    return null;
  }

  function write(state) {
    memory = state;
    try { localStorage.setItem(KEY, JSON.stringify(state)); memory = null; } catch (e) { /* keep in memory */ }
  }

  var state = null;

  var Store = {
    dayKey: dayKey,

    /** Seed sample progress on first launch so the UI can be previewed. */
    init: function (demo) {
      state = read();
      if (!state) {
        state = blank();
        if (demo) {
          state.completed = (demo.completedLessons || []).slice();
          var offsets = demo.activityMinutesDaysAgo || {};
          Object.keys(offsets).forEach(function (n) {
            var d = new Date();
            d.setDate(d.getDate() - Number(n));
            state.activity[dayKey(d)] = offsets[n];
          });
        }
        state.seeded = true;
        write(state);
      }
      return state;
    },

    get: function () { return state || (state = read() || blank()); },
    save: function () { write(state); },

    reset: function () {
      state = blank();
      state.seeded = true;
      write(state);
    },

    isCompleted: function (id) { return Store.get().completed.indexOf(id) !== -1; },

    setCompleted: function (id, minutes, done) {
      var s = Store.get();
      var i = s.completed.indexOf(id);
      if (done && i === -1) {
        s.completed.push(id);
        Store.addMinutes(minutes || 0, true);
      } else if (!done && i !== -1) {
        s.completed.splice(i, 1);
      }
      write(s);
    },

    isBookmarked: function (id) { return Store.get().bookmarks.indexOf(id) !== -1; },

    toggleBookmark: function (id) {
      var s = Store.get();
      var i = s.bookmarks.indexOf(id);
      if (i === -1) s.bookmarks.push(id); else s.bookmarks.splice(i, 1);
      write(s);
      return i === -1;
    },

    addMinutes: function (minutes, skipSave) {
      var s = Store.get();
      var k = dayKey(new Date());
      s.activity[k] = (s.activity[k] || 0) + Math.max(0, Math.round(minutes));
      if (!skipSave) write(s);
    },

    recordQuiz: function (quizId, percent, minutes) {
      var s = Store.get();
      var q = s.quizzes[quizId] || { best: 0, attempts: 0, last: 0 };
      var isBest = percent > q.best;
      q.best = Math.max(q.best, percent);
      q.attempts += 1;
      q.last = percent;
      s.quizzes[quizId] = q;
      Store.addMinutes(minutes || 0, true);
      write(s);
      return isBest;
    },

    setName: function (name) {
      var s = Store.get();
      s.name = String(name || "").trim().slice(0, 40);
      write(s);
    },

    /** Minutes learned in each day of the current week (Monday first). */
    weekActivity: function () {
      var s = Store.get();
      var now = new Date();
      var mondayOffset = (now.getDay() + 6) % 7; // Mon=0 ... Sun=6
      var out = [];
      for (var i = 0; i < 7; i++) {
        var d = new Date(now);
        d.setDate(now.getDate() - mondayOffset + i);
        out.push({
          minutes: s.activity[dayKey(d)] || 0,
          isToday: i === mondayOffset,
          isFuture: i > mondayOffset
        });
      }
      return out;
    },

    /** Consecutive learning days ending today (or yesterday if today is empty). */
    currentStreak: function () {
      var s = Store.get();
      var d = new Date();
      if (!s.activity[dayKey(d)]) d.setDate(d.getDate() - 1);
      var n = 0;
      while (s.activity[dayKey(d)]) {
        n++;
        d.setDate(d.getDate() - 1);
      }
      return n;
    },

    totalMinutes: function () {
      var a = Store.get().activity;
      return Object.keys(a).reduce(function (sum, k) { return sum + a[k]; }, 0);
    }
  };

  SCA.Store = Store;
})((window.SCA = window.SCA || {}));

/* ==========================================================================
   Navigation — tiny hash router + bottom navigation / desktop sidebar.

   Routes (hash based, so it works inside a Capacitor WebView):
     #/home  #/courses[?cat=id]  #/course/:id  #/lesson/:id
     #/practice  #/quiz/:id  #/progress  #/profile  #/search
   ========================================================================== */
(function (SCA) {
  "use strict";

  var TABS = [
    { id: "home", icon: "home", label: "nav.home", route: "#/home" },
    { id: "courses", icon: "book-open", label: "nav.courses", route: "#/courses" },
    { id: "practice", icon: "target", label: "nav.practice", route: "#/practice" },
    { id: "progress", icon: "bar-chart", label: "nav.progress", route: "#/progress" },
    { id: "profile", icon: "user", label: "nav.profile", route: "#/profile" }
  ];

  // Which tab stays highlighted for each route
  var TAB_FOR_ROUTE = {
    home: "home",
    search: "home",
    courses: "courses",
    course: "courses",
    lesson: "courses",
    practice: "practice",
    quiz: "practice",
    progress: "progress",
    profile: "profile"
  };

  var handlers = {};
  var host = null;
  var token = 0;
  var currentRoute = { name: "home", params: [], query: {}, hash: "#/home" };

  function parse(hash) {
    var h = (hash || "").replace(/^#\/?/, "");
    var qIndex = h.indexOf("?");
    var query = {};
    if (qIndex !== -1) {
      h.slice(qIndex + 1).split("&").forEach(function (pair) {
        if (!pair) return;
        var kv = pair.split("=");
        query[decodeURIComponent(kv[0])] = decodeURIComponent(kv[1] || "");
      });
      h = h.slice(0, qIndex);
    }
    var parts = h.split("/").filter(Boolean).map(decodeURIComponent);
    var name = parts.shift() || "home";
    return { name: name, params: parts, query: query, hash: "#/" + (h || "home") + (qIndex !== -1 ? "?" + hash.split("?")[1] : "") };
  }

  function setActiveTab(routeName) {
    var tab = TAB_FOR_ROUTE[routeName] || "home";
    document.querySelectorAll("[data-tab]").forEach(function (el) {
      if (el.getAttribute("data-tab") === tab) el.setAttribute("aria-current", "page");
      else el.removeAttribute("aria-current");
    });
  }

  function dispatch() {
    var route = parse(location.hash);
    if (!handlers[route.name]) route = { name: "notfound", params: [], query: {}, hash: location.hash };
    currentRoute = route;
    var myToken = ++token;
    setActiveTab(route.name);
    var handler = handlers[route.name];
    var ctx = {
      params: route.params,
      query: route.query,
      host: host,
      isStale: function () { return myToken !== token; }
    };
    window.scrollTo(0, 0);
    try {
      var result = handler(ctx);
      if (result && typeof result.catch === "function") {
        result.catch(function (err) {
          if (!ctx.isStale() && SCA.onRouteError) SCA.onRouteError(err, ctx);
        });
      }
    } catch (err) {
      if (SCA.onRouteError) SCA.onRouteError(err, ctx);
    }
    var main = document.getElementById("main");
    if (main) main.focus({ preventScroll: true });
  }

  var Nav = {
    TABS: TABS,

    register: function (name, handler) { handlers[name] = handler; },

    current: function () { return currentRoute; },

    go: function (hash) {
      if (location.hash === hash) dispatch();
      else location.hash = hash;
    },

    /** Re-run the active route (used after a language change). */
    refresh: function () { dispatch(); },

    back: function (fallback) {
      if (window.history.length > 1) window.history.back();
      else Nav.go(fallback || "#/home");
    },

    /** Build bottom navigation and the desktop sidebar from one list. */
    renderMenus: function () {
      var bottom = document.getElementById("bottom-nav-list");
      var side = document.getElementById("side-nav-list");
      if (bottom) {
        bottom.innerHTML = TABS.map(function (t) {
          return '<li><a class="nav-item" href="' + t.route + '" data-tab="' + t.id + '">' +
            SCA.icon(t.icon) + "<span>" + SCA.t(t.label) + "</span></a></li>";
        }).join("");
      }
      if (side) {
        side.innerHTML = TABS.map(function (t) {
          return '<li><a class="side-link" href="' + t.route + '" data-tab="' + t.id + '">' +
            SCA.icon(t.icon) + "<span>" + SCA.t(t.label) + "</span></a></li>";
        }).join("");
      }
      setActiveTab(currentRoute.name);
    },

    start: function (hostEl) {
      host = hostEl;
      window.addEventListener("hashchange", dispatch);
      if (!location.hash) location.hash = "#/home";
      else dispatch();
    }
  };

  SCA.Nav = Nav;
})((window.SCA = window.SCA || {}));

/* ==========================================================================
   App — screens (views), interactions and start-up.
   Content comes from /data/*.json through SCA.Data; labels come from
   SCA.t(); progress comes from SCA.Store (local device only).
   ========================================================================== */
(function (SCA) {
  "use strict";

  var t = SCA.t, tr = SCA.tr, icon = SCA.icon;
  var APP = { data: null, quizCtrl: null };
  var host = null;

  /* ------------------------------------------------------------------ helpers */
  function esc(s) {
    return String(s == null ? "" : s).replace(/[&<>"']/g, function (c) {
      return { "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" }[c];
    });
  }

  function dayIndex() {
    var now = new Date();
    var start = new Date(now.getFullYear(), 0, 0);
    return Math.floor((now - start) / 86400000);
  }

  function gradStyle(g) {
    g = g || ["#123b73", "#2f6bb5"];
    return "--g1:" + g[0] + ";--g2:" + g[1];
  }

  function formatHours(minutes) {
    var h = Math.round((minutes / 60) * 10) / 10;
    return t("common.hoursShort", { n: h % 1 === 0 ? h.toFixed(0) : h.toFixed(1) });
  }

  SCA.toast = function (message, iconName) {
    var region = document.getElementById("toast-region");
    if (!region) return;
    region.innerHTML = "";
    var el = document.createElement("div");
    el.className = "toast";
    el.setAttribute("role", "status");
    el.innerHTML = icon(iconName || "check-circle") + "<span>" + esc(message) + "</span>";
    region.appendChild(el);
    clearTimeout(SCA.toast._t);
    SCA.toast._t = setTimeout(function () {
      el.classList.add("leaving");
      setTimeout(function () { if (el.parentNode) el.parentNode.removeChild(el); }, 260);
    }, 2600);
  };

  function setView(html) {
    APP.quizCtrl = null;
    host.innerHTML = '<div class="view">' + html + "</div>";
    animate(host);
  }

  /** Animate progress bars and rings after they are in the DOM. */
  function animate(root) {
    requestAnimationFrame(function () {
      requestAnimationFrame(function () {
        root.querySelectorAll("[data-w]").forEach(function (el) { el.style.width = el.getAttribute("data-w") + "%"; });
        root.querySelectorAll(".ring-fg[data-target]").forEach(function (el) { el.style.strokeDashoffset = el.getAttribute("data-target"); });
        root.querySelectorAll("[data-h]").forEach(function (el) { el.style.height = el.getAttribute("data-h") + "px"; });
      });
    });
  }

  function crumbs(items) {
    // items: [{label, href}] last item is the current page
    return '<nav class="crumbs" aria-label="Breadcrumb">' + items.map(function (it, i) {
      var last = i === items.length - 1;
      var part = last
        ? '<span aria-current="page">' + esc(it.label) + "</span>"
        : '<a href="' + it.href + '">' + esc(it.label) + "</a>";
      return part + (last ? "" : '<span class="sep">' + icon("chevron-right", "icon-sm") + "</span>");
    }).join("") + "</nav>";
  }

  function stateBox(kind, iconName, title, text, buttonHtml) {
    return '<div class="state ' + kind + '" role="' + (kind === "error" ? "alert" : "status") + '">' +
      '<div class="state-icon">' + icon(iconName, "icon-xl") + "</div>" +
      '<h2 class="state-title">' + esc(title) + "</h2>" +
      '<p class="state-text">' + esc(text) + "</p>" + (buttonHtml || "") + "</div>";
  }

  function skeleton() {
    return '<div class="view" aria-busy="true" aria-label="' + esc(t("common.loading")) + '">' +
      '<div class="skeleton sk-hero"></div><div class="skeleton sk-row"></div>' +
      '<div class="sk-grid"><div class="skeleton"></div><div class="skeleton"></div><div class="skeleton"></div><div class="skeleton"></div></div></div>';
  }

  /* ---------------------------------------------------------------- course state */
  function courseLessons(course) {
    return course.chapters.reduce(function (all, ch) {
      return all.concat(ch.lessons.map(function (id) { return APP.data.lessonById[id]; }).filter(Boolean));
    }, []);
  }

  /** status per lesson: completed | current | locked | soon */
  function courseState(course) {
    var lessons = courseLessons(course);
    var found = false, done = 0, current = null, status = {};
    lessons.forEach(function (l) {
      var s;
      if (SCA.Store.isCompleted(l.id)) { s = "completed"; done++; }
      else if (l.status === "coming-soon") { s = "soon"; }
      else if (!found) { s = "current"; found = true; current = l; }
      else { s = "locked"; }
      status[l.id] = s;
    });
    return {
      lessons: lessons, status: status, done: done, total: lessons.length,
      pct: lessons.length ? Math.round((done / lessons.length) * 100) : 0,
      current: current
    };
  }

  function overall() {
    var done = 0, total = 0;
    APP.data.courses.forEach(function (c) { var s = courseState(c); done += s.done; total += s.total; });
    return { done: done, total: total, pct: total ? Math.round((done / total) * 100) : 0 };
  }

  function nextLearning() {
    var list = APP.data.courses.map(function (c) { return { course: c, state: courseState(c) }; });
    var started = list.filter(function (x) { return x.state.current && x.state.done > 0; })[0];
    return started || list.filter(function (x) { return x.state.current; })[0] || null;
  }

  function catTitle(id) {
    var c = APP.data.categoryById[id];
    return c ? tr(c.title) : id;
  }

  /* ---------------------------------------------------------------- components */
  function courseCard(c) {
    var s = courseState(c);
    var label, go;
    if (s.total && s.done === s.total) { label = t("course.thumbReview"); go = "#/lesson/" + s.lessons[0].id; }
    else if (s.current) { label = s.done > 0 ? t("course.thumbContinue") : t("course.thumbStart"); go = "#/lesson/" + s.current.id; }
    else { label = t("common.soon"); go = "#/course/" + c.id; }
    return '<article class="course-card" data-go="#/course/' + c.id + '">' +
      '<div class="course-thumb" style="' + gradStyle(c.gradient) + '">' +
        '<span class="badge badge-light">' + esc(t("level." + c.level)) + "</span>" +
        '<div class="thumb-icon">' + icon(c.icon || "book-open", "icon-lg") + "</div></div>" +
      '<div class="course-body">' +
        '<h3 class="course-title"><a href="#/course/' + c.id + '">' + esc(tr(c.title)) + "</a></h3>" +
        '<div class="course-meta"><span>' + icon("clock", "icon-sm") + esc(t("common.min", { n: c.durationMinutes })) + "</span>" +
          "<span>" + icon("list", "icon-sm") + esc(SCA.count(s.total, "common.lessons")) + "</span></div>" +
        '<div class="course-progress-row"><div class="progress-track" role="progressbar" aria-valuemin="0" aria-valuemax="100" aria-valuenow="' + s.pct + '">' +
          '<div class="progress-fill gold" data-w="' + s.pct + '"></div></div><span class="pct">' + s.pct + "%</span></div>" +
        '<button class="btn btn-primary btn-sm" data-go="' + go + '">' + esc(label) + "</button>" +
      "</div></article>";
  }

  function adSlot() {
    return '<aside class="ad-slot" aria-label="' + esc(t("home.adLabel")) + '">' +
      '<span class="ad-label">' + esc(t("home.adLabel")) + "</span>" +
      '<div class="ad-box">' + esc(t("home.adText")) + " · 320 × 100</div></aside>";
  }

  function sectionHead(title, sub, linkHtml) {
    return '<div class="section-head"><div><h2 class="section-title">' + esc(title) + "</h2>" +
      (sub ? '<p class="section-sub">' + esc(sub) + "</p>" : "") + "</div>" + (linkHtml || "") + "</div>";
  }

  function viewAllLink(href) {
    return '<a class="link-btn" href="' + href + '">' + esc(t("common.viewAll")) + icon("chevron-right", "icon-sm") + "</a>";
  }

  /* ------------------------------------------------------------- daily practice */
  function practiceCards() {
    var dp = APP.data.config.dailyPractice;
    var q = SCA.Store.get().quizzes[dp.quizId];
    var iq = dp.interviewQuestions[dayIndex() % dp.interviewQuestions.length];
    return '<div class="practice-grid">' +
      // Daily quiz
      '<article class="card practice-card"><div class="practice-head"><div class="practice-icon">' + icon("target") + "</div><div>" +
        '<div class="practice-label">' + esc(t("home.daily")) + '</div><h3 class="practice-title">' + esc(t("practice.dailyQuiz")) + "</h3></div></div>" +
        '<p class="practice-text">' + esc(t("practice.dailyQuizDesc")) + "</p>" +
        (q ? '<p class="section-sub" style="margin-top:8px">' + esc(t("practice.bestScore", { n: q.best })) + "</p>" : "") +
        '<button class="btn btn-primary btn-block" data-go="#/quiz/' + esc(dp.quizId) + '">' + icon("play", "icon-sm") + esc(t("practice.takeQuiz")) + "</button></article>" +
      // Interview question
      '<article class="card practice-card" data-iq><div class="practice-head"><div class="practice-icon gold">' + icon("briefcase") + "</div><div>" +
        '<div class="practice-label">' + esc(t("home.daily")) + '</div><h3 class="practice-title">' + esc(t("practice.iqLabel")) + "</h3></div></div>" +
        '<p class="practice-text"><strong>' + esc(tr(iq.question)) + "</strong></p>" +
        '<div data-iq-tip hidden class="reveal"><strong>' + esc(t("practice.tipTitle")) + "</strong>" + esc(tr(iq.tip)) + "</div>" +
        '<button class="btn btn-ghost btn-block" data-iq-toggle aria-expanded="false">' + esc(t("practice.showTip")) + "</button></article>" +
      // Challenge
      '<article class="card practice-card" data-challenge></article>' +
      "</div>";
  }

  function bindPractice(root) {
    // Interview question: show / hide tip
    var iqCard = root.querySelector("[data-iq]");
    if (iqCard) {
      var btn = iqCard.querySelector("[data-iq-toggle]");
      var tip = iqCard.querySelector("[data-iq-tip]");
      btn.addEventListener("click", function () {
        var open = tip.hasAttribute("hidden");
        if (open) tip.removeAttribute("hidden"); else tip.setAttribute("hidden", "");
        btn.setAttribute("aria-expanded", String(open));
        btn.textContent = open ? t("practice.hideTip") : t("practice.showTip");
      });
    }
    // Knowledge challenge
    var card = root.querySelector("[data-challenge]");
    if (!card) return;
    var list = APP.data.config.dailyPractice.challenges;
    var idx = (dayIndex() + 1) % list.length;

    function draw(selected) {
      var ch = list[idx];
      var answered = selected !== null && selected !== undefined;
      var choices = ch.options.map(function (o, i) {
        var cls = "choice";
        if (answered) {
          if (i === ch.correct) cls += " correct";
          else if (i === selected) cls += " wrong";
        }
        return '<button class="' + cls + '" data-choice="' + i + '"' + (answered ? " disabled" : "") + ">" +
          '<span class="option-key">' + "ABC"[i] + "</span><span>" + esc(tr(o)) + "</span></button>";
      }).join("");
      var feedback = "";
      if (answered) {
        var ok = selected === ch.correct;
        feedback = '<div class="reveal" role="status"><strong>' + esc(ok ? t("practice.right") : t("practice.wrong")) + "</strong>" + esc(tr(ch.explanation)) + "</div>" +
          '<button class="btn btn-ghost btn-block" data-next-challenge>' + icon("refresh", "icon-sm") + esc(t("practice.newChallenge")) + "</button>";
      }
      card.innerHTML = '<div class="practice-head"><div class="practice-icon green">' + icon("shield-check") + "</div><div>" +
        '<div class="practice-label">' + esc(t("home.daily")) + '</div><h3 class="practice-title">' + esc(t("practice.challengeLabel")) + "</h3></div></div>" +
        '<p class="practice-text">' + esc(tr(ch.question)) + "</p>" +
        '<div class="choice-list">' + choices + "</div>" + feedback;
      card.querySelectorAll("[data-choice]").forEach(function (b) {
        b.addEventListener("click", function () { draw(Number(b.getAttribute("data-choice"))); });
      });
      var nx = card.querySelector("[data-next-challenge]");
      if (nx) nx.addEventListener("click", function () { idx = (idx + 1) % list.length; draw(null); });
    }
    draw(null);
  }

  /* ------------------------------------------------------------------- HOME */
  function viewHome() {
    var cfg = APP.data.config;
    var o = overall();
    var next = nextLearning();
    var week = SCA.Store.weekActivity();
    var weekCount = week.filter(function (d) { return d.minutes > 0; }).length;
    var name = SCA.Store.get().name;
    var hour = new Date().getHours();
    var greetKey = hour < 5 ? "night" : hour < 12 ? "morning" : hour < 17 ? "afternoon" : hour < 21 ? "evening" : "night";
    var dateStr = new Date().toLocaleDateString(SCA.getLang() === "hi" ? "hi-IN" : "en-IN", { weekday: "long", day: "numeric", month: "long" });

    var heroNext = "", cta;
    if (next) {
      heroNext = '<div class="hero-next"><div class="hero-next-label">' + esc(t("home.upNext")) + " · " + esc(tr(next.course.title)) + "</div>" +
        '<div class="hero-next-title">' + esc(tr(next.state.current.title)) + "</div>" +
        '<div class="progress-track" role="progressbar" aria-valuemin="0" aria-valuemax="100" aria-valuenow="' + next.state.pct + '"><div class="progress-fill gold" data-w="' + next.state.pct + '"></div></div></div>';
      cta = '<button class="btn btn-gold hero-cta" data-go="#/lesson/' + next.state.current.id + '">' +
        icon("play", "icon-sm") + esc(o.done > 0 ? t("home.continueLearning") : t("home.startLearning")) + "</button>";
    } else {
      cta = '<button class="btn btn-gold hero-cta" data-go="#/courses">' + icon("book-open", "icon-sm") + esc(t("nav.courses")) + "</button>";
    }

    var ringId = "ringHome";
    var circ = 2 * Math.PI * 52;
    var weekStrip = week.map(function (d, i) {
      return '<div class="week-day' + (d.minutes > 0 ? " on" : "") + (d.isToday ? " today" : "") + '"><span>' + esc(t("days.short")[i]) + "</span>" +
        '<div class="week-dot" title="' + esc(t("days.name")[i]) + '">' + (d.minutes > 0 ? icon("check") : "") + "</div></div>";
    }).join("");

    var hero =
      '<section class="hero" aria-labelledby="hero-title">' +
        '<span class="hero-eyebrow">' + icon("sparkles", "icon-sm") + esc(tr(cfg.app.tagline)) + "</span>" +
        '<h2 class="hero-title" id="hero-title">' + esc(t("home.welcome")) + "</h2>" +
        '<p class="hero-sub">' + esc(t("home.heroDesc")) + "</p>" + heroNext + cta + "</section>";

    var progress =
      '<div class="progress-wrap"><div class="section" style="margin-top:22px">' + sectionHead(t("home.progressTitle")) + "</div>" +
      '<div class="card progress-card">' +
        '<div class="ring" role="img" aria-label="' + esc(t("home.overall")) + " " + o.pct + '%">' + SCA.Quiz.ringSvg(o.pct, ringId) +
          '<div class="ring-label"><div class="ring-value">' + o.pct + '%</div><div class="ring-caption">' + esc(t("home.overall")) + "</div></div></div>" +
        '<div class="stat-list">' +
          '<div class="stat-row"><div class="stat-icon green">' + icon("check-circle") + '</div><div><div class="stat-value">' + o.done + "/" + o.total + '</div><div class="stat-label">' + esc(t("home.completedLessons")) + "</div></div></div>" +
          '<div class="stat-row"><div class="stat-icon gold">' + icon("clock") + '</div><div><div class="stat-value">' + esc(formatHours(SCA.Store.totalMinutes())) + '</div><div class="stat-label">' + esc(t("home.learningHours")) + "</div></div></div>" +
          '<div class="stat-row"><div class="stat-icon">' + icon("flame") + '</div><div><div class="stat-value">' + esc(SCA.count(weekCount, "common.days")) + '</div><div class="stat-label">' + esc(t("home.weeklyStreak")) + "</div></div></div>" +
        "</div>" +
        '<div class="week-strip">' + weekStrip + "</div></div></div>";

    var categories = cfg.categories.map(function (c) {
      var n = APP.data.courses.filter(function (x) { return x.category === c.id; }).length;
      return '<button class="cat-card" style="' + gradStyle(c.gradient) + '" data-go="#/courses?cat=' + c.id + '">' +
        '<span class="cat-icon">' + icon(c.icon, "icon-lg") + "</span>" +
        '<span class="cat-title">' + esc(tr(c.title)) + "</span>" +
        '<span class="cat-count">' + esc(n ? SCA.count(n, "common.courses") : t("common.soon")) + "</span></button>";
    }).join("");

    var featured = APP.data.courses.filter(function (c) { return c.featured; }).map(courseCard).join("");

    var career = cfg.careerPaths.map(function (p) {
      return '<button class="card career-card" data-go="' + p.route + '"><span class="career-icon">' + icon(p.icon, "icon-lg") + "</span>" +
        '<span><span class="career-title" style="display:block">' + esc(tr(p.title)) + '</span><span class="career-desc" style="display:block">' + esc(tr(p.description)) + "</span></span>" +
        '<span class="go">' + icon("arrow-right") + "</span></button>";
    }).join("");

    setView(
      '<div class="greeting"><div class="greeting-small">' + esc(dateStr) + '</div><h1 class="greeting-title">' +
        esc(t("home.greet." + greetKey)) + (name ? ", " + esc(name) : "") + "</h1></div>" +
      '<div class="home-top">' + hero + progress + "</div>" +
      '<section class="section">' + sectionHead(t("home.categories"), t("home.categoriesSub"), viewAllLink("#/courses")) + '<div class="cat-grid">' + categories + "</div></section>" +
      '<section class="section">' + sectionHead(t("home.featured"), t("home.featuredSub"), viewAllLink("#/courses")) + '<div class="carousel">' + featured + "</div></section>" +
      '<section class="section">' + sectionHead(t("home.daily"), t("home.dailySub")) + practiceCards() + "</section>" +
      '<section class="section">' + sectionHead(t("home.career"), t("home.careerSub")) + '<div class="career-grid">' + career + "</div></section>" +
      adSlot()
    );
    bindPractice(host);
    void circ;
  }

  /* ---------------------------------------------------------------- COURSES */
  function viewCourses(ctx) {
    var cat = ctx.query.cat || "";
    var all = APP.data.courses;
    var list = cat ? all.filter(function (c) { return c.category === cat; }) : all;
    var chips = '<button class="chip" data-go="#/courses" aria-pressed="' + (!cat) + '">' + esc(t("courses.all")) + "</button>" +
      APP.data.config.categories.map(function (c) {
        return '<button class="chip" data-go="#/courses?cat=' + c.id + '" aria-pressed="' + (cat === c.id) + '">' + esc(tr(c.title)) + "</button>";
      }).join("");
    var body = list.length
      ? '<div class="course-grid">' + list.map(courseCard).join("") + "</div>"
      : stateBox("empty", "inbox", t("courses.emptyTitle"), t("courses.emptyText"),
          '<button class="btn btn-primary" data-go="#/courses">' + esc(t("courses.showAll")) + "</button>");
    setView(
      '<h1 class="page-title">' + esc(cat ? catTitle(cat) : t("courses.title")) + "</h1>" +
      '<p class="page-sub">' + esc(t("courses.sub")) + "</p>" +
      '<div class="chips" role="group">' + chips + "</div>" +
      '<div class="section" style="margin-top:16px">' + body + "</div>" + adSlot()
    );
    var active = host.querySelector('.chip[aria-pressed="true"]');
    if (active && active.scrollIntoView) active.scrollIntoView({ inline: "center", block: "nearest" });
  }

  /* ----------------------------------------------------------- COURSE DETAIL */
  function notFound() {
    setView(stateBox("empty", "search", t("state.notFoundTitle"), t("state.notFoundText"),
      '<button class="btn btn-primary" data-go="#/home">' + esc(t("state.goHome")) + "</button>"));
  }

  function viewCourse(ctx) {
    var course = APP.data.courseById[ctx.params[0]];
    if (!course) return notFound();
    var s = courseState(course);
    var firstAvail = s.lessons.filter(function (l) { return l.status !== "coming-soon"; })[0];
    var target = s.current || (s.done ? s.lessons[0] : null) || firstAvail;
    var btnLabel = s.total && s.done === s.total ? t("course.review") : s.done > 0 ? t("course.continue") : t("course.start");
    var action = target
      ? '<button class="btn btn-gold" data-go="#/lesson/' + target.id + '">' + icon("play", "icon-sm") + esc(btnLabel) + "</button>"
      : '<button class="btn btn-gold" aria-disabled="true" disabled>' + esc(t("common.soon")) + "</button>";
    var quizBtn = course.quizId
      ? '<button class="btn btn-ghost" data-go="#/quiz/' + esc(course.quizId) + '">' + icon("target", "icon-sm") + esc(t("course.takeQuiz")) + "</button>" : "";

    var chapters = course.chapters.map(function (ch) {
      var lessons = ch.lessons.map(function (id) { return APP.data.lessonById[id]; }).filter(Boolean);
      var doneInCh = lessons.filter(function (l) { return s.status[l.id] === "completed"; }).length;
      var rows = lessons.map(function (l) {
        var st = s.status[l.id];
        var ic = st === "completed" ? "check" : st === "current" ? "play" : st === "locked" ? "lock" : "clock";
        var tag = st === "completed" ? '<span class="badge badge-success">' + esc(t("common.completed")) + "</span>"
          : st === "current" ? '<span class="badge badge-gold">' + esc(t("common.current")) + "</span>"
          : st === "locked" ? '<span class="badge">' + esc(t("common.locked")) + "</span>"
          : '<span class="badge">' + esc(t("common.soon")) + "</span>";
        var attr = st === "locked" ? 'data-toast-key="course.lockedToast"' : 'data-go="#/lesson/' + l.id + '"';
        return '<button class="lesson-row ' + st + '" ' + attr + '><span class="lesson-state">' + icon(ic) + "</span>" +
          '<span class="lesson-info"><span class="lesson-name" style="display:block">' + esc(tr(l.title)) + "</span>" +
          '<span class="lesson-meta">' + icon("clock", "icon-sm") + esc(t("common.min", { n: l.durationMinutes })) + tag + "</span></span>" +
          icon("chevron-right", "icon-sm") + "</button>";
      }).join("");
      return '<section class="chapter"><h3 class="chapter-title"><span>' + esc(tr(ch.title)) + "</span><small>" +
        esc(t("course.lessonsDone", { a: doneInCh, b: lessons.length })) + '</small></h3><div class="lesson-list">' + rows + "</div></section>";
    }).join("");

    setView(
      crumbs([{ label: t("nav.home"), href: "#/home" }, { label: t("nav.courses"), href: "#/courses" }, { label: tr(course.title) }]) +
      '<section class="course-banner" style="' + gradStyle(course.gradient) + '">' +
        '<div class="banner-icon">' + icon(course.icon || "book-open", "icon-lg") + "</div>" +
        '<h1 class="banner-title">' + esc(tr(course.title)) + "</h1>" +
        '<div class="banner-badges"><span class="badge badge-light">' + esc(t("level." + course.level)) + "</span>" +
        '<span class="badge badge-light">' + esc(catTitle(course.category)) + "</span></div></section>" +
      '<div class="course-detail" style="margin-top:16px">' +
        '<div class="side-col main-side">' +
          '<div class="course-stats">' +
            '<div class="card mini-stat"><div class="v">' + esc(t("common.min", { n: course.durationMinutes })) + '</div><div class="l">' + esc(t("course.duration")) + "</div></div>" +
            '<div class="card mini-stat"><div class="v">' + s.total + '</div><div class="l">' + esc(t("course.lessons")) + "</div></div>" +
            '<div class="card mini-stat"><div class="v">' + s.pct + '%</div><div class="l">' + esc(t("course.progress")) + "</div></div></div>" +
          '<div class="progress-track" style="margin-top:14px" role="progressbar" aria-valuemin="0" aria-valuemax="100" aria-valuenow="' + s.pct + '"><div class="progress-fill gold" data-w="' + s.pct + '"></div></div>' +
          '<h2 class="section-title" style="margin-top:18px">' + esc(t("course.about")) + "</h2>" +
          '<p class="about-text">' + esc(tr(course.description)) + "</p>" +
          '<div class="course-actions">' + action + quizBtn + "</div></div>" +
        '<div class="main-col"><h2 class="section-title" style="margin-top:20px">' + esc(t("course.contents")) + "</h2>" + chapters + "</div>" +
      "</div>"
    );
  }

  /* ------------------------------------------------------------------ LESSON */
  function viewLesson(ctx) {
    var lesson = APP.data.lessonById[ctx.params[0]];
    if (!lesson) return notFound();
    var course = APP.data.courseById[lesson.courseId];
    if (!course) return notFound();
    var s = courseState(course);
    var status = s.status[lesson.id];
    if (status === "locked") {
      SCA.toast(t("course.lockedToast"), "lock");
      SCA.Nav.go("#/course/" + course.id);
      return;
    }
    var pos = s.lessons.indexOf(lesson);
    var prev = s.lessons[pos - 1] || null;
    var next = s.lessons[pos + 1] || null;
    var trail = crumbs([
      { label: t("nav.home"), href: "#/home" },
      { label: t("nav.courses"), href: "#/courses" },
      { label: tr(course.title), href: "#/course/" + course.id },
      { label: tr(lesson.title) }
    ]);

    if (lesson.status === "coming-soon") {
      setView(trail + '<div class="lesson-wrap"><h1 class="lesson-title">' + esc(tr(lesson.title)) + "</h1>" +
        '<div style="margin-top:18px">' + stateBox("empty", "clock", t("lesson.soonTitle"), t("lesson.soonText"),
          '<button class="btn btn-primary" data-go="#/course/' + course.id + '">' + esc(t("lesson.backToCourse")) + "</button>") + "</div></div>");
      return;
    }

    var paragraphs = (tr(lesson.body) || []).map(function (p) { return "<p>" + esc(p) + "</p>"; }).join("");
    var points = (tr(lesson.keyPoints) || []).map(function (p) { return "<li>" + icon("check-circle") + "<span>" + esc(p) + "</span></li>"; }).join("");
    var sc = lesson.scenario;
    var isLast = pos === s.lessons.length - 1;

    setView(
      trail +
      '<article class="lesson-wrap">' +
        '<div class="lesson-head"><h1 class="lesson-title">' + esc(tr(lesson.title)) + "</h1>" +
          '<button class="icon-btn bookmark-btn" data-bookmark aria-pressed="' + SCA.Store.isBookmarked(lesson.id) + '" aria-label="' + esc(t("lesson.bookmark")) + '">' + icon("bookmark") + "</button></div>" +
        '<div class="lesson-info-row"><span class="badge">' + esc(t("lesson.lessonOf", { a: pos + 1, b: s.total })) + "</span>" +
          '<span class="badge">' + icon("clock", "icon-sm") + esc(t("lesson.minutes", { n: lesson.durationMinutes })) + "</span>" +
          '<span class="badge badge-success" data-done-badge' + (status === "completed" ? "" : " hidden") + ">" + icon("check", "icon-sm") + esc(t("common.completed")) + "</span></div>" +
        '<div class="prose">' + paragraphs + "</div>" +
        (points ? '<section class="callout key"><h2 class="callout-title">' + icon("star") + esc(t("lesson.importantPoints")) + "</h2><ul>" + points + "</ul></section>" : "") +
        (sc ? '<section class="callout scenario"><h2 class="callout-title">' + icon("shield-check") + esc(t("lesson.example")) + "</h2>" +
          '<p class="scenario-name">' + esc(tr(sc.title)) + "</p><p>" + esc(tr(sc.text)) + "</p></section>" : "") +
        (lesson.summary ? '<section class="callout summary"><h2 class="callout-title">' + icon("award") + esc(t("lesson.summary")) + "</h2><p>" + esc(tr(lesson.summary)) + "</p></section>" : "") +
        '<div class="lesson-actions">' +
          '<button class="btn btn-block" data-complete></button>' +
          (isLast && course.quizId ? '<button class="btn btn-gold btn-block" data-go="#/quiz/' + esc(course.quizId) + '">' + icon("target", "icon-sm") + esc(t("course.takeQuiz")) + "</button>" : "") +
        "</div>" +
        '<div class="lesson-nav">' +
          '<button class="btn btn-ghost" data-prev' + (prev ? ' data-go="#/lesson/' + prev.id + '"' : " disabled") + ">" + icon("arrow-left", "icon-sm") + "<span>" + esc(t("lesson.prev")) + "</span></button>" +
          '<button class="btn btn-primary" data-next' + (next ? "" : " disabled") + "><span>" + esc(t("lesson.next")) + "</span>" + icon("arrow-right", "icon-sm") + "</button>" +
        "</div>" +
      "</article>" + adSlot()
    );

    // Interactions ---------------------------------------------------------
    var completeBtn = host.querySelector("[data-complete]");
    var badge = host.querySelector("[data-done-badge]");
    function paintComplete() {
      var done = SCA.Store.isCompleted(lesson.id);
      completeBtn.className = "btn btn-block " + (done ? "btn-done" : "btn-success");
      completeBtn.innerHTML = icon(done ? "check-circle" : "check", "icon-sm") + esc(done ? t("lesson.done") : t("lesson.markDone"));
      completeBtn.setAttribute("aria-pressed", String(done));
      if (done) badge.removeAttribute("hidden"); else badge.setAttribute("hidden", "");
    }
    paintComplete();

    completeBtn.addEventListener("click", function () {
      var wasDone = SCA.Store.isCompleted(lesson.id);
      SCA.Store.setCompleted(lesson.id, lesson.durationMinutes, !wasDone);
      paintComplete();
      if (wasDone) { SCA.toast(t("lesson.undoneToast"), "info"); return; }
      var after = courseState(course);
      SCA.toast(after.done === after.total ? t("lesson.courseDone") : t("lesson.doneToast"), "check-circle");
    });

    host.querySelector("[data-bookmark]").addEventListener("click", function (e) {
      var on = SCA.Store.toggleBookmark(lesson.id);
      e.currentTarget.setAttribute("aria-pressed", String(on));
      SCA.toast(on ? t("lesson.bookmarkAdded") : t("lesson.bookmarkRemoved"), "bookmark");
    });

    var nextBtn = host.querySelector("[data-next]");
    if (nextBtn && next) {
      nextBtn.addEventListener("click", function () {
        var st = courseState(course).status[next.id];
        if (st === "locked") SCA.toast(t("lesson.nextLocked"), "lock");
        else SCA.Nav.go("#/lesson/" + next.id);
      });
    }
  }

  /* ---------------------------------------------------------------- PRACTICE */
  function viewPractice() {
    var quizzes = SCA.Store.get().quizzes;
    var items = APP.data.courses.filter(function (c) { return c.quizId; }).map(function (c) {
      var q = quizzes[c.quizId];
      return '<button class="list-item" style="' + gradStyle(c.gradient) + '" data-go="#/quiz/' + esc(c.quizId) + '">' +
        '<span class="list-icon">' + icon("target") + "</span>" +
        '<span style="flex:1"><span class="list-title" style="display:block">' + esc(tr(c.title)) + " · " + esc(t("practice.dailyQuiz")) + "</span>" +
        '<span class="list-sub">' + esc(q ? t("practice.bestScore", { n: q.best }) : t("quiz.questions", { n: 6 })) + "</span></span>" + icon("chevron-right", "icon-sm") + "</button>";
    }).join("");
    setView(
      '<h1 class="page-title">' + esc(t("practice.title")) + "</h1>" +
      '<p class="page-sub">' + esc(t("practice.sub")) + "</p>" +
      '<div class="section" style="margin-top:18px">' + practiceCards() + "</div>" +
      '<section class="section">' + sectionHead(t("progress.quizScores")) + '<div class="list">' + items + "</div></section>" + adSlot()
    );
    bindPractice(host);
  }

  /* -------------------------------------------------------------------- QUIZ */
  function viewQuiz(ctx) {
    host.innerHTML = skeleton();
    return SCA.Data.getQuiz(ctx.params[0]).then(function (quiz) {
      if (ctx.isStale()) return;
      var course = quiz.courseId ? APP.data.courseById[quiz.courseId] : null;
      setView(
        crumbs([{ label: t("nav.home"), href: "#/home" }, { label: t("nav.practice"), href: "#/practice" }, { label: tr(quiz.title) }]) +
        '<div id="quiz-root"></div>'
      );
      var ctrl = SCA.Quiz.mount(host.querySelector("#quiz-root"), quiz, {
        reviewHref: course ? "#/course/" + course.id : "#/courses",
        onExit: function () { SCA.Nav.go("#/practice"); },
        onFinish: function (r) {
          var isBest = SCA.Store.recordQuiz(quiz.id, r.percent, quiz.estimatedMinutes || 5);
          if (ctrl) ctrl.markBest(isBest);
        }
      });
      APP.quizCtrl = ctrl;
    });
  }

  /* ---------------------------------------------------------------- PROGRESS */
  function viewProgress() {
    var o = overall();
    var store = SCA.Store.get();
    var week = SCA.Store.weekActivity();
    var maxMin = Math.max(30, Math.max.apply(null, week.map(function (d) { return d.minutes; })));

    var bars = week.map(function (d, i) {
      var h = d.minutes ? Math.max(8, Math.round((d.minutes / maxMin) * 84)) : 6;
      return '<div class="bar-col"><span class="bar-val">' + (d.minutes ? esc(t("progress.minutesShort", { n: d.minutes })) : "") + "</span>" +
        '<div class="bar' + (d.minutes ? "" : " empty") + (d.isToday ? " today" : "") + '" style="height:6px" data-h="' + h + '"></div>' +
        '<span class="bar-label">' + esc(t("days.short")[i]) + "</span></div>";
    }).join("");

    var courseItems = APP.data.courses.map(function (c) {
      var s = courseState(c);
      return '<button class="card course-progress-item" style="' + gradStyle(c.gradient) + ';text-align:left" data-go="#/course/' + c.id + '">' +
        '<span class="cp-head"><span class="list-icon">' + icon(c.icon || "book-open") + "</span>" +
        '<span style="flex:1"><span class="list-title" style="display:block">' + esc(tr(c.title)) + '</span><span class="list-sub">' + esc(t("course.lessonsDone", { a: s.done, b: s.total })) + "</span></span>" +
        '<strong style="color:var(--primary)">' + s.pct + "%</strong></span>" +
        '<span class="progress-track"><span class="progress-fill" style="display:block" data-w="' + s.pct + '"></span></span></button>';
    }).join("");

    var quizItems = APP.data.courses.filter(function (c) { return c.quizId && store.quizzes[c.quizId]; }).map(function (c) {
      var q = store.quizzes[c.quizId];
      return '<button class="list-item" style="' + gradStyle(c.gradient) + '" data-go="#/quiz/' + esc(c.quizId) + '"><span class="list-icon">' + icon("trophy") + "</span>" +
        '<span style="flex:1"><span class="list-title" style="display:block">' + esc(tr(c.title)) + '</span><span class="list-sub">' + esc(t("progress.best", { n: q.best })) + " · " + esc(SCA.count(q.attempts, "progress.attempts")) + "</span></span>" +
        icon("chevron-right", "icon-sm") + "</button>";
    }).join("");

    var marks = store.bookmarks.map(function (id) { return APP.data.lessonById[id]; }).filter(Boolean).map(function (l) {
      var c = APP.data.courseById[l.courseId];
      return '<button class="list-item" style="' + gradStyle(c && c.gradient) + '" data-go="#/lesson/' + l.id + '"><span class="list-icon">' + icon("bookmark") + "</span>" +
        '<span style="flex:1"><span class="list-title" style="display:block">' + esc(tr(l.title)) + '</span><span class="list-sub">' + esc(c ? tr(c.title) : "") + "</span></span>" +
        icon("chevron-right", "icon-sm") + "</button>";
    }).join("");

    setView(
      '<h1 class="page-title">' + esc(t("progress.title")) + "</h1>" +
      '<p class="page-sub">' + esc(t("progress.sub")) + "</p>" +
      '<div class="section big-stats" style="margin-top:18px">' +
        '<div class="card big-stat"><div class="v">' + o.pct + '%</div><div class="l">' + esc(t("home.overall")) + "</div></div>" +
        '<div class="card big-stat"><div class="v">' + o.done + "/" + o.total + '</div><div class="l">' + esc(t("progress.lessonsDone")) + "</div></div>" +
        '<div class="card big-stat"><div class="v">' + SCA.Store.currentStreak() + '</div><div class="l">' + esc(t("progress.streakNow")) + "</div></div>" +
        '<div class="card big-stat"><div class="v">' + SCA.Store.totalMinutes() + '</div><div class="l">' + esc(t("progress.totalMinutes")) + "</div></div></div>" +
      '<section class="section">' + sectionHead(t("progress.thisWeek")) + '<div class="card" style="padding:16px"><div class="bars">' + bars + "</div></div></section>" +
      '<section class="section">' + sectionHead(t("progress.courseProgress")) + '<div class="list">' + courseItems + "</div></section>" +
      '<section class="section">' + sectionHead(t("progress.quizScores")) + (quizItems ? '<div class="list">' + quizItems + "</div>" : stateBox("empty", "target", t("progress.quizScores"), t("progress.noQuiz"))) + "</section>" +
      '<section class="section">' + sectionHead(t("progress.bookmarks")) + (marks ? '<div class="list">' + marks + "</div>" : stateBox("empty", "bookmark", t("progress.bookmarks"), t("progress.noBookmarks"))) + "</section>"
    );
  }

  /* ----------------------------------------------------------------- PROFILE */
  function viewProfile() {
    var cfg = APP.data.config;
    var store = SCA.Store.get();
    var lang = SCA.getLang();
    var langBtns = cfg.languages.map(function (l) {
      return '<button data-lang="' + l.code + '" aria-pressed="' + (lang === l.code) + '">' + esc(l.label) + "</button>";
    }).join("");

    setView(
      '<h1 class="page-title">' + esc(t("profile.title")) + "</h1>" +
      '<div class="profile-grid" style="margin-top:16px"><div>' +
        '<div class="card profile-card"><div class="avatar" data-avatar>' + (store.name ? esc(store.name.charAt(0).toUpperCase()) : icon("user", "icon-xl")) + "</div>" +
          '<h2 class="profile-name" data-profile-name>' + esc(store.name || t("profile.guest")) + "</h2>" +
          '<p class="profile-note">' + esc(t("profile.subtitle")) + "</p>" +
          '<form class="name-form" data-name-form><label class="sr-only" for="name-input">' + esc(t("profile.yourName")) + "</label>" +
            '<input class="text-input" id="name-input" maxlength="40" autocomplete="name" placeholder="' + esc(t("profile.namePlaceholder")) + '" value="' + esc(store.name) + '">' +
            '<button class="btn btn-primary" type="submit">' + esc(t("profile.save")) + "</button></form></div>" +
        '<div class="notice">' + icon("info") + "<span>" + esc(t("profile.localNote")) + "</span></div>" +
        '<div class="notice">' + icon("sparkles") + "<span>" + esc(t("profile.demoNote")) + "</span></div>" +
      "</div><div>" +
        '<div class="card settings">' +
          '<div class="setting-row"><div><div class="setting-label">' + esc(t("profile.language")) + '</div><div class="setting-help">' + esc(t("profile.languageHelp")) + "</div></div>" +
            '<div class="lang-switch" role="group" aria-label="' + esc(t("common.language")) + '">' + langBtns + "</div></div>" +
          '<div class="setting-row"><div><div class="setting-label">' + esc(t("profile.reset")) + '</div><div class="setting-help">' + esc(t("profile.resetHelp")) + "</div></div>" +
            '<button class="btn btn-sm btn-danger-ghost" data-reset>' + icon("trash", "icon-sm") + esc(t("profile.resetButton")) + "</button></div>" +
          '<div class="setting-row"><div><div class="setting-label">' + esc(t("profile.about")) + '</div><div class="setting-help">' + esc(tr(cfg.app.name)) + " · " + esc(t("profile.version", { v: cfg.app.version })) + "</div></div>" + icon("shield-check") + "</div>" +
        "</div></div></div>"
    );

    host.querySelector("[data-name-form]").addEventListener("submit", function (e) {
      e.preventDefault();
      SCA.Store.setName(host.querySelector("#name-input").value);
      var n = SCA.Store.get().name;
      host.querySelector("[data-profile-name]").textContent = n || t("profile.guest");
      host.querySelector("[data-avatar]").innerHTML = n ? esc(n.charAt(0).toUpperCase()) : icon("user", "icon-xl");
      SCA.toast(t("profile.saved"));
    });
    host.querySelector("[data-reset]").addEventListener("click", function () {
      if (window.confirm(t("profile.resetConfirm"))) {
        SCA.Store.reset();
        SCA.toast(t("profile.resetDone"), "refresh");
        SCA.Nav.refresh();
      }
    });
  }

  /* ------------------------------------------------------------------ SEARCH */
  function viewSearch() {
    setView(
      '<h1 class="page-title">' + esc(t("search.title")) + "</h1>" +
      '<div class="search-box" style="margin-top:14px">' + icon("search") +
        '<input id="search-input" type="search" inputmode="search" autocomplete="off" placeholder="' + esc(t("search.placeholder")) + '" aria-label="' + esc(t("search.placeholder")) + '"></div>' +
      '<div id="search-results" class="section" style="margin-top:18px"></div>'
    );
    var input = host.querySelector("#search-input");
    var out = host.querySelector("#search-results");

    function results() {
      var q = input.value.trim().toLowerCase();
      if (!q) {
        out.innerHTML = stateBox("empty", "search", t("search.title"), t("search.hint"));
        return;
      }
      var courses = APP.data.courses.filter(function (c) {
        return (tr(c.title) + " " + tr(c.description) + " " + catTitle(c.category)).toLowerCase().indexOf(q) !== -1;
      });
      var lessons = APP.data.lessons.filter(function (l) {
        var body = l.body ? (tr(l.body) || []).join(" ") : "";
        return (tr(l.title) + " " + body).toLowerCase().indexOf(q) !== -1;
      });
      if (!courses.length && !lessons.length) {
        out.innerHTML = stateBox("empty", "inbox", t("search.noResults"), t("search.noResultsText"));
        return;
      }
      var html = "";
      if (courses.length) {
        html += sectionHead(t("search.courses")) + '<div class="list">' + courses.map(function (c) {
          return '<button class="list-item" style="' + gradStyle(c.gradient) + '" data-go="#/course/' + c.id + '"><span class="list-icon">' + icon(c.icon || "book-open") + "</span>" +
            '<span style="flex:1"><span class="list-title" style="display:block">' + esc(tr(c.title)) + '</span><span class="list-sub">' + esc(catTitle(c.category)) + "</span></span>" + icon("chevron-right", "icon-sm") + "</button>";
        }).join("") + "</div>";
      }
      if (lessons.length) {
        html += '<div style="margin-top:20px">' + sectionHead(t("search.lessons")) + '</div><div class="list">' + lessons.map(function (l) {
          var c = APP.data.courseById[l.courseId];
          return '<button class="list-item" style="' + gradStyle(c && c.gradient) + '" data-go="#/lesson/' + l.id + '"><span class="list-icon">' + icon("book-open") + "</span>" +
            '<span style="flex:1"><span class="list-title" style="display:block">' + esc(tr(l.title)) + '</span><span class="list-sub">' + esc(c ? tr(c.title) : "") + "</span></span>" + icon("chevron-right", "icon-sm") + "</button>";
        }).join("") + "</div>";
      }
      out.innerHTML = html;
    }
    input.addEventListener("input", results);
    results();
    input.focus({ preventScroll: true });
  }

  /* ------------------------------------------------------------ error + start */
  SCA.onRouteError = function (err) {
    var file = err && err.file ? '<p class="state-text"><code>' + esc(t("state.errorFile", { f: err.file })) + "</code></p>" : "";
    host.innerHTML = '<div class="view">' + stateBox("error", "wifi-off", t("state.errorTitle"), t("state.errorText"),
      file + '<button class="btn btn-primary" data-retry>' + icon("refresh", "icon-sm") + esc(t("common.retry")) + "</button>") + "</div>";
    var retry = host.querySelector("[data-retry]");
    if (retry) retry.addEventListener("click", function () {
      SCA.Data.clearCache();
      if (APP.data) SCA.Nav.refresh(); else boot();
    });
    if (window.console) console.error(err);
  };

  function updateBrand() {
    if (!APP.data) return;
    var app = APP.data.config.app;
    [["brand-name", app.name], ["brand-tag", app.tagline], ["side-brand-name", app.name], ["side-brand-tag", app.tagline]].forEach(function (p) {
      var el = document.getElementById(p[0]);
      if (el) el.textContent = tr(p[1]);
    });
    document.title = tr(app.name) + " · " + tr(app.tagline);
  }

  function syncLangButtons() {
    document.querySelectorAll("[data-lang]").forEach(function (b) {
      b.setAttribute("aria-pressed", String(b.getAttribute("data-lang") === SCA.getLang()));
    });
  }

  function boot() {
    host.innerHTML = skeleton();
    SCA.Data.bootstrap().then(function (data) {
      APP.data = data;
      SCA.Store.init(data.config.demo);
      updateBrand();
      SCA.Nav.start(host);
    }).catch(SCA.onRouteError);
  }

  function init() {
    host = document.getElementById("main");
    SCA.initLang("en");
    SCA.Nav.renderMenus();
    SCA.applyStaticLabels();
    syncLangButtons();

    SCA.Nav.register("home", viewHome);
    SCA.Nav.register("courses", viewCourses);
    SCA.Nav.register("course", viewCourse);
    SCA.Nav.register("lesson", viewLesson);
    SCA.Nav.register("practice", viewPractice);
    SCA.Nav.register("quiz", viewQuiz);
    SCA.Nav.register("progress", viewProgress);
    SCA.Nav.register("profile", viewProfile);
    SCA.Nav.register("search", viewSearch);
    SCA.Nav.register("notfound", function () { notFound(); });

    // One delegated click handler for navigation + toast buttons
    document.addEventListener("click", function (e) {
      var langBtn = e.target.closest("[data-lang]");
      if (langBtn) { SCA.setLang(langBtn.getAttribute("data-lang")); return; }
      if (e.target.closest("a[href]")) return; // native hash links
      var toastEl = e.target.closest("[data-toast-key]");
      if (toastEl) { SCA.toast(t(toastEl.getAttribute("data-toast-key")), "lock"); return; }
      var go = e.target.closest("[data-go]");
      if (go && !go.disabled) SCA.Nav.go(go.getAttribute("data-go"));
    });

    document.addEventListener("sca:lang", function () {
      syncLangButtons();
      SCA.Nav.renderMenus();
      SCA.applyStaticLabels();
      updateBrand();
      if (!APP.data) return;
      if (SCA.Nav.current().name === "quiz" && APP.quizCtrl) APP.quizCtrl.render();
      else SCA.Nav.refresh();
    });

    boot();

    if ("serviceWorker" in navigator && /^https?:$/.test(location.protocol)) {
      window.addEventListener("load", function () {
        navigator.serviceWorker.register("service-worker.js").catch(function () { /* offline support is optional */ });
      });
    }
  }

  if (document.readyState === "loading") document.addEventListener("DOMContentLoaded", init);
  else init();
})((window.SCA = window.SCA || {}));

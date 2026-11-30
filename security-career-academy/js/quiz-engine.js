/* ==========================================================================
   Quiz engine — data-driven multiple-choice quiz (UI + logic).

   var ctrl = SCA.Quiz.mount(containerEl, quizJson, {
     onFinish: function (result) {},   // { correct, total, percent, passed }
     onExit: function () {},
     reviewHref: "#/course/fire-safety-001"
   });
   ctrl.render();   // re-render (for example after a language change)

   Quiz JSON: see data/quiz-fire-safety.json
   ========================================================================== */
(function (SCA) {
  "use strict";

  var LETTERS = ["A", "B", "C", "D", "E", "F"];

  function Engine(quiz) {
    this.quiz = quiz;
    this.reset();
  }
  Engine.prototype.reset = function () {
    this.phase = "intro";   // intro | question | result
    this.index = 0;
    this.selected = null;
    this.submitted = false;
    this.correct = 0;
    this.finished = null;
  };
  Engine.prototype.total = function () { return this.quiz.questions.length; };
  Engine.prototype.question = function () { return this.quiz.questions[this.index]; };
  Engine.prototype.start = function () { this.reset(); this.phase = "question"; };
  Engine.prototype.select = function (i) { if (!this.submitted) this.selected = i; };
  Engine.prototype.submit = function () {
    if (this.selected === null || this.submitted) return false;
    this.submitted = true;
    if (this.selected === this.question().correct) this.correct++;
    return true;
  };
  Engine.prototype.isLast = function () { return this.index === this.total() - 1; };
  Engine.prototype.next = function () {
    if (!this.submitted) return;
    if (this.isLast()) {
      var percent = Math.round((this.correct / this.total()) * 100);
      var pass = this.quiz.passPercent != null ? this.quiz.passPercent : 60;
      this.finished = { correct: this.correct, total: this.total(), percent: percent, passed: percent >= pass };
      this.phase = "result";
    } else {
      this.index++;
      this.selected = null;
      this.submitted = false;
    }
  };

  function ringSvg(percent, id) {
    var r = 52, c = 2 * Math.PI * r;
    var offset = c - (percent / 100) * c;
    return '<svg viewBox="0 0 120 120" aria-hidden="true">' +
      '<defs><linearGradient id="' + id + '" x1="0" y1="0" x2="1" y2="1">' +
      '<stop offset="0" stop-color="#2f6bb5"/><stop offset="1" stop-color="#e5b84b"/></linearGradient></defs>' +
      '<circle class="ring-bg" cx="60" cy="60" r="' + r + '" fill="none" stroke-width="11"/>' +
      '<circle class="ring-fg" cx="60" cy="60" r="' + r + '" fill="none" stroke-width="11" ' +
      'style="stroke:url(#' + id + ')" stroke-dasharray="' + c.toFixed(2) + '" stroke-dashoffset="' + c.toFixed(2) + '" data-target="' + offset.toFixed(2) + '"/></svg>';
  }

  function mount(container, quiz, opts) {
    opts = opts || {};
    var engine = new Engine(quiz);
    var t = SCA.t, tr = SCA.tr;

    function render() {
      if (engine.phase === "intro") return renderIntro();
      if (engine.phase === "question") return renderQuestion();
      return renderResult();
    }

    function setHtml(html) {
      container.innerHTML = '<div class="quiz-wrap">' + html + "</div>";
    }

    function renderIntro() {
      setHtml(
        '<div class="card quiz-intro">' +
          '<div class="big-icon">' + SCA.icon("target", "icon-xl") + "</div>" +
          '<h2 class="page-title">' + tr(quiz.title) + "</h2>" +
          '<p class="page-sub">' + tr(quiz.description) + "</p>" +
          '<div class="result-chips">' +
            '<span class="badge">' + SCA.icon("help-circle", "icon-sm") + t("quiz.questions", { n: engine.total() }) + "</span>" +
            '<span class="badge">' + SCA.icon("clock", "icon-sm") + t("quiz.minutes", { n: quiz.estimatedMinutes || 5 }) + "</span>" +
            '<span class="badge badge-gold">' + SCA.icon("award", "icon-sm") + t("quiz.pass", { n: quiz.passPercent != null ? quiz.passPercent : 60 }) + "</span>" +
          "</div>" +
          '<div class="result-actions"><button class="btn btn-gold btn-block" data-act="start">' + SCA.icon("play", "icon-sm") + t("quiz.start") + "</button></div>" +
        "</div>"
      );
      container.querySelector('[data-act="start"]').addEventListener("click", function () {
        engine.start();
        render();
        window.scrollTo(0, 0);
      });
    }

    function renderQuestion() {
      var q = engine.question();
      var n = engine.index + 1, total = engine.total();
      var pct = Math.round(((engine.submitted ? n : n - 1) / total) * 100);

      var optionsHtml = q.options.map(function (o, i) {
        var cls = "option";
        var extra = "";
        if (engine.submitted) {
          if (i === q.correct) { cls += " correct"; extra = SCA.icon("check-circle"); }
          else if (i === engine.selected) { cls += " wrong"; extra = SCA.icon("x-circle"); }
        } else if (i === engine.selected) {
          cls += " selected";
        }
        return '<button class="' + cls + '" data-opt="' + i + '"' + (engine.submitted ? " disabled" : "") +
          ' aria-pressed="' + (i === engine.selected) + '">' +
          '<span class="option-key">' + LETTERS[i] + "</span>" +
          '<span style="flex:1">' + tr(o) + "</span>" + extra + "</button>";
      }).join("");

      var feedback = "";
      if (engine.submitted) {
        var ok = engine.selected === q.correct;
        feedback =
          '<div class="feedback ' + (ok ? "ok" : "bad") + '" role="status">' +
            SCA.icon(ok ? "check-circle" : "x-circle", "icon-lg") +
            "<div>" +
              '<div class="feedback-title">' + (ok ? t("quiz.correct") : t("quiz.incorrect")) + "</div>" +
              (ok ? "" : '<div class="feedback-text"><strong>' + t("quiz.correctAnswer", { a: LETTERS[q.correct] + ". " + tr(q.options[q.correct]) }) + "</strong></div>") +
              '<div class="feedback-text"><strong>' + t("quiz.explanation") + ":</strong> " + tr(q.explanation) + "</div>" +
            "</div>" +
          "</div>";
      }

      var action = engine.submitted
        ? '<button class="btn btn-primary btn-block" data-act="next">' + (engine.isLast() ? t("quiz.seeResult") : t("quiz.next")) + SCA.icon("arrow-right", "icon-sm") + "</button>"
        : '<button class="btn btn-primary btn-block" data-act="submit"' + (engine.selected === null ? ' aria-disabled="true"' : "") + ">" + t("quiz.submit") + "</button>";

      setHtml(
        '<div class="quiz-top"><span class="qn">' + t("quiz.questionNo", { a: n, b: total }) + "</span>" +
          '<button class="link-btn" data-act="exit">' + SCA.icon("x", "icon-sm") + t("quiz.exit") + "</button></div>" +
        '<div class="progress-track quiz-bar" role="progressbar" aria-valuemin="0" aria-valuemax="100" aria-valuenow="' + pct + '"><div class="progress-fill gold" style="width:' + pct + '%"></div></div>' +
        '<div class="card quiz-card">' +
          '<h2 class="q-text">' + tr(q.question) + "</h2>" +
          '<div class="option-list" role="group">' + optionsHtml + "</div>" +
          feedback +
          '<div class="quiz-actions">' + action + "</div>" +
        "</div>"
      );

      container.querySelectorAll("[data-opt]").forEach(function (btn) {
        btn.addEventListener("click", function () {
          engine.select(Number(btn.getAttribute("data-opt")));
          render();
        });
      });
      var submit = container.querySelector('[data-act="submit"]');
      if (submit) submit.addEventListener("click", function () {
        if (!engine.submit()) { SCA.toast(t("quiz.selectFirst"), "info"); return; }
        render();
        var fb = container.querySelector(".feedback");
        if (fb && fb.scrollIntoView) fb.scrollIntoView({ block: "nearest", behavior: "smooth" });
      });
      var next = container.querySelector('[data-act="next"]');
      if (next) next.addEventListener("click", function () {
        engine.next();
        if (engine.phase === "result" && opts.onFinish) opts.onFinish(engine.finished);
        render();
        window.scrollTo(0, 0);
      });
      container.querySelector('[data-act="exit"]').addEventListener("click", function () {
        if (window.confirm(t("quiz.exitConfirm"))) { if (opts.onExit) opts.onExit(); }
      });
    }

    function renderResult() {
      var r = engine.finished;
      var ringId = "quizRing" + Date.now();
      setHtml(
        '<div class="card result-card">' +
          '<div class="score-ring">' + ringSvg(r.percent, ringId) +
            '<div class="ring-label"><div class="ring-value">' + r.percent + '%</div><div class="ring-caption">' + t("quiz.score") + "</div></div></div>" +
          '<h2 class="result-title">' + (r.passed ? t("quiz.resultPass") : t("quiz.resultFail")) + "</h2>" +
          '<p class="result-sub">' + (r.passed ? t("quiz.resultPassText") : t("quiz.resultFailText")) + "</p>" +
          '<div class="result-chips">' +
            '<span class="badge ' + (r.passed ? "badge-success" : "") + '">' + SCA.icon(r.passed ? "check-circle" : "info", "icon-sm") + t("quiz.correctCount", { a: r.correct, b: r.total }) + "</span>" +
            (engine.newBest ? '<span class="badge badge-gold">' + SCA.icon("trophy", "icon-sm") + t("quiz.new") + "</span>" : "") +
          "</div>" +
          '<div class="result-actions">' +
            '<button class="btn btn-primary" data-act="retry">' + SCA.icon("refresh", "icon-sm") + t("quiz.retry") + "</button>" +
            '<a class="btn btn-ghost" href="' + (opts.reviewHref || "#/courses") + '">' + t("quiz.reviewLessons") + "</a>" +
          "</div>" +
        "</div>"
      );
      var fg = container.querySelector(".ring-fg");
      if (fg) requestAnimationFrame(function () { requestAnimationFrame(function () { fg.style.strokeDashoffset = fg.getAttribute("data-target"); }); });
      container.querySelector('[data-act="retry"]').addEventListener("click", function () {
        engine.start();
        render();
        window.scrollTo(0, 0);
      });
    }

    render();
    return {
      render: render,
      engine: engine,
      markBest: function (isBest) { engine.newBest = isBest; if (engine.phase === "result") render(); }
    };
  }

  SCA.Quiz = { mount: mount, Engine: Engine, ringSvg: ringSvg };
})((window.SCA = window.SCA || {}));

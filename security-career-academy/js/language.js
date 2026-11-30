/* ==========================================================================
   Language — UI label dictionary (English / Hindi) and helpers.

   - SCA.t("key", {vars})   translate a UI label
   - SCA.tr({en, hi})       pick the current language from a content object
   - SCA.setLang("hi")      switch language (persists, fires "sca:lang")

   Learning content (courses, lessons, quizzes) lives in /data/*.json and uses
   the same { "en": "...", "hi": "..." } shape.
   ========================================================================== */
(function (SCA) {
  "use strict";

  var STORAGE_KEY = "sca.lang";
  var SUPPORTED = ["en", "hi"];
  var current = "en";

  var STRINGS = {
    en: {
      "nav.home": "Home",
      "nav.courses": "Courses",
      "nav.practice": "Practice",
      "nav.progress": "Progress",
      "nav.profile": "Profile",
      "nav.main": "Main navigation",

      "common.search": "Search",
      "common.profile": "Profile",
      "common.language": "Language",
      "common.back": "Back",
      "common.loading": "Loading…",
      "common.retry": "Try again",
      "common.viewAll": "View all",
      "common.min": "{n} min",
      "common.hoursShort": "{n}h",
      "common.lessons": "{n} lessons",
      "common.lessonsOne": "1 lesson",
      "common.courses": "{n} courses",
      "common.coursesOne": "1 course",
      "common.completed": "Completed",
      "common.current": "Up next",
      "common.locked": "Locked",
      "common.soon": "Coming soon",
      "common.days": "{n} days",
      "common.daysOne": "1 day",
      "common.of": "{a} of {b}",
      "common.home": "Home",
      "common.close": "Close",

      "home.greet.morning": "Good morning",
      "home.greet.afternoon": "Good afternoon",
      "home.greet.evening": "Good evening",
      "home.greet.night": "Welcome back",
      "home.welcome": "Build Your Security Career",
      "home.heroDesc": "Short, practical lessons made for guards and supervisors.",
      "home.continueLearning": "Continue Learning",
      "home.startLearning": "Start Learning",
      "home.upNext": "Up next",
      "home.progressTitle": "Your Learning Progress",
      "home.overall": "Overall progress",
      "home.overallShort": "Done",
      "home.completedLessons": "Lessons completed",
      "home.learningHours": "Learning hours",
      "home.weeklyStreak": "Weekly streak",
      "home.categories": "Learning Categories",
      "home.categoriesSub": "Choose a topic to begin",
      "home.featured": "Featured Courses",
      "home.featuredSub": "Hand-picked to get you started",
      "home.daily": "Daily Practice",
      "home.dailySub": "Five minutes a day builds a strong habit",
      "home.career": "Career Growth",
      "home.careerSub": "Your path from guard to professional",
      "home.adLabel": "Advertisement",
      "home.adText": "Ad space (placeholder)",

      "practice.title": "Practice",
      "practice.sub": "Test yourself and build confidence every day.",
      "practice.dailyQuiz": "Daily Quiz",
      "practice.dailyQuizDesc": "Six questions on fire safety. Takes about five minutes.",
      "practice.takeQuiz": "Start Quiz",
      "practice.bestScore": "Best score: {n}%",
      "practice.iqLabel": "Interview question of the day",
      "practice.showTip": "Show how to answer",
      "practice.hideTip": "Hide answer tip",
      "practice.tipTitle": "How to answer",
      "practice.challengeLabel": "Security knowledge challenge",
      "practice.challengeTitle": "What would you do?",
      "practice.right": "Correct!",
      "practice.wrong": "Not quite.",
      "practice.newChallenge": "Try another",
      "practice.newQuestion": "Next question",

      "courses.title": "Courses",
      "courses.sub": "Practical training for every step of your career.",
      "courses.all": "All",
      "courses.emptyTitle": "No courses here yet",
      "courses.emptyText": "New courses for this topic are on the way. Meanwhile, explore other categories.",
      "courses.showAll": "Show all courses",

      "level.beginner": "Beginner",
      "level.intermediate": "Intermediate",
      "level.advanced": "Advanced",

      "course.duration": "Duration",
      "course.lessons": "Lessons",
      "course.progress": "Progress",
      "course.level": "Level",
      "course.about": "About this course",
      "course.start": "Start Learning",
      "course.continue": "Continue Learning",
      "course.review": "Review Course",
      "course.takeQuiz": "Take the quiz",
      "course.lessonsDone": "{a}/{b} lessons",
      "course.lockedToast": "Complete the previous lesson to unlock this one.",
      "course.soonToast": "This lesson will be added soon.",
      "course.thumbStart": "Start Learning",
      "course.thumbContinue": "Continue",
      "course.thumbReview": "Review",
      "course.contents": "Course content",

      "lesson.importantPoints": "Important Points",
      "lesson.example": "Example Scenario",
      "lesson.summary": "Key Learning Summary",
      "lesson.prev": "Previous Lesson",
      "lesson.next": "Next Lesson",
      "lesson.markDone": "Mark as Completed",
      "lesson.done": "Completed",
      "lesson.bookmark": "Bookmark",
      "lesson.bookmarked": "Bookmarked",
      "lesson.bookmarkAdded": "Lesson bookmarked",
      "lesson.bookmarkRemoved": "Bookmark removed",
      "lesson.doneToast": "Lesson marked as completed",
      "lesson.undoneToast": "Lesson marked as not completed",
      "lesson.courseDone": "Course completed!",
      "lesson.soonTitle": "This lesson is coming soon",
      "lesson.soonText": "The full content will be added through the JSON data files. Meanwhile, try another lesson.",
      "lesson.backToCourse": "Back to course",
      "lesson.minutes": "{n} min read",
      "lesson.lessonOf": "Lesson {a} of {b}",
      "lesson.nextLocked": "Mark this lesson as completed to unlock the next one.",
      "lesson.lastLesson": "This is the last lesson",

      "quiz.introTitle": "Ready to test yourself?",
      "quiz.questions": "{n} questions",
      "quiz.minutes": "About {n} min",
      "quiz.pass": "Pass mark {n}%",
      "quiz.start": "Start Quiz",
      "quiz.questionNo": "Question {a} of {b}",
      "quiz.submit": "Submit Answer",
      "quiz.next": "Next Question",
      "quiz.seeResult": "See Result",
      "quiz.correct": "Correct!",
      "quiz.incorrect": "Incorrect",
      "quiz.correctAnswer": "Correct answer: {a}",
      "quiz.explanation": "Explanation",
      "quiz.selectFirst": "Please select an answer first.",
      "quiz.score": "Your score",
      "quiz.resultPass": "Well done! You passed.",
      "quiz.resultFail": "Keep practising. You can do better.",
      "quiz.resultPassText": "You are building real safety knowledge.",
      "quiz.resultFailText": "Review the lessons and try the quiz again.",
      "quiz.correctCount": "{a} of {b} correct",
      "quiz.retry": "Try Again",
      "quiz.reviewLessons": "Review Lessons",
      "quiz.exit": "Exit quiz",
      "quiz.exitConfirm": "Leave this quiz? Your answers will not be saved.",
      "quiz.new": "New best score!",

      "progress.title": "My Progress",
      "progress.sub": "Everything you have learned on this device.",
      "progress.thisWeek": "This week",
      "progress.minutesShort": "{n}m",
      "progress.courseProgress": "Course progress",
      "progress.bookmarks": "Bookmarked lessons",
      "progress.noBookmarks": "No bookmarks yet. Tap the bookmark icon inside a lesson to save it here.",
      "progress.quizScores": "Quiz results",
      "progress.noQuiz": "You have not taken a quiz yet.",
      "progress.streakNow": "Current streak",
      "progress.totalMinutes": "Minutes learned",
      "progress.lessonsDone": "Lessons done",
      "progress.quizzesTaken": "Quizzes taken",
      "progress.attempts": "{n} attempts",
      "progress.attemptsOne": "1 attempt",
      "progress.best": "Best {n}%",

      "profile.title": "Profile",
      "profile.guest": "Guest Learner",
      "profile.subtitle": "Learning on this device",
      "profile.yourName": "Your name",
      "profile.namePlaceholder": "Enter your name",
      "profile.save": "Save",
      "profile.saved": "Name saved",
      "profile.settings": "Settings",
      "profile.language": "Language",
      "profile.languageHelp": "Switch between English and Hindi",
      "profile.reset": "Reset progress",
      "profile.resetHelp": "Clear lessons, quiz scores and bookmarks on this device",
      "profile.resetButton": "Reset",
      "profile.resetConfirm": "Reset all progress on this device? This cannot be undone.",
      "profile.resetDone": "Progress has been reset",
      "profile.localNote": "This app has no sign-in or cloud sync. Your progress is stored only in this browser or device.",
      "profile.demoNote": "The first launch shows sample progress so you can preview the screens. Use Reset to start fresh.",
      "profile.about": "About",
      "profile.version": "Version {v}",

      "search.title": "Search",
      "search.placeholder": "Search courses and lessons",
      "search.hint": "Type a topic such as fire, interview or gate.",
      "search.noResults": "No results found",
      "search.noResultsText": "Try a different word or browse the categories.",
      "search.courses": "Courses",
      "search.lessons": "Lessons",

      "state.errorTitle": "Something went wrong",
      "state.errorText": "We could not load the learning content. Check your connection and try again.",
      "state.errorFile": "Problem file: {f}",
      "state.notFoundTitle": "Page not found",
      "state.notFoundText": "The page you are looking for does not exist.",
      "state.goHome": "Go to Home",

      "days.short": ["M", "T", "W", "T", "F", "S", "S"],
      "days.name": ["Monday", "Tuesday", "Wednesday", "Thursday", "Friday", "Saturday", "Sunday"],
      "offline.ready": "Ready to work offline"
    },

    hi: {
      "nav.home": "होम",
      "nav.courses": "कोर्स",
      "nav.practice": "अभ्यास",
      "nav.progress": "प्रगति",
      "nav.profile": "प्रोफ़ाइल",
      "nav.main": "मुख्य नेविगेशन",

      "common.search": "खोजें",
      "common.profile": "प्रोफ़ाइल",
      "common.language": "भाषा",
      "common.back": "वापस",
      "common.loading": "लोड हो रहा है…",
      "common.retry": "फिर कोशिश करें",
      "common.viewAll": "सभी देखें",
      "common.min": "{n} मिनट",
      "common.hoursShort": "{n} घंटे",
      "common.lessons": "{n} पाठ",
      "common.lessonsOne": "1 पाठ",
      "common.courses": "{n} कोर्स",
      "common.coursesOne": "1 कोर्स",
      "common.completed": "पूर्ण",
      "common.current": "अगला पाठ",
      "common.locked": "लॉक",
      "common.soon": "जल्द आ रहा है",
      "common.days": "{n} दिन",
      "common.daysOne": "1 दिन",
      "common.of": "{b} में से {a}",
      "common.home": "होम",
      "common.close": "बंद करें",

      "home.greet.morning": "सुप्रभात",
      "home.greet.afternoon": "नमस्कार",
      "home.greet.evening": "शुभ संध्या",
      "home.greet.night": "वापसी पर स्वागत है",
      "home.welcome": "अपना सिक्योरिटी करियर बनाएं",
      "home.heroDesc": "गार्ड और सुपरवाइज़र के लिए छोटे, व्यावहारिक पाठ।",
      "home.continueLearning": "सीखना जारी रखें",
      "home.startLearning": "सीखना शुरू करें",
      "home.upNext": "अगला पाठ",
      "home.progressTitle": "आपकी सीखने की प्रगति",
      "home.overall": "कुल प्रगति",
      "home.overallShort": "पूर्ण",
      "home.completedLessons": "पूरे किए गए पाठ",
      "home.learningHours": "सीखने के घंटे",
      "home.weeklyStreak": "साप्ताहिक सिलसिला",
      "home.categories": "सीखने की श्रेणियाँ",
      "home.categoriesSub": "शुरू करने के लिए कोई विषय चुनें",
      "home.featured": "चुनिंदा कोर्स",
      "home.featuredSub": "आपकी शुरुआत के लिए चुने गए",
      "home.daily": "दैनिक अभ्यास",
      "home.dailySub": "रोज़ पाँच मिनट से मज़बूत आदत बनती है",
      "home.career": "करियर विकास",
      "home.careerSub": "गार्ड से पेशेवर तक आपका रास्ता",
      "home.adLabel": "विज्ञापन",
      "home.adText": "विज्ञापन स्थान (नमूना)",

      "practice.title": "अभ्यास",
      "practice.sub": "हर दिन खुद को परखें और आत्मविश्वास बढ़ाएं।",
      "practice.dailyQuiz": "दैनिक क्विज़",
      "practice.dailyQuizDesc": "अग्नि सुरक्षा पर छह प्रश्न। लगभग पाँच मिनट लगेंगे।",
      "practice.takeQuiz": "क्विज़ शुरू करें",
      "practice.bestScore": "सर्वश्रेष्ठ स्कोर: {n}%",
      "practice.iqLabel": "आज का इंटरव्यू प्रश्न",
      "practice.showTip": "उत्तर देने का तरीका देखें",
      "practice.hideTip": "सुझाव छिपाएं",
      "practice.tipTitle": "उत्तर कैसे दें",
      "practice.challengeLabel": "सुरक्षा ज्ञान चुनौती",
      "practice.challengeTitle": "आप क्या करेंगे?",
      "practice.right": "सही!",
      "practice.wrong": "सही नहीं।",
      "practice.newChallenge": "दूसरी चुनौती",
      "practice.newQuestion": "अगला प्रश्न",

      "courses.title": "कोर्स",
      "courses.sub": "आपके करियर के हर चरण के लिए व्यावहारिक प्रशिक्षण।",
      "courses.all": "सभी",
      "courses.emptyTitle": "यहाँ अभी कोई कोर्स नहीं है",
      "courses.emptyText": "इस विषय के नए कोर्स जल्द आ रहे हैं। तब तक दूसरी श्रेणियाँ देखें।",
      "courses.showAll": "सभी कोर्स दिखाएं",

      "level.beginner": "शुरुआती",
      "level.intermediate": "मध्यम",
      "level.advanced": "उन्नत",

      "course.duration": "अवधि",
      "course.lessons": "पाठ",
      "course.progress": "प्रगति",
      "course.level": "स्तर",
      "course.about": "इस कोर्स के बारे में",
      "course.start": "सीखना शुरू करें",
      "course.continue": "सीखना जारी रखें",
      "course.review": "कोर्स दोबारा देखें",
      "course.takeQuiz": "क्विज़ दें",
      "course.lessonsDone": "{a}/{b} पाठ",
      "course.lockedToast": "इसे खोलने के लिए पिछला पाठ पूरा करें।",
      "course.soonToast": "यह पाठ जल्द जोड़ा जाएगा।",
      "course.thumbStart": "सीखना शुरू करें",
      "course.thumbContinue": "जारी रखें",
      "course.thumbReview": "दोबारा देखें",
      "course.contents": "कोर्स की सामग्री",

      "lesson.importantPoints": "महत्वपूर्ण बिंदु",
      "lesson.example": "उदाहरण परिदृश्य",
      "lesson.summary": "मुख्य सीख का सारांश",
      "lesson.prev": "पिछला पाठ",
      "lesson.next": "अगला पाठ",
      "lesson.markDone": "पूरा हुआ चिह्नित करें",
      "lesson.done": "पूर्ण",
      "lesson.bookmark": "बुकमार्क",
      "lesson.bookmarked": "बुकमार्क किया",
      "lesson.bookmarkAdded": "पाठ बुकमार्क किया गया",
      "lesson.bookmarkRemoved": "बुकमार्क हटाया गया",
      "lesson.doneToast": "पाठ पूर्ण चिह्नित किया गया",
      "lesson.undoneToast": "पाठ अपूर्ण चिह्नित किया गया",
      "lesson.courseDone": "कोर्स पूरा हुआ!",
      "lesson.soonTitle": "यह पाठ जल्द आ रहा है",
      "lesson.soonText": "पूरी सामग्री JSON डेटा फ़ाइलों के ज़रिए जोड़ी जाएगी। तब तक कोई दूसरा पाठ आज़माएं।",
      "lesson.backToCourse": "कोर्स पर वापस",
      "lesson.minutes": "{n} मिनट का पाठ",
      "lesson.lessonOf": "{b} में से पाठ {a}",
      "lesson.nextLocked": "अगला पाठ खोलने के लिए इस पाठ को पूर्ण चिह्नित करें।",
      "lesson.lastLesson": "यह आख़िरी पाठ है",

      "quiz.introTitle": "खुद को परखने के लिए तैयार हैं?",
      "quiz.questions": "{n} प्रश्न",
      "quiz.minutes": "लगभग {n} मिनट",
      "quiz.pass": "उत्तीर्ण अंक {n}%",
      "quiz.start": "क्विज़ शुरू करें",
      "quiz.questionNo": "प्रश्न {a} / {b}",
      "quiz.submit": "उत्तर जमा करें",
      "quiz.next": "अगला प्रश्न",
      "quiz.seeResult": "परिणाम देखें",
      "quiz.correct": "सही उत्तर!",
      "quiz.incorrect": "गलत उत्तर",
      "quiz.correctAnswer": "सही उत्तर: {a}",
      "quiz.explanation": "स्पष्टीकरण",
      "quiz.selectFirst": "कृपया पहले कोई उत्तर चुनें।",
      "quiz.score": "आपका स्कोर",
      "quiz.resultPass": "बहुत बढ़िया! आप उत्तीर्ण हुए।",
      "quiz.resultFail": "अभ्यास जारी रखें। आप और बेहतर कर सकते हैं।",
      "quiz.resultPassText": "आप सुरक्षा का असली ज्ञान बना रहे हैं।",
      "quiz.resultFailText": "पाठ दोबारा पढ़ें और क्विज़ फिर से दें।",
      "quiz.correctCount": "{b} में से {a} सही",
      "quiz.retry": "फिर से कोशिश करें",
      "quiz.reviewLessons": "पाठ दोबारा देखें",
      "quiz.exit": "क्विज़ छोड़ें",
      "quiz.exitConfirm": "क्या आप यह क्विज़ छोड़ना चाहते हैं? आपके उत्तर सहेजे नहीं जाएंगे।",
      "quiz.new": "नया सर्वश्रेष्ठ स्कोर!",

      "progress.title": "मेरी प्रगति",
      "progress.sub": "इस डिवाइस पर आपने जो कुछ सीखा है।",
      "progress.thisWeek": "इस सप्ताह",
      "progress.minutesShort": "{n} मि.",
      "progress.courseProgress": "कोर्स की प्रगति",
      "progress.bookmarks": "बुकमार्क किए गए पाठ",
      "progress.noBookmarks": "अभी कोई बुकमार्क नहीं है। किसी पाठ में बुकमार्क आइकन दबाकर उसे यहाँ सहेजें।",
      "progress.quizScores": "क्विज़ के परिणाम",
      "progress.noQuiz": "आपने अभी तक कोई क्विज़ नहीं दिया है।",
      "progress.streakNow": "मौजूदा सिलसिला",
      "progress.totalMinutes": "सीखे गए मिनट",
      "progress.lessonsDone": "पूरे किए पाठ",
      "progress.quizzesTaken": "दिए गए क्विज़",
      "progress.attempts": "{n} प्रयास",
      "progress.attemptsOne": "1 प्रयास",
      "progress.best": "सर्वश्रेष्ठ {n}%",

      "profile.title": "प्रोफ़ाइल",
      "profile.guest": "अतिथि शिक्षार्थी",
      "profile.subtitle": "इस डिवाइस पर सीखना",
      "profile.yourName": "आपका नाम",
      "profile.namePlaceholder": "अपना नाम लिखें",
      "profile.save": "सहेजें",
      "profile.saved": "नाम सहेजा गया",
      "profile.settings": "सेटिंग्स",
      "profile.language": "भाषा",
      "profile.languageHelp": "अंग्रेज़ी और हिंदी के बीच बदलें",
      "profile.reset": "प्रगति रीसेट करें",
      "profile.resetHelp": "इस डिवाइस पर पाठ, क्विज़ स्कोर और बुकमार्क मिटाएं",
      "profile.resetButton": "रीसेट",
      "profile.resetConfirm": "इस डिवाइस की सारी प्रगति रीसेट करें? इसे वापस नहीं किया जा सकता।",
      "profile.resetDone": "प्रगति रीसेट हो गई",
      "profile.localNote": "इस ऐप में साइन-इन या क्लाउड सिंक नहीं है। आपकी प्रगति केवल इसी ब्राउज़र या डिवाइस में सहेजी जाती है।",
      "profile.demoNote": "पहली बार खोलने पर नमूना प्रगति दिखती है ताकि आप स्क्रीन देख सकें। नए सिरे से शुरू करने के लिए रीसेट का उपयोग करें।",
      "profile.about": "ऐप के बारे में",
      "profile.version": "संस्करण {v}",

      "search.title": "खोज",
      "search.placeholder": "कोर्स और पाठ खोजें",
      "search.hint": "कोई विषय लिखें, जैसे आग, इंटरव्यू या गेट।",
      "search.noResults": "कोई परिणाम नहीं मिला",
      "search.noResultsText": "कोई दूसरा शब्द आज़माएं या श्रेणियाँ देखें।",
      "search.courses": "कोर्स",
      "search.lessons": "पाठ",

      "state.errorTitle": "कुछ गड़बड़ हो गई",
      "state.errorText": "हम सीखने की सामग्री लोड नहीं कर सके। अपना कनेक्शन जाँचें और फिर कोशिश करें।",
      "state.errorFile": "समस्या वाली फ़ाइल: {f}",
      "state.notFoundTitle": "पृष्ठ नहीं मिला",
      "state.notFoundText": "आप जो पृष्ठ खोज रहे हैं वह मौजूद नहीं है।",
      "state.goHome": "होम पर जाएं",

      "days.short": ["सो", "मं", "बु", "गु", "शु", "श", "र"],
      "days.name": ["सोमवार", "मंगलवार", "बुधवार", "गुरुवार", "शुक्रवार", "शनिवार", "रविवार"],
      "offline.ready": "ऑफ़लाइन चलने के लिए तैयार"
    }
  };

  function interpolate(str, vars) {
    if (!vars) return str;
    return str.replace(/\{(\w+)\}/g, function (m, k) {
      return vars[k] !== undefined ? vars[k] : m;
    });
  }

  SCA.getLang = function () { return current; };
  SCA.supportedLangs = SUPPORTED;
  SCA.STRINGS = STRINGS;

  /** Translate a UI label. Falls back to English, then to the key itself. */
  SCA.t = function (key, vars) {
    var val = STRINGS[current][key];
    if (val === undefined) val = STRINGS.en[key];
    if (val === undefined) return key;
    return typeof val === "string" ? interpolate(val, vars) : val;
  };

  /** Pick the current language from a content object: { en: "...", hi: "..." } */
  SCA.tr = function (obj) {
    if (obj == null) return "";
    if (typeof obj === "string") return obj;
    return obj[current] != null ? obj[current] : (obj.en != null ? obj.en : "");
  };

  /** Plural helper for "1 lesson" vs "{n} lessons" (baseKey + "One" for the singular). */
  SCA.count = function (n, baseKey) {
    if (n === 1 && STRINGS.en[baseKey + "One"]) return SCA.t(baseKey + "One");
    return SCA.t(baseKey, { n: n });
  };

  SCA.setLang = function (lang, silent) {
    if (SUPPORTED.indexOf(lang) === -1) lang = "en";
    current = lang;
    try { localStorage.setItem(STORAGE_KEY, lang); } catch (e) { /* storage may be blocked */ }
    document.documentElement.lang = lang;
    SCA.applyStaticLabels();
    if (!silent) {
      document.dispatchEvent(new CustomEvent("sca:lang", { detail: { lang: lang } }));
    }
  };

  SCA.initLang = function (defaultLang) {
    var saved = null;
    try { saved = localStorage.getItem(STORAGE_KEY); } catch (e) { /* ignore */ }
    var lang = saved && SUPPORTED.indexOf(saved) !== -1 ? saved : (defaultLang || "en");
    SCA.setLang(lang, true);
  };

  /** Translate elements that carry data-i18n / data-i18n-aria attributes. */
  SCA.applyStaticLabels = function (root) {
    var scope = root || document;
    scope.querySelectorAll("[data-i18n]").forEach(function (el) {
      el.textContent = SCA.t(el.getAttribute("data-i18n"));
    });
    scope.querySelectorAll("[data-i18n-aria]").forEach(function (el) {
      el.setAttribute("aria-label", SCA.t(el.getAttribute("data-i18n-aria")));
    });
    scope.querySelectorAll("[data-i18n-title]").forEach(function (el) {
      el.setAttribute("title", SCA.t(el.getAttribute("data-i18n-title")));
    });
  };
})((window.SCA = window.SCA || {}));

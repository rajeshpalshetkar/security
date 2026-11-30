# Security Career Academy

**Learn. Practice. Grow. Lead.**

A premium, mobile-first, bilingual (English / Hindi) learning app for security guards, supervisors and interview candidates. Built with plain HTML5, CSS3 and vanilla JavaScript. No frameworks, no build step, no backend.

This is a **design and architecture foundation**: the UI, navigation, quiz engine and JSON content pipeline all work. Full course content is meant to be added later as JSON files.

---

## Run locally

The app loads its content from JSON files with `fetch()`, so it must be served over HTTP. Opening `index.html` by double-click (`file://`) will show the error screen.

Pick any one:

```bash
# Python (already installed on most computers)
cd security-career-academy
python3 -m http.server 8080

# Node
npx serve .
```

Then open <http://localhost:8080> in your browser.
On a phone: connect to the same Wi-Fi and open `http://<your-computer-ip>:8080`.
Use browser DevTools → device toolbar to preview Android screen sizes.

---

## What works

| Area | Details |
| --- | --- |
| Home | Header, language switch, search, hero card with Continue Learning, progress ring, weekly streak, 10 category cards, featured courses, daily practice, career growth, ad placeholder |
| Courses | Filter by category, course cards with progress |
| Course detail | Banner, stats, chapter-wise lessons with completed / current / locked / coming-soon states |
| Lesson | Breadcrumbs, content, important points, example scenario, summary, previous / next, mark as completed, bookmark |
| Quiz | Intro, progress bar, select + submit, correct/incorrect feedback with explanation, final score screen |
| Practice | Daily quiz, interview question of the day, knowledge challenge |
| Progress | Totals, weekly activity chart, per-course progress, quiz scores, bookmarks |
| Profile | Name, language, reset progress |
| Search | Searches courses and lesson text in the current language |
| Language | English / Hindi, remembered between visits |
| States | Loading skeletons, empty states, error state with retry |
| Offline | Service worker caches the app shell and content |

Progress is stored **only on the device** (localStorage). There is no sign-in and no cloud sync. On first launch the app seeds a little sample progress so the screens look alive; **Profile → Reset** clears it.

---

## Project structure

```
security-career-academy/
├── index.html
├── manifest.json
├── service-worker.js
├── data/
│   ├── config.json            categories, daily practice, career paths, sample progress
│   ├── courses.json           courses → chapters → lesson ids
│   ├── lessons.json           lesson content
│   └── quiz-fire-safety.json  sample quiz (6 bilingual questions)
├── css/
│   ├── style.css              design tokens, base styles, app shell, bottom nav
│   ├── components.css         buttons, cards, quiz, lesson, states…
│   └── responsive.css         phone → tablet → desktop sidebar
├── js/
│   ├── icons.js               inline SVG icon set
│   ├── language.js            UI labels (EN/HI) and helpers
│   ├── storage.js             local progress
│   ├── data-loader.js         reusable JSON loader (cache, timeout, errors)
│   ├── navigation.js          hash router, bottom nav and sidebar
│   ├── quiz-engine.js         quiz logic and UI
│   └── app.js                 screens and start-up
└── assets/
    ├── icons/                 app icons
    └── images/
```

---

## Adding content (no code changes)

Every piece of text uses the shape `{ "en": "...", "hi": "..." }`.

**New course** → add an entry to `data/courses.json`:

```json
{
  "id": "fire-safety-002",
  "category": "fire-safety",
  "level": "intermediate",
  "durationMinutes": 40,
  "featured": false,
  "icon": "flame",
  "gradient": ["#C2410C", "#F28C3A"],
  "quizId": "quiz-fire-safety",
  "title": { "en": "Advanced Fire Safety", "hi": "उन्नत अग्नि सुरक्षा" },
  "description": { "en": "…", "hi": "…" },
  "chapters": [
    { "id": "c1", "title": { "en": "Chapter 1", "hi": "अध्याय 1" }, "lessons": ["fs2-l1"] }
  ]
}
```

- `category` must match an `id` in `config.json → categories`.
- `level` is `beginner`, `intermediate` or `advanced`.
- `icon` can be any name from `js/icons.js`.

**New lesson** → add to `data/lessons.json` with `courseId`, `title`, `body` (array of paragraphs per language), `keyPoints`, `scenario` and `summary`. Add `"status": "coming-soon"` for a placeholder with no content yet.

**New quiz** → copy `data/quiz-fire-safety.json` to `data/quiz-<name>.json`. Each question has `options` (any number from 2 to 6) and a zero-based `correct` index. Point a course at it with `"quizId": "quiz-<name>"`.

**Lesson unlocking:** lessons unlock in order. A lesson opens after the previous lesson is marked as completed.

**New language labels** → add keys to both `en` and `hi` in `js/language.js`.

---

## Design system

Colours are CSS variables at the top of `css/style.css`:

| Token | Value |
| --- | --- |
| `--primary` | `#123B73` |
| `--navy` | `#0A2342` |
| `--gold` | `#E5B84B` |
| `--bg` | `#F5F8FC` |
| `--text` | `#172B45` |
| `--muted` | `#6B7C93` |
| `--success` | `#15966B` |

Fonts (Google Fonts): Plus Jakarta Sans (headings), Inter (body), Noto Sans Devanagari (Hindi). If the device is offline the app falls back to system fonts.

---

## Advertisement placeholder

`adSlot()` in `js/app.js` draws a clearly labelled, dashed placeholder at the bottom of the Home, Courses, Practice and Lesson pages. It is never shown inside a quiz. Replace the placeholder box with your ad SDK view later.

---

## Packaging as an Android app (Capacitor)

```bash
npm init -y
npm install @capacitor/core @capacitor/cli @capacitor/android
npx cap init "Security Career Academy" com.example.securitycareeracademy --web-dir .
npx cap add android
npx cap sync
npx cap open android
```

Notes:

- The router uses `#/hash` URLs, which work inside the Capacitor WebView.
- Fonts load from Google Fonts. For fully offline use, download the font files into `assets/fonts/` and replace the `<link>` in `index.html` with `@font-face` rules.
- The service worker is skipped automatically on non-http(s) origins.
- Keep `--web-dir` pointing at a folder that contains only the web files (copy them to `www/` if you do not want `README.md` bundled).

---

## Browser support

Current Chrome, Edge, Firefox and Safari; Android WebView 90+.

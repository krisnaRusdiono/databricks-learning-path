# Interactive lessons

A small offline app for this learning path. No install, no server: open `index.html` in a browser (double-click it).

- **Course map:** all levels and lessons; camps on the map fill in as you finish lessons.
- **Lessons:** missions (explore, multiple choice, trap-or-truth, put-in-order). Each mission shows an explanation when you finish it, and the full module recap unlocks when every mission is done.
- **Definitions:** hover or tap any dotted-underlined term. They are hidden inside unanswered questions so they cannot give the answer away.
- **Easy and Hard modes:** switch any time on the course map or in a lesson. Each mode is its own run with its own progress and trophies. Easy keeps answer positions fixed; Hard reshuffles the options, the question order and put-in-order steps on every attempt (Retry or Reset), while keeping them still as you answer. Hands-on tasks ("Mark done") are shared by both modes.
- **Trophies:** finishing every lesson in a level earns that level's trophy in the current mode, plus one for the whole course. They are scored on **first tries only**: Bronze for finishing, Silver at 80%, Gold at 95%. Retry and **Reset this lesson** never change a first try, so trophies cannot be farmed; only **Reset all progress** clears them.
- **Name:** asked on first visit and shown on the course map; **Change name** edits it.
- **Progress:** saved automatically in this browser (localStorage), along with your name. **Reset all progress** on the course map clears both modes, trophies and hands-on ticks (your name stays); **Reset this lesson** clears your answers in the current mode, keeping first tries and hands-on ticks. Use **Export progress** to save a `.json` backup, and **Import progress** to restore it on another computer or browser.
- **Install as an app:** on the hosted site, use the browser's install option (Chrome or Edge: the install icon in the address bar; Android: menu → Install app; iPhone and iPad: Safari → Share → Add to Home Screen). Once loaded, it works offline.
- **Summary:** the bottom of each lesson summarises your own answers: score, a verdict against the 80% bar, strong missions, and every missed question to review.

## Files

| File | What it is |
|---|---|
| `index.html` | Entry page. One `<script>` tag per lesson. |
| `app.js` | The engine: map, lesson renderer, storage, definitions. |
| `style.css` | Look and layout. |
| `manifest.webmanifest` | App name, colours and icons, so browsers can install it. |
| `sw.js` | Service worker: caches every file for offline use and refreshes them in the background. |
| `icons/` | `icon.svg` is the source; the PNGs are rendered from it. |
| `lessons/course.js` | Outline of every lesson in the course (built or not). |
| `lessons/glossary.js` | Hover definitions. |
| `lessons/<id>.js` | One built lesson: data only. |

## Adding a lesson

1. Create `lessons/<id>.js` with `LESSONS.push({id, title, intro, missions: [...], summary})`, where `id` matches an entry in `lessons/course.js`. Copy `00-start-here.js` as a template.
2. Add `<script src="lessons/<id>.js"></script>` to `index.html` above `app.js`.

Mission types:

- `reveal`: `cards: [{label, title, rows: {name: text}}]`. Done when every card is opened.
- `mcq`: `items: [{q, o: [options], a: correctIndex, why}]`, or a shared `options` list on the mission.
  A question's own `o` options are shown in a stable shuffled order (seeded by lesson, mission and question), so write them in any order; `a` is still the index in your list. Shared `options` lists keep their order.
- `tf`: `items: [{q, a: true|false, why}]`.
- `order`: `steps: [...]` in the correct order, plus `doneMsg`.
- `check`: `tasks: [{title, how}]` for hands-on work in the real workspace. Done when every task is marked done.

Put code in questions as `<pre><code>...</code></pre>`; escape `<` and `&` as `&lt;` and `&amp;`.

Any mission can have `explain` (HTML shown when it is done). The lesson's `summary` (HTML) is the recap.

Lesson files are loaded as scripts rather than fetched as JSON, because browsers block `fetch()` from `file://` pages.

## The practice exams

`lessons/exam-associate.js` and `lessons/exam-professional.js` are generated from `../exams/associate-question-bank.md` and `../exams/professional-practice-exam.md`; do not edit them by hand. After changing a bank, run:

```
python3 interactive/tools/build-exam.py
```

Each `## Part ...` heading becomes a mission and each `**Qn.**` (or `**Q Pn.**`) a question. The script stops with a message if a question's options or answer line are malformed.

## Hosting

The live site, https://databricks-learning-path.vercel.app, is deployed by Vercel from [krisnaRusdiono/databricks-learning-path](https://github.com/krisnaRusdiono/databricks-learning-path), a copy of this repository on the author's personal account used only for hosting. To publish changes, push them to that copy as well.

The repo root `vercel.json` serves this folder as a static site (no build step), so importing the repo into Vercel needs no settings. Only `interactive/` is published; the markdown study notes stay in the repo.

**Offline and updates.** After the first visit over http(s), the service worker caches the page and every file `index.html` references, so new lessons need no extra step: add the `<script>` tag as usual. Visitors get changed files on their next visit after the change is deployed. Change `CACHE` in `sw.js` only when the service worker's own logic changes. Opening `index.html` straight from disk still works, without offline or install (browsers allow service workers only over http(s)).

**Progress format.** Version 2 stores `{name, mode, runs: {easy, hard}, tasks}`: each run holds per-mission answers (`ans`), first tries (`first`), a Hard attempt seed (`seed`) and earned `trophies`; `tasks` holds hands-on ticks. Version 1 files (saved before the modes existed) are upgraded on load or import into the Easy run.

Progress lives in each site's own localStorage, so a hosted copy starts empty: use **Export progress** in the local copy and **Import progress** on the hosted one.

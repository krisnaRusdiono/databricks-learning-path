# Contributing

Thanks for helping keep this course accurate. Databricks renames products and updates its exam guides often, so corrections are the most valuable contribution.

Send issues and pull requests to this repository. The live site at https://databricks-learning-path.vercel.app is deployed from a copy on the author's personal account ([krisnaRusdiono/databricks-learning-path](https://github.com/krisnaRusdiono/databricks-learning-path)) that is updated from here, so changes reach the site after they are merged here and the copy is synced.

## Good contributions

- **Fix something out of date:** a renamed product, a changed default, a removed feature. Link the official documentation or release note that shows the change.
- **Fix a mistake:** a wrong answer, an unclear question, a broken example. Explain what is wrong in the pull request.
- **Fill a gap:** a topic in the current exam guide that the course covers thinly. `ALIGNMENT.md` lists the known gaps.
- **Add glossary terms:** words in lessons that deserve a hover definition (`interactive/lessons/glossary.js`).

## Rules

- **No real exam questions.** Never add questions copied or remembered from a real Databricks exam ("brain dumps"). They break the Databricks certification agreement. Write your own, in the style of the exam.
- **Cite official sources.** Prefer docs.databricks.com, the official exam guides and release notes over blogs.
- **Keep the plain style.** Short sentences, everyday words, one idea per sentence. The course is written for people who know some SQL and little else.
- **One topic per pull request,** so it is easy to review.

## How the repository fits together

- **Markdown notes** (`level-*/`, `exams/`, `projects/`, `reference/`) are the study guide.
- **Interactive lessons** (`interactive/lessons/<id>.js`) are written separately from the notes. When you change a fact in a chapter, check the matching lesson too. The format is described in [interactive/README.md](interactive/README.md).
- **Practice exams** in the app are generated from `exams/*.md`. After editing an exam, run:

  ```
  python3 interactive/tools/build-exam.py
  ```

  and commit both the Markdown and the generated `interactive/lessons/exam-*.js`.
- **Exam alignment:** if you check the course against a new official exam guide, update `ALIGNMENT.md` with the date and what changed.

## Testing your change

Open `interactive/index.html` in a browser (double-click it) and play the lesson you changed. To test the installable app and offline mode, serve the folder over http, for example `python3 -m http.server -d interactive`, then open http://localhost:8000.

## License

By contributing, you agree that your contributions are licensed under the repository's licenses: CC BY 4.0 for content and MIT for code (see [LICENSE](LICENSE)).

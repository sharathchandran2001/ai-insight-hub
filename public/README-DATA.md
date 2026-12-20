# Your data files go here

This folder is intentionally missing `aiinsightdiary.json`.

That file was truncated in the project dump, so it was deliberately **left out
of this package** rather than shipped in a damaged state. Copy your own
`public/aiinsightdiary.json` across from your existing project before running.

`insightdiary.json` is present and unchanged.

Also worth adding: `og-image.png` at 1200×630. `index.html` now points at
`https://aiinsightshub.org/og-image.png` instead of the picsum.photos
placeholder that was there before, so social previews will 404 until you add it.

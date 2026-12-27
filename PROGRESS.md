# Progress: MBBS PYQ 3D

Plan and state of the 3D site. If the session stops, read this file and carry on from the first unticked step.

- Everything new lives in `app/` (source) and `dist/` (the two builds). The old pages are never edited.
- `node app/extract.mjs` makes `app/data.json` and `DATA_REPORT.md`.
- Pictures come from the OpenStax books on GitHub (wikimedia.org and openstax.org are blocked in this session). Clones live outside the repo in `/home/user/openstax`.

- `python3 -I app/pictures/build.py figs.jsonl /home/user/openstax` makes the pictures and `app/pictures/pictures.json` (only needed when pictures change; the results are in the repo).
- `cd app && npm install && npm run build` makes both builds. `npm test` checks the data and opens both builds in a real browser.

## Steps

- [x] 1. Data: 2,994 questions, 10 subjects, all match the original pages (DATA_REPORT.md)
- [x] 2. Pictures: 318 chapters and every topic asked 3 or more times; credits page
- [x] 3. 3D site
- [x] 4. Builds: `dist/offline/PYQ-3D.html` (all years), one file for each year beside it, `dist/online/`, and one website for each year: `dist/1st-year/`, `dist/2nd-year/`, `dist/3rd-year/`
- [x] 5. Tests and screenshots, phone and desktop, dark, light and Lite mode

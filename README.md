# MBBS PYQ Explorer

Interactive previous-year-question (PYQ) explorer for 2nd Year MBBS: **Pharmacology, Pathology and Microbiology**.

Live site: https://siyaramgadri1998-png.github.io/mbbs-pyq/

**1st year** (Anatomy, Physiology, Biochemistry) is a separate site: https://siyaramgadri1998-png.github.io/mbbs-pyq/1st-year/
Its data is built with `tools/build_1st_year.py`; `tools/make_offline_1st_year.py` packs it into one offline HTML file and `tools/make_art_1st_year.py` draws its subject backgrounds.

The same three 1st year subjects are also on one dark single-file page in the Mercury style: https://siyaramgadri1998-png.github.io/mbbs-pyq/mercury.html
It is built from the analysis Markdown files with `tools/build_mercury.py` and `tools/mercury_template.html`.

The same 2nd year questions are also told as a scroll story, with a filterable list below it: https://siyaramgadri1998-png.github.io/mbbs-pyq/scroll.html
`scroll.html` reads its questions from `index.html`, so there is no second copy of the data to update.

Every chapter has its own picture behind its name. `art.js` draws them in the browser (organ shapes from [Health Icons](https://healthicons.org), MIT); after changing it, raise `CACHE` in `sw.js`.
`tools/make_offline_1st_year.py FILE .` packs the 2nd year page into one offline HTML file.

**3rd year** (Ophthalmology, FMT, PSM, ENT) is a separate site: https://siyaramgadri1998-png.github.io/mbbs-pyq/3rd-year/
Its data is built from the analysis Markdown files with `tools/build_3rd_year.py`; `tools/make_art_3rd_year.py` draws its subject backgrounds and `tools/make_offline_1st_year.py FILE 3rd-year` packs it into one offline HTML file.

The same 3rd year questions also have a scroll-driven site, where a lamp lights each subject: https://siyaramgadri1998-png.github.io/mbbs-pyq/3rd-year-scroll/
`tools/make_scroll_3rd_year.py` builds it from `3rd-year/index.html` and `tools/scroll_3rd_year.html`, so run it again after the 3rd year page changes.

**All ten subjects in 3D**: `dist/online/` is a website folder that works on any static host, and `dist/offline/PYQ-3D.html` is the same site as one file that opens on a phone without internet. The three `dist/offline/…-Year-MBBS-PYQ-by-Siyaram1998.html` files hold one year each, and `dist/1st-year/`, `dist/2nd-year/`, `dist/3rd-year/` are the same as websites.
The code is in `app/`: `npm install && npm run build` makes both builds from `app/data.json`, and `npm test` checks the numbers and opens both builds in a browser. `app/extract.mjs` makes `data.json` from the pages above, so run it again after they change. Picture credits are inside the site.

For every question you can see its subject and chapter, which papers it came in (University, GMERS, Zydus and others) and how many times it was repeated.

- **Overview**: most-asked chapters, top 10 questions, marks pattern
- **Chapters**: all questions of a chapter, grouped by marks
- **Most repeated**: questions ranked by number of papers
- **Papers**: open any paper and see its questions
- **Year map**: chapter × year table
- **Search**: across all three subjects
- **Star / tick**: saved in your browser

| Subject | Papers | Questions |
|---|---|---|
| Pharmacology | 51 | 390 |
| Pathology | 45 | 335 |
| Microbiology | 40 | 344 |

All the sites can be installed as separate apps (**Install app** button) and work offline.

Made by **@siyaram1998**

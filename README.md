# gpengzhi.github.io

Personal academic homepage of Pengzhi Gao, built with Jekyll and deployed by
GitHub Pages at https://gpengzhi.github.io.

## Structure

- `_pages/` — all page content (about, publications, projects, resume, miscellaneous, 404, sitemap)
- `_config.yml` — site settings, author profile, navigation is in `_data/navigation.yml`
- `_layouts/`, `_includes/` — minimal templates (default/single/archive layouts, head/SEO/sidebar/footer includes)
- `_sass/`, `assets/css/main.scss` — styles (light and dark themes)
- `assets/js/` — `_main.js` is bundled into `main.min.js` with `npm run uglify`
- `images/` — profile photo, favicons, project images, Open Graph share card (`og-card.jpg`)
- `files/resume_en/`, `files/resume_cn/` — resume LaTeX sources and PDFs

## Local preview

```bash
bundle install
bundle exec jekyll serve -l -H localhost   # http://localhost:4000
```

## Rebuilding the JS bundle

```bash
npm install
npm run uglify
```

## Icons

The Font Awesome and Academicons fonts are subset to the glyphs the site uses,
and `_sass/_icons-used.scss` holds only the matching Font Awesome classes. After
adding or removing an icon class (e.g. `fa-brands fa-x-twitter`) in `_pages/`,
`_includes/`, `_layouts/` or `assets/js/`, regenerate them:

```bash
python3 -m pip install fonttools brotli   # once
python3 scripts/subset_fonts.py           # or: --check to verify without writing
```

The full fonts are kept in `assets/fonts-src/` (excluded from the built site).

## Updating content

Edit `_pages/*.md` directly. When a paper is accepted, update
`_pages/publications.md`, `_pages/about.md` (News), and both resumes, then
recompile the PDFs:

```bash
cd files/resume_en && pdflatex resume_en.tex && pdflatex resume_en.tex
cd ../resume_cn  && xelatex resume-zh_CN.tex && xelatex resume-zh_CN.tex
```

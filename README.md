# Personal site

A static site: plain HTML, one stylesheet, three small scripts. No build step,
no framework, no tracking. Hosts anywhere that serves files, including GitHub Pages.

## Files

| Path | What it is |
| --- | --- |
| `index.html` | Home: centered hero, phyllotaxis figure, contents list |
| `projects.html` | Projects, with stats and links |
| `research.html` | Papers and preprints, with fold-out abstracts |
| `animations.html` | Six interactive math pieces, computed live on canvas |
| `education.html` | Timeline, coursework, awards |
| `writing.html` | List of notes; posts live in `writing/` |
| `about.html` | Bio and a "Now" section (`about.html#now`) |
| `contact.html` | Email and links |
| `pm_resume.pdf` | Your CV, linked from the nav of every page |
| `erdos mordell.pdf` | Paper PDF, linked from the first research entry |
| `css/style.css` | All styling, including the grain and both themes |
| `js/site.js` | Theme toggle (remembered in localStorage) and keyboard shortcuts |
| `js/figures.js` | The small generative figure on each page |
| `js/animations.js` | The interactive pieces on the animations page |

## Things to replace first

Search the HTML for square brackets: `[one line about what you do]`,
`[School or affiliation]`, `[City, State]`, `[University]`, and so on.
The project, research, education and writing entries are realistic samples.
Swap the text and links; the markup around them is the pattern to copy.

Contact details are placeholders in two places: the footer of every page
(`hello@example.com`, `github.com/your-handle`, LinkedIn) and `contact.html`.

## Design knobs

Everything lives at the top of `css/style.css` as custom properties.

- `--bg`, `--ink`, `--accent` set the cream, the text, and the forest green.
  The `[data-theme="dark"]` block holds the night versions.
- `--grain-opacity` controls how strong the film grain is (0.22 on cream, 0.13 on dark).
  `--grain-blend` is `multiply` on cream and `screen` on dark.
  To change the grain texture itself, edit `baseFrequency` in the SVG inside `body::before`
  (higher is finer).
- Fonts are Newsreader and IBM Plex Mono from Google Fonts, with system fallbacks.
  To self-host, replace the `<link>` tags in each page's `<head>`.

## Figures

Each page carries one figure:

```html
<div class="figure" data-figure="phyllotaxis" data-ratio="1.5">
  <canvas></canvas>
  <div class="cap">caption</div>
</div>
```

Available names: `phyllotaxis`, `chaos`, `hilbert`, `harmonograph`, `life`,
`dejong`, `koch`. Figures draw only while on screen, redraw on theme change,
and draw their final state at once for visitors who prefer reduced motion.
A small "replay" control is added to each caption automatically; it restarts
the drawing from the beginning.

## Keyboard

`1`–`7` jump to the pages in nav order, `0` goes home, `d` toggles the night board.

## Deploying to GitHub Pages

This folder is the clone of `pmcoder6105/pmportfolio` on GitHub. The site files
sit at the repository root, and `.nojekyll` tells Pages to serve them as they are.

Once, in the repository settings on github.com, under **Pages**: Source "Deploy
from a branch", branch `main`, folder `/ (root)`. The site then appears at

    https://pmcoder6105.github.io/pmportfolio/

and every push to `main` republishes it within a minute or so. All links in the
site are relative, so the `/pmportfolio/` sub-path needs no changes. Renaming the
repository to `pmcoder6105.github.io` would move it to the root of that domain.

## Local preview

```bash
python3 -m http.server 8765
```

Then open http://localhost:8765/.

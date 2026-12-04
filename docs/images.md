# Social preview image and icons

Three files in `public/` have the palette and the typeface baked into pixels. They are the one
exception to "all styling comes from tokens", so they must be regenerated when the look changes.

| File | Size | Used for |
|---|---|---|
| `og-default.png` | 1200×630 | The preview card on LinkedIn, Instagram DMs, iMessage, Slack, X. Every page uses this same image. |
| `favicon.svg` | 64×64 box | Browser tab icon. It carries its own dark-mode rule, so it inverts with the browser's theme. |
| `apple-touch-icon.png` | 180×180 | Icon when a reader saves the site to a phone home screen. Cannot adapt to dark mode. |

The preview image shows the name in Source Serif 4, the tagline in Inter, and the domain in the
accent colour. The icons are a "Y" monogram: off-white on near-black.

## Regenerating them

```sh
npm install --no-save opentype.js @fontsource/source-serif-4 @fontsource/inter
node scripts/make-images.mjs
```

The script reads the light palette from `src/styles/tokens.css`, the domain from
`astro.config.mjs` and the tagline from `src/content/pages/site.md`, so after a change to any of
those it just needs re-running. The three packages are only needed by this script, which is why
they are installed with `--no-save` rather than added to `package.json`.

## The tagline is read, not written

The line under the name is the `description` in `src/content/pages/site.md` — the same line that
is the fallback summary in search results, in link previews and in the RSS feed. It used to be a
`TAGLINE` constant in the script, with a note to keep `SITE.ogImageAlt` in step by hand; it drifted
the first time the tagline changed, and a picture saying the old line is the kind of thing nobody
notices until it is on LinkedIn. Now there is one copy of it:

- the script paints it into `og-default.png`;
- `BaseHead.astro` builds the image's alt text from it (`Yoan Krastev: <description>`), so
  `src/consts.ts` no longer holds an `ogImageAlt`;
- `links.astro` does the same, which is why `src/lib/links.ts` has no `ogImageAlt` either, even
  though every other word on `/links` lives in that file.

**Changing the tagline therefore means re-running this script**, or the pixels and the alt text
disagree. Nothing in the build catches that, because the PNG is a static file in `public/`.

The line has to fit on one row: SVG text neither wraps nor clips, so an over-long one would simply
run off the side of the card. The script measures it first and stops with the numbers rather than
writing a broken image — about 1000px of room at the current size, which is roughly 60 characters.

## Why the script draws text as outlines

`sharp` renders SVG through a library that only sees fonts installed on the machine, so it cannot
use the site's self-hosted woff2 files, and `<text>` in the SVG would come out in some system
font. The script therefore converts each glyph to a vector path with `opentype.js`.

Two traps, both already handled in the script, worth knowing if it is ever rewritten:

- `font.getPath()` in opentype.js 2.0 returns **NaN** coordinates for these fonts, which silently
  truncates the text: the first image generated this way read "Yoan Kraste". The script places
  glyphs one at a time instead, using each glyph's advance width and kerning pair.
- Parsing these fonts throws on their `GSUB` table, so the script deletes it before use. Nothing
  in these images needs ligatures or contextual substitutions.

## Replacing them by hand

Any image editor will do, as long as:

- The preview image is exactly **1200×630** and saved as `public/og-default.png`. Keep text well
  inside the edges; some apps crop the card.
- The home-screen icon is **180×180** and saved as `public/apple-touch-icon.png`.
- `favicon.svg` stays an SVG. If it is replaced with a flat one, its dark-mode rule is lost, which
  is fine but makes it darker on dark browser chrome.

The filenames are referenced in `src/components/BaseHead.astro` (`SITE.ogImage` in
`src/consts.ts` for the preview image, `LINKS.meta.ogImage` for `/links`), so keep the names or
update those places. A hand-made image that says something other than the site-wide description
also needs its alt text un-wired from `site.md` in `BaseHead.astro` and `links.astro`.

## Per-article preview images

Not built. Every page currently shares one image. Adding per-article cards (the article's title
drawn on the same background) is on the [roadmap](roadmap.md).

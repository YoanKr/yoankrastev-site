# yoankrastev.com

Personal essay site for Yoan Krastev, a risk consultant leaving finance to write full time.
The essays are for people in the corporate world: work, ambition, career decisions, discipline, leaving stable paths.
Most readers arrive from LinkedIn and Instagram, on phones. The site has two jobs: make Yoan credible, and turn readers into newsletter subscribers.
The essays will eventually become a book, so the archive has to age well: no trendy effects, nothing that dates quickly.

`CLAUDE.md` is a symlink to this file. Edit `AGENTS.md`, keep the symlink.

**Naming:** the section is called **Essays** everywhere — nav label, headings, `/essays/` URLs, `src/pages/essays/`, `src/content/pages/essays.md`. Renamed from "Articles" on 2026-11-23; `public/_redirects` keeps every old `/articles/...` link working and must not be deleted. The top-left header link reads **Home**, not the site name.

**Repository:** `YoanKr/yoankrastev-site` on GitHub, work happens on `main`.

**Live:** <https://yoankrastev.com>, served by the Cloudflare Worker `yoankrastev-site`, which rebuilds and deploys automatically about a minute after every push to `main`. **A push is a publish** — check the build before pushing.

**More documentation:**

- [docs/decisions.md](docs/decisions.md) — why the site is built this way. Read before changing anything structural: layout widths, the theme switch, the newsletter signup, naming or URLs.
- [docs/roadmap.md](docs/roadmap.md) — what is still placeholder, and upgrades worth doing.
- [docs/deployment.md](docs/deployment.md) — hosting, going live, the domain checklist.
- [docs/images.md](docs/images.md) — the social preview image and icons, and how to regenerate them.
- [docs/links-page.md](docs/links-page.md) — the `/links` page for the social bios: how to change a link, the photo or an icon.
- [docs/ugc-page.md](docs/ugc-page.md) — the unlisted `/ugc/` portfolio page for brands: how to add a sample video, and the three things that keep it unlisted.

## Development

When starting the dev server, use background mode:

```
astro dev --background
```

Manage the background server with `astro dev stop`, `astro dev status`, and `astro dev logs`.
A saved markdown edit shows up in the browser in a second or two. If a change to a component's styles seems not to apply, restart the dev server before investigating; its CSS occasionally goes stale.

**A redrawn picture is worse than stale: it does not come back at all.** The Cloudflare adapter
runs the dev server inside the Workers runtime, which caches `/_image` responses on disk with
`max-age=31536000, immutable`, so redrawing an SVG leaves `astro dev` serving the old one for a
year — through edits, reloads and a dev-server restart alike. `curl -I` on the image URL shows
`cf-cache-status: HIT` when this is what is happening. Clear it:

```
astro dev stop && rm -rf .wrangler/state/v3/cache node_modules/.mf && astro dev --background
```

Then reload the page past the browser's own cache, which has also been told to keep it for a year.

### Before finishing a change

1. `npx astro build` — must complete with no errors.
2. `find dist/client -name '*.js' | wc -l` — must be `0`. The theme script is inline; anything else means client-side JavaScript crept in. (`dist/server` holds the Worker that runs `/api/subscribe`; that one is meant to be there.)
3. `grep -rl "<slug of a draft>" dist | wc -l` — must be `0` when a draft exists. Drafts must not reach the build.
   A draft that references pictures is the one case where this does not pass on its own; see *A draft with artwork
   still puts its artwork in the build* under Pitfalls.
4. Look at the pages you touched at 375px and 1440px, in both light and dark themes.
5. For a refactor that should not change the visible site, build the previous commit into a scratch directory (`git worktree add`), strip the HTML tags from both builds and diff the text. That is how the move of page wording into markdown was verified as visually identical.

## File structure

```
astro.config.mjs            Site URL, sitemap integration, self-hosted font registration
docs/                       decisions.md, roadmap.md, deployment.md, images.md (see above)
scripts/
  make-images.mjs           Regenerates the site's social preview image and icons from the tokens
  make-article-og.mjs       Regenerates public/og/<slug>.png from each article's thumbnail
public/
  og-default.png            Default social preview image (1200×630), used on every page but /newsletter
  og-newsletter.png         Risk Appetite preview image (1200×630, logo and name), used on /newsletter
  _redirects                /ig /tt /yt bio links, /ugc shortcuts, and 301s from the old /articles/ URLs
  ugc/                      SAMPLE VIDEOS for /ugc/ (MP4, see docs/ugc-page.md). Empty until added.
  favicon.svg               Monogram favicon (adapts to dark mode)
  apple-touch-icon.png      Home-screen icon
  robots.txt                Points crawlers at the sitemap
src/
  consts.ts                 Settings: site name, social/footer links, beehiiv URL (no page wording)
  content.config.ts         Schemas for essays and page wording
  content/essays/           ONE MARKDOWN FILE PER ESSAY. The only folder touched to publish.
  content/pages/            ALL PAGE WORDING, one markdown file per page (see Editing page wording)
    site.md                 Menu labels, 404 page, site-wide description (also RSS)
    home.md                 Homepage statement, section labels, About teaser, signup text
    essays.md               /essays heading + intro, empty state, the sign-off and signup under every essay
    about.md                About heading, the three row texts, closing signup heading + pitch
    newsletter.md           /newsletter text, plus the signup button label and note used everywhere
  lib/
    essays.ts               getPublishedEssays() (drafts filter + sort), essayUrl(), readingTime()
    pages.ts                getPageCopy(): reads a content/pages file and returns its sections
    photos.ts               Photo slots for the homepage About teaser and /about
    links.ts                EVERYTHING ON /links: name, bio, photo, buttons, social icons
    ugc.ts                  /ugc/ settings: UGC email, LinkedIn, the five sample video slots
  layouts/
    BaseLayout.astro        <html> shell: head, header, main, footer
    UgcLayout.astro         The same without header or footer, and always noindex (for /ugc/)
  components/
    BaseHead.astro          <title>, meta, canonical, Open Graph, Twitter, JSON-LD, fonts, theme script
    Header.astro            Home link, nav (Essays, About, Newsletter), light/dark switch
    Footer.astro            Text links: LinkedIn, Email, RSS
    EssayList.astro         Title / date / excerpt list: layout="grid" (homepage) or "index" (/essays)
    AuthorNote.astro        The sign-off at the foot of an essay: photo, name, bio, link to /about
    NewsletterSignup.astro  Mark + heading, pitch, button linking to beehiiv (see Newsletter below)
    RiskAppetiteMark.astro  The newsletter's logo (bell curve, filled right tail) as inline SVG
    Photo.astro             A photo slot: optimised image, or an empty 4:5 frame until one is added
    FormattedDate.astro     "12 July 2026" style dates
  pages/
    index.astro             Positioning statement, 3 latest essays, About teaser, signup
    essays/index.astro      Full archive, newest first ("All pieces in one place")
    essays/[slug].astro     Single essay: title, date, reading time, body, signup
    about.astro             Three alternating photo/text rows + the newsletter signup
    newsletter.astro        What the newsletter is, cadence, signup
    404.astro
    links.astro             The link-in-bio page. Own shell, no header/footer (see Link in bio)
    ugc.astro               The unlisted UGC portfolio page (see UGC portfolio)
    newsletter/thank-you.astro  Where /api/subscribe sends a reader once beehiiv has them
    api/subscribe.ts        THE ONLY NON-PRERENDERED ROUTE: subscribes via the beehiiv API
    rss.xml.ts              RSS feed at /rss.xml
  styles/
    tokens.css              ALL colours, font families, font sizes, widths. Edit here to restyle.
    global.css              Page frame, reading column, prose styles. Uses tokens only.
  assets/
    fonts/                  Self-hosted woff2 files + OFL licences
    about/                  Photos for the homepage and About page (+ Home-avatar.jpg, the circle)
    essays/                 Figures and thumbnails used by articles (<slug>-thumb.svg or .webp)
    ugc/                    Poster frames for the /ugc/ sample videos
```

The sitemap (`/sitemap-index.xml`) is generated by `@astrojs/sitemap` from whatever pages are built.

## Editing page wording

Every word on the site outside the essays lives in `src/content/pages/*.md`: headings, paragraphs, menu labels, button text and page descriptions. Page templates (`src/pages/*.astro`) contain no copy. Yoan edits these files directly, in any markdown editor, without touching code.

How the files work:

- **Frontmatter** (between the `---` lines) holds `description`, the summary for search results and link previews. Lines starting with `#` there are instructions for the editor and are never shown.
- **Body:** each `## Heading` names one piece of text, and everything under it until the next `##` is that text. The heading itself is never displayed. Code looks sections up by the heading's slug (`## Signup heading` becomes `'signup-heading'`) through `getPageCopy('<file>')` in `src/lib/pages.ts`:
  - `copy.block(name)` returns HTML with paragraphs, for running text (`set:html` on a `<div>`).
  - `copy.inline(name)` drops the wrapping `<p>`, for headings, links and buttons.
  - `copy.text(name)` returns plain text, for `<title>`.
- Normal markdown works inside sections: bold, italic, links, several paragraphs.
- If a section is missing or its heading is mistyped, the build stops with an error naming the file and the expected `## Heading`.
- Page titles in the browser tab come from each page's `## Heading` section. The site name is appended automatically.

When adding new visible text to a page: add a `## Section` to that page's markdown file and read it with `getPageCopy`. Never hard-code copy in `.astro` files. The exceptions are small interface strings tied to code: "min read", "Updated", the draft label, "Skip to content", the "Dark mode" switch label and the footer link names.

**`/links` is the one page outside this system**, and deliberately so. Every word on it is in
`src/lib/links.ts` instead, because each of its strings is a button label welded to a URL: a
button is one `{ label, href }` block, and splitting the two across a markdown file and a config
file would mean editing two files to change one button. The file is written to be edited without
reading code — top-level, commented, one block per button. Don't "fix" this by moving the copy
into `src/content/pages/`. The one carve-out inside the carve-out: the signup box's field label,
placeholder, button word and the note under it are read from `newsletter.md` like every other
signup, so the five of them cannot contradict each other and a dated line such as "First issue
goes out in January" is changed once. Only that box's heading and pitch are in `links.ts`.

## Adding an essay

1. Create `src/content/essays/<slug>.md`. The file name is the URL: `the-stable-path-is-also-a-bet.md` becomes `/essays/the-stable-path-is-also-a-bet/`. Use lowercase words and hyphens, and never rename a published file, because that breaks every link shared on LinkedIn.
2. Start with this frontmatter:

   ```yaml
   ---
   title: The Title in Title Case
   subtitle: One line under the title saying what the piece is about. Set in italics.
   description: One sentence. Shown as the excerpt in lists and as the LinkedIn/Instagram preview text.
   pubDate: 2026-10-04
   # updatedDate: 2026-10-18   # optional; shows "Updated …" on the essay
   # tags: [career, discipline] # optional; used in meta tags and RSS categories
   # thumbnail: ../../assets/essays/my-essay-thumb.svg   # optional; see Figures and thumbnails
   # thumbnailAlt: What the drawing shows.               # omit for purely decorative artwork
   draft: true
   ---
   ```

3. Write the body in plain markdown. `##` for section headings (never `#`; the title is the page's only h1), `>` for pull quotes, `---` for a section break (it renders as a small asterism, not a line). Footnotes (`[^1]`) work.
4. Preview with the dev server. Drafts show in dev with a "Draft (hidden in production)" label.
5. To publish, set `draft: false` (or delete the line). Production builds leave drafts out of every page, the RSS feed and the sitemap.

### Figures and thumbnails

Put every image an article uses in `src/assets/essays/` and reference it relatively,
`![Alt text](../../assets/essays/photo.jpg)`, so Astro hashes and optimises it.

- **Figures** (charts, diagrams) are SVG line art drawn in the **light** palette: near-black ink
  (`#1c1b19`), the accent (`#8b2e22`) as a fill, and a transparent background. An `<img>` cannot
  be restyled from the page, so `global.css` inverts them in dark mode
  (`invert(1) hue-rotate(180deg)`), which turns the ink near-white and the accent into a warm red
  close to the dark accent. Keep new figures to those two colours and leave the background
  transparent, or they will not survive the inversion. Photographs are never inverted; the rule is
  keyed to `.svg` only.
- **Thumbnails** are optional, one per article, drawn at **1.9:1**, and they appear in three
  places: the homepage cards, the `/essays` rows picture-left in the manner of a newspaper, and
  **at the top of the article itself**, between the meta line and the first paragraph (added
  2026-12-07 — before that the article page had no picture at all, and a reader who tapped a
  card arrived at a wall of text). Same colour rules as figures, and strip any background
  rectangle so the card shows through. Name the file after the slug: `<slug>-thumb.svg`, or
  `<slug>-thumb.webp` when the artwork is painted rather than drawn in lines (the second
  essay's is). A raster thumbnail is **1200px wide with a transparent background**, because
  `.thumb` is inverted in dark mode whatever the file type is: a baked-in light background
  would turn into a near-black rectangle sitting just off the page colour. Key the background
  out before saving. Save it as webp, not PNG: with no `widths` asked for, Astro copies the
  file through untouched, so whatever is committed is what every reader downloads (the same
  picture was 257 KB as a PNG and 52 KB at webp quality 90).
  **Give every new essay one.** It is the only illustration the piece gets, it is what the reader
  sees first, and it is what the social preview PNG is made from.
- **The article drawing is not a hero image**, and the difference is what keeps it inside the
  design constraints: it sits in the reading column rather than bleeding full-width, it is drawn
  or painted artwork rather than a photograph, and at 1.9:1 it is about a third of a phone screen tall, so
  the first paragraph is still on screen without scrolling. A full-bleed picture, a photograph or
  a taller crop would each cross that line. It is rendered with a bare `<Image>` — no `widths`
  or `sizes`, because Astro cannot rasterise an SVG and asking for three widths just writes the
  same file three times behind a srcset of identical URLs.
- **Figures are drawn outside this repository**, in matplotlib, and arrive as finished SVG files;
  both essays' figures were made that way. Two things make such a file safe to commit. Its text
  must be **outlines, not `<text>`** (matplotlib's default `svg.fonttype: path`), because an
  `<img>` is its own document and cannot reach the site's self-hosted fonts, so `<text>` would
  fall back to whatever the reader's machine happens to have. And its figure patch must be
  transparent (`savefig(transparent=True)`), or the drawing carries a background rectangle that
  the dark-mode inversion turns near-black. Check both with `grep -c "<text" file.svg` (expect 0)
  and by looking for `fill: none; opacity: 0` on the first path.
- **Social previews.** Platforms reject SVG, so every article with a thumbnail also needs a PNG at
  `public/og/<slug>.png`, which the article page points `og:image` at. Generate them with
  `node scripts/make-article-og.mjs` (it rewrites all of them, and reads the background colour
  from the tokens). Without a thumbnail an article falls back to the site's default preview.
- **Tags never appear on the page.** They are frontmatter only, feeding the article's meta tags and
  the RSS categories, and are there so the archive can be filtered by category once there are
  enough articles to need it.

Every page and feed must list essays through `getPublishedEssays()` in `src/lib/essays.ts`, never `getCollection('essays')` directly. That function is what keeps drafts out of production.

While the collection is empty, the homepage and `/essays` show the `## Empty state` line from `essays.md` instead of a list, and `/essays` hides its intro. Both come back on their own if the last article is ever removed, so don't delete that handling.

## Adding photos

Photo slots are defined in `src/lib/photos.ts`: `PHOTOS.home` (homepage About teaser), `PHOTOS.author` (the circle in the sign-off under every essay) and `PHOTOS.about` (the three About rows, top to bottom). `author` is the same photograph as `home`, cut square first, because a circle crops from the centre and the centre of the full portrait is a jacket — change the two together. Put the image in `src/assets/about/`, import it in `photos.ts`, and set it as that slot's `src` with real alt text. Slots without a `src` render as empty frames. Frames are portrait 4:5 and photos are cropped to fit. The About page has one row per `PHOTOS.about` entry, and each row's text is the `## Row N` section of `about.md`. Adding a fourth photo therefore needs a `## Row 4` section.

## Changing the palette, fonts or sizes

Everything visual comes from the custom properties in `src/styles/tokens.css`:

- **Colours:** `--color-bg`, `--color-text`, `--color-text-muted`, `--color-accent` (links and hover states only), `--color-selection`, `--color-placeholder` (empty photo frames), `--color-surface` (the header and footer bands only), `--color-mark-tail` (the filled tail of the Risk Appetite mark, nothing else). The first `:root` block is the light palette. The `:root[data-theme='dark']` block at the bottom is the dark palette. When you change a light colour, change its dark counterpart too, and keep body text at a contrast ratio of at least 7:1 and the accent at 4.5:1 or more against the background.
- **Font sizes:** `--text-*`. Phone sizes are in the first block. Larger screens override some of them in the `min-width: 48em` and `min-width: 64em` blocks.
- **Widths:** `--measure` (`33em`) caps reading text at about 65–70 characters per line. `--page-width` (`70rem`) is the frame for the header, footer and layout pages. `--gutter` is the space to the screen edge. `--space-section` is the gap between homepage sections. `--space-panel` and `--radius-panel` are the padding and corner radius of panels; `--radius-photo` rounds photos.
- **Font families:** `--font-serif`, `--font-sans`, `--font-mono`. To swap a typeface, add its woff2 files to `src/assets/fonts/`, register them in `astro.config.mjs` under `fonts` (local provider), and point the token at the new `cssVariable`. Only use fonts whose licence allows self-hosting (OFL is ideal), and keep the licence file next to the font.

Do not hard-code colours, font families or font sizes in components or `global.css`. Component `<style>` blocks reference tokens only.

Exceptions: `public/favicon.svg`, `public/apple-touch-icon.png` and `public/og-default.png` are static images with the palette baked in. After a palette change, regenerate them with `node scripts/make-images.mjs` (see [docs/images.md](docs/images.md) for the one-off install it needs). The preview image must be exactly 1200×630.

### Light and dark theme

- An inline script at the top of `BaseHead.astro` sets `data-theme="light"` or `"dark"` on `<html>` before first paint.
- The theme is the reader's saved choice from the header switch (stored in `localStorage` as `theme`), otherwise their system setting. It follows system changes live until the reader uses the switch.
- The switch is a small pill drawn in CSS, deliberately unlike the text nav links. The knob shows the current theme (a sun in light mode, a moon in dark mode) and the track shows the other icon faintly. The icons are inline SVG. The button is at least 44px tall for thumbs. It is a `role="switch"` button named "Dark mode", and the theme script keeps its `aria-checked` in sync.
- Without JavaScript, readers get the light theme and the switch is hidden.

## Newsletter

The signup is `src/components/NewsletterSignup.astro`: a heading, a short pitch and one **"Subscribe"** button. Each page passes its own heading and pitch from its wording file (`home.md`, `essays.md`, `about.md`). The newsletter is called **Risk Appetite**, which is the heading on the homepage block and the `<h1>` of `/newsletter`. The button label and the note under it come from `newsletter.md` and are shared by every placement. It is not beehiiv's embed script.

- **How it works:** the form posts to `src/pages/api/subscribe.ts`, the site's only server-rendered route. That route calls the beehiiv API with a secret key and redirects to `/newsletter/thank-you/`. It is a plain HTML form; no JavaScript is involved.
- **The key:** `BEEHIIV_API_KEY`, a secret on the Cloudflare Worker (and a local `.env` for `astro dev`). It must never be committed. beehiiv blocks browser-side calls, so this has to happen server-side. The publication ID is not secret and sits in `src/consts.ts`.
- **It always works, key or no key.** If the key is missing, beehiiv errors, the address looks wrong, or anything throws, the route redirects to the beehiiv signup page with the same UTM tags, which is how the site behaved before. Never replace that fallback with an error page.
- **Spam:** a hidden "company" field is a honeypot. If it is filled, the route redirects to the thank-you page without subscribing anyone.
- **Settings sent to beehiiv:** `reactivate_existing: true` (someone filling in the form means it), `send_welcome_email: false`, and no `double_opt_override`, so whatever the publication is set to in beehiiv governs. The link still carries `utm_source=website` and `utm_medium=<placement>` (`home`, `essay`, `about`, `newsletter`, `links`).
- Readers used to be sent to beehiiv to type their address a second time, because beehiiv ignores an `?email=` parameter (checked September 2026). The API route removed that second step (built 2026-11-22).
- It appears in exactly five places: the homepage, the end of every essay, `/about`, `/newsletter`, and `/links`. The first four use `NewsletterSignup.astro`; reuse the component and never paste beehiiv's embed code or load its scripts. `/links` posts to the same `/api/subscribe` with its own markup, because it cannot load `global.css` — see *Link in bio* below.
- A panel on the homepage, under every article and on `/about`; plain on `/newsletter` (`boxed={false}`), where it is just the button and note under the page text. Its layout follows its own width through **container queries** (revised 2026-11-17): in narrow boxes (phones) mark and heading, pitch, then a full-width button with the note under it; from 30rem (the article column) the text is full width and the button and note sit on one row under it; from 44rem (homepage, `/about` on laptops) the text is on the left and the button and note on the right, so the box is neither half-empty nor tall. Its vertical padding is three quarters of other panels'. The mark only appears when a heading is passed; `/newsletter` shows it in its `<h1>` instead.
- **The mark** is `RiskAppetiteMark.astro`, traced from Yoan's 800×800 logo PNG: the curve and baseline use the text colour, the tail `--color-mark-tail`. Use the component; don't add the PNG.
- **Keep every other page static.** `astro.config.mjs` sets `output: 'static'` with the Cloudflare adapter, and only `api/subscribe.ts` opts out with `export const prerender = false`. Don't let pages drift into server rendering: it costs speed for no gain.

## Link in bio (`/links`)

The page the Instagram, TikTok and YouTube bios point at. Its one job is the newsletter.
Full notes in [docs/links-page.md](docs/links-page.md); the short version:

- **All of it is `src/lib/links.ts`** — name, bio and its emoji, photo, buttons and their
  emoji, icons, business address, and the signup box's heading and pitch. A bio line is
  `{ emoji?, text, emojiAfter? }`; the emoji are decorative and hidden from screen readers,
  like the buttons', so each line has to read properly without them.
- **The avatar is a crop, not the original.** `src/assets/links/profile.jpg` is a 560px square
  cut from the London photo on `/about`. `<Image>` crops from the centre, and the full shot is
  wide, so uncropped it left the face about 20px across in the 112px circle. Changing a link or a label never
  means opening `links.astro`. Hide anything with `enabled: false` rather than deleting it.
- **The newsletter is a form on the page, not a button to beehiiv** (changed 2026-11-28). It
  posts to the same `/api/subscribe` as the rest of the site with `placement="links"`, so a
  reader types an address and never leaves. Its shared wording comes from `newsletter.md`; only
  the heading and pitch are local. It cannot reuse `NewsletterSignup.astro`, which depends on
  `global.css` and on container-query sizing this page does not load.
  **It is only a real improvement once `BEEHIIV_API_KEY` exists on the Worker.** Until then
  `/api/subscribe` falls back to the beehiiv page, where beehiiv ignores a prefilled address, so
  the reader types it a second time — worse than the plain button it replaced. See the roadmap.
- **`newsletter.position`** in `links.ts` moves the box above or below the buttons. Below the
  buttons its Subscribe lands around 790px down: on screen on a current phone, below the fold on
  a 375x667 one. Above the bio-adjacent buttons it is always on screen.
- **The Email button shows nothing until it is tapped.** `mailto:` often does nothing at all in
  the Instagram and TikTok browsers, so the tap also reveals the address with a Copy button. Note
  that `[hidden]` alone cannot hide `.email`: the rule sets `display: flex`, which beats the
  browser's `[hidden] { display: none }`, so there is an explicit `.email[hidden]` rule.
- **It deliberately does not use `BaseLayout`.** No header or nav, because they compete with the
  only button that matters; its own `<head>` because it needs JSON-LD `Person` with `sameAs`; and
  **one font, not two**, because `BaseHead` preloads both and that alone is the whole page-weight
  budget. It still reads `tokens.css`, so the palette and dark mode cannot drift.
- Because it skips `global.css` it has to set its own `box-sizing: border-box`. Forgetting that
  made every button half as tall again as intended.
- The short bio URLs `/ig`, `/tt` and `/yt` are 302s in `public/_redirects`, inert in dev.
- **Cloudflare Web Analytics cannot measure what this page was specced to measure**: it supports
  no custom events and logs no query strings, so neither per-button clicks nor the `utm_source`
  split show up. See the *Analytics* section of [docs/links-page.md](docs/links-page.md).

## UGC portfolio (`/ugc/`)

An **unlisted** page for brands and UGC marketplaces, sent as a link and never found from the
site. Full notes in [docs/ugc-page.md](docs/ugc-page.md); the short version:

- **Three things keep it unlisted**, and breaking one undoes the others: the `noindex` forced
  by `UgcLayout.astro` (not passed per page, so it cannot be forgotten), the sitemap filter in
  `astro.config.mjs`, and no link from the nav, footer, `consts.ts`, `/links`, RSS or any page.
  Never add a `robots.txt` Disallow — see the pitfall below.
- **Wording is in `src/content/pages/ugc.md`**, the normal rule, not the `/links` carve-out.
  `src/lib/ugc.ts` holds only settings: the dedicated UGC email, LinkedIn, the credential
  cards and the video slots. A slot with no video file shows a "coming soon" frame, and
  `enabled: false` parks a card or a sample without deleting its wording.
- **Three sample videos are live** (2026-12-16): Revolut and Garmin side by side, and the
  Option Samurai walkthrough across the foot of the grid. The everyday-carry pair,
  Victorinox and ROSSM, is parked with `enabled: false` to point the page at finance, tech
  and apps. Their wording stays in `ugc.md`, but their videos and posters were deleted:
  everything in `public/` is deployed whether a page links to it or not, so two invisible
  cards were sending 13.8 MB out with every build. Bringing one back means re-encoding from
  the raw footage, not flipping the flag — [docs/ugc-page.md](docs/ugc-page.md) has the
  frames they used.
- **The grid is two fixed columns**, one per row on phones, not auto-fit (with four samples
  auto-fit put three on one row and one alone on the next). Keep the number of *vertical*
  clips even. A `landscape: true` sample is the exception: its card spans both columns with
  a 16:9 frame, capped at the width of the two vertical frames above it so the three line
  up. Two landscape clips would stack full-width and want a row of their own instead.
- **`scripts/ugc-video.swift` prepares the files**, because ffmpeg is not installed on this
  Mac and AVFoundation ships with macOS. `encode` scales a 40-70 MB export down to 720x1280,
  or 1280x720 when the source is landscape, with the moov atom first, at a bitrate worked out
  from the duration so the file lands near 7 MB whatever its length; `poster` pulls any frame
  by timestamp, at a width you can pass for a landscape card. Built-in `avconvert` is not
  enough: no bitrate control, and 23 MB for a 37-second clip.
- **A poster has to name the product**, so it is worth more than frame 0. Each clip carries a
  burnt-in title for a few seconds, but the spoken subtitles sit over the same frames, so two
  more subcommands exist for the cases where the finished clip has no clean moment: `caption`
  draws the title onto a still cut from the raw footage in `~/Movies/UGC/` (Proxima Nova
  Extrabold, white on a heavy black outline, matched to the clips' own captions), and `heal`
  covers a subtitle with the same patch of background from another moment of the same
  locked-off take. Recipes and the current four frames are in [docs/ugc-page.md](docs/ugc-page.md).
- **The credential cards are six, two to a row**: the roles, the graduate degrees, then the
  BSc and the CFA. **Keep the number even** — an odd one leaves a half-width box alone on the
  last row — so add and remove them in pairs or park one with `enabled: false`. Titles have to
  survive a ~130px-wide box on a phone, so the detail goes on the meta line under them, and
  they deliberately do not use `text-wrap: balance`: in a box that narrow it orphans a word.
- **It is spaced tighter than the rest of the site on purpose**: 3rem between sections rather
  than `--space-section`, and the credential cards override `.panel`'s padding (only the
  padding — the radius and surface stay). The page is skimmed by someone deciding whether to
  reply, and the site's normal rhythm pushed the videos a screen further down.
- **`UgcLayout.astro` is `BaseLayout` without the header and footer.** A nav would invite a
  brand into the essay site; the page closes with its own contact block instead. It loads
  `tokens.css` and `global.css` as usual, so `.panel`, `.wrap` and `.meta` behave normally and
  dark mode follows the reader's system setting.
- **Native `<video controls preload="none">`, never an embed.** Same-origin files, no script,
  so the page still ships zero JavaScript — a TikTok or YouTube embed would break that rule and
  behaves badly in in-app browsers. No `autoplay`, no `loop`, no `muted`: nothing downloads or
  makes a sound until the reader taps.
- **It uses the site palette**, not the white-and-blue of the original Canva brief, so it reads
  as part of yoankrastev.com and adds no tokens.

## Design constraints

Reading-first. Whitespace does the structural work.

- One serif for body text (Source Serif 4), 18px on phones and 19px from tablets up, line height 1.65, text capped at about 65–70 characters per line.
- Sans-serif (Inter) only for nav, metadata (dates, reading time, labels), footer and the button.
- Near-black on off-white by default, plus a dark theme driven by the same tokens.
- A single accent colour, used sparingly: links and hover states only. Not for headings, backgrounds, buttons at rest or decoration. (The salmon tail of the Risk Appetite mark is part of the logo, with its own token, not a use of the accent.)
- No shadows, no gradients, no section dividers or rules, no feature grids. Separate things with space. No hero images either, in the usual sense of a full-bleed photograph behind or above a title — but since 2026-12-07 an article does open with its own thumbnail, inside the reading column, at 1.9:1. See *Figures and thumbnails* for where that line sits.
- Two exceptions, both in `--color-surface`: the header and footer sit on full-width bands (no border, not sticky), and a few self-contained blocks are **panels** (the global `.panel` class: soft rounded corners `--radius-panel`, padding `--space-panel`, no border, no shadow). Panels are: article cards on the homepage (compact, three in a row on laptops) and on `/essays` (one long card per row, with date, reading time and tags in a left column on wider screens); in both the whole card is the link. Also the newsletter signup on the homepage, under every article and on `/about`. Not boxed (revised 2026-11-17, too many boxes): the homepage About teaser, the `/about` rows, "Read next", everything on `/newsletter` including its button (`boxed={false}`), and the running text of an article. Photos have `--radius-photo` corners.
- Header: "Home" on the left; Essays, About, Newsletter and the light/dark switch on the right. Keep the switch visually distinct from the text links. The current page's nav link is underlined in the text colour (never the accent). Every header link is at least 44px tall.
- Bylines: the homepage statement has a byline (`## Byline` in `home.md`), and every article's meta line starts with one (`## Byline` in `essays.md`).
- An essay opens with its title, the meta line, then the **subtitle** — the standfirst, a frontmatter
  field set in italics — and then its thumbnail. The drawing sits under the subtitle rather than above
  it (changed 2026-12-08), so the title block is read in one piece before the picture interrupts.
- Essays close with a **sign-off** (`AuthorNote.astro`): Yoan in a circle, his name under it, a short
  first-person bio and a link to `/about`. Its job is to end the piece — without it the last paragraph
  ran straight into "Read next" — and to say who has been talking, just before the newsletter asks for
  an address. The picture stands beside the text from 30em and sits on one line with the name below
  that. No rule above it; space and the change of voice separate it, as everywhere else here. Every
  word is `## End note` and `## End note link` in `essays.md`, the same on every essay. Keep the bio to
  a sentence or two, and remember that it dates: it currently mentions the six months Yoan gave
  himself.
- Articles end with a "Read next" link (the next older article, or the next newer one for the oldest), then the signup. With a single article it is left out. Footer: LinkedIn, Email, RSS as text links (set in `src/consts.ts`). No icon sets.

### Layout and widths

- **Page frame (`.wrap`, `--page-width`):** the header, the footer, and the layout pages (homepage, `/essays`, `/about`) use the full frame, so laptops don't show a lonely narrow column.
- **Reading column (`.reading`, `--measure`):** essays, `/newsletter` and the 404 page are a centred column. Leave it narrow on laptops; long lines are harder to read.
- **Homepage:** 2–3 line positioning statement, then the 3 latest essays as cards in an auto-fit grid (1 column on phones, 2 on tablets, 3 in one row on laptops), then an About teaser (one photo and a link to `/about`), then the signup.
- **`/essays`:** one long card per row. On wider screens the date, reading time and tags sit in their own column on the left of the card.
- **`/about`:** three rows alternating photo and text (photo left, right, left), then the newsletter signup, all without boxes. On phones each row stacks photo-then-text.

## Technical constraints

- Mobile-first. Most traffic is phones arriving from social apps.
- Minimal JavaScript: the only script **in the repo** is the small inline theme script in `BaseHead.astro`. `dist/client` ships zero JS files. (`dist/server` is the Worker; it runs on Cloudflare, not in the reader's browser.) Don't add client-side frameworks, analytics, tracking pixels or embeds. The only third party reached by a click is beehiiv, through a plain link. **One exception, and it is not in the repo:** Cloudflare Web Analytics is switched on for the zone, so the edge injects its `beacon.min.js` into every HTML response. See *Third-party scripts* in [docs/decisions.md](docs/decisions.md).
- Self-hosted fonts only: no Google Fonts or any font CDN.
- Every page gets a title, meta description, canonical URL and Open Graph/Twitter tags through `BaseHead.astro`. Essays are `og:type=article`, with published/modified times and JSON-LD `BlogPosting`. Pass a real `description` to every new page.
- The production URL is set in two places: `site` in `astro.config.mjs` and the `Sitemap:` line in `public/robots.txt`.
- Markdown only for essays (MDX was removed on purpose). Publishing must never require editing anything but a markdown file.

## Before launch (open placeholders)

The full list, with what is in progress, is in [docs/roadmap.md](docs/roadmap.md). In short:

- `astro.config.mjs` / `public/robots.txt`: confirm the production domain.
- `src/content/pages/home.md`: the short "About text" bio is placeholder copy.
- `src/content/pages/about.md`: replace the placeholder copy in Row 1–3 and Closing.
- `src/lib/photos.ts`: add the homepage photo and the three About photos.
- `src/content/pages/newsletter.md`: the note under the button says the first issue goes out in January 2027. Revisit once it has.
- `src/content/essays/`: delete the placeholder essays and the sample draft.
- beehiiv dashboard: add a postal address to the email footer before the first issue (name, logo and thumbnail are already set).

## Pitfalls in this codebase

Things that have already cost time here:

- **A line break before an inline link eats the space.** Astro's compiler drops the whitespace, so `the\n<a ...>articles</a>` renders as "thearticles". Keep the opening tag on the same line as the word before it, or break inside the tag (`<a\n href=...>`). This shipped once before it was caught.
- **A page's scoped styles don't reach a child component's root element.** `.newsletter { margin-top: … }` in a page has no effect on `<NewsletterSignup>`'s own `<section class="newsletter">`. Pass a class to the component, which forwards it with `class:list` plus `{...rest}`, or style it inside the component.
- **`set:html` content is not scoped either.** Markdown rendered into a page arrives without the component's scoping attribute, so scoped rules must use `:global(...)`, for example `.lede :global(p + p)`. Global classes from `global.css` (`.prose`, `.meta`) apply normally, which is why rendered copy usually sits in a `.prose` wrapper.
- **Media queries and source order.** Scoped styles are emitted in file order and a plain class selector has the same weight as one inside a media query. A `@media (min-width: 40em)` override must come *after* the base rule in the file, or it loses.
- **`text-wrap: normal` is not a value of `text-wrap`, and is dropped in silence.** `normal` belongs
  to `white-space`. The greedy wrap is `text-wrap: wrap`. This matters because `global.css` sets
  `text-wrap: balance` on every `h1, h2, h3`, so an override that uses the wrong keyword leaves the
  balanced wrap in place and reads as though the rule never applied. The essay title overrides it to
  `wrap` in `[slug].astro` (added 2026-12-10): balance split "Why Growth Can Feel Like Death" three
  words and three, which ends the first line past halfway with room to spare and looks wrong ranged
  left. `pretty` is the other defensible answer, but a browser that does not know that keyword falls
  back to `balance` — the wrap being corrected.
- **The signup box uses a container query, not a media query.** It lays itself out from its own container's width (stacked, button row, or side by side), so it works in both the wide homepage frame and the narrow article column. Don't convert it to `@media`.
- **A change to `content.config.ts` outlives a dev-server restart.** The parsed entries are cached
  in `.astro/data-store.json` and `node_modules/.astro/`, and adding a field to the schema does not
  invalidate them: `astro dev` goes on serving entries in the old shape, so the new field is
  `undefined` on the page and nothing is logged. `astro build` is unaffected, which is the tell —
  if the built HTML has the field and the dev server does not, this is why. Clear both and restart:
  `astro dev stop && rm -rf .astro node_modules/.astro && astro dev --background`.
- **Section names in page wording files are slugs of the headings.** `## Signup heading` is read as `'signup-heading'`. Renaming a heading in a markdown file breaks the page that reads it, and the build says so.
- **Internal links end with a slash** (`/essays/`, `/about/`), matching the canonical URLs and the sitemap.
- **`public/_redirects` is the only thing keeping the old `/articles/...` links alive.** It is a Cloudflare
  Workers file, inert under `astro dev`, so a URL change can only be verified on the deployed site.
- **A draft with artwork still puts its artwork in the build.** Astro emits an asset as soon as
  a content entry references it, and it does not care that no page renders that entry, so a
  draft's `thumbnail:` and any `![](…)` in its body land in `dist/client/_astro/` under their own
  names. The text never does, nor does the essay reach a page, the sitemap or the feed — but
  `<slug>-thumb.svg` in the asset list gives the title away, so build check 3 fails and it is
  right to. A draft with no pictures is clean. So: while a piece is a draft **with** its drawings
  wired up, keep it local — commit it, do not push — and push once `draft: false` makes the
  artwork something you meant to publish.
- **The OG preview PNG has to wait for publication too.** `node scripts/make-article-og.mjs`
  writes `public/og/<slug>.png` for every essay that has a thumbnail, draft or not, and
  everything in `public/` is copied into the build verbatim. Run it after flipping `draft: false`,
  never before.
- **Fonts, images and the UGC sample videos are the only binary assets.** Don't add an image to `public/` that could live in `src/assets/` and be optimised by Astro. The one exception is `public/ugc/*.mp4`: Astro does not process video, and these must keep a stable URL, so they are served raw. Keep each under 8 MB (Cloudflare's hard limit for a Worker static asset is 25 MiB), always version the filename, and never commit raw footage — every version committed stays in git history. If the repo gets heavy, move them to R2; [docs/ugc-page.md](docs/ugc-page.md) has the path.
- **`/ugc/` must stay out of the nav, the footer, the sitemap, `/links` and the RSS feed.** It
  is unlisted on purpose. Three things keep it that way — the forced `noindex` in
  `UgcLayout.astro`, the sitemap filter in `astro.config.mjs`, and no link from anywhere —
  and breaking one undoes the others. **Never add `Disallow: /ugc/` to `robots.txt`:** that
  publishes the path to anyone who reads the file *and* stops crawlers fetching the page, so
  they never see the `noindex` and can list the URL anyway.
- **`<Image>` cannot upscale past the source, so asking for more than it has silently clamps.**
  `width={360}` with `densities={[1, 2, 3]}` on a 560px file produced a 360, a 560 and another
  560 — two identical files in the build, and a bigger download than the element needed. Size
  the request to what the element actually displays: `/links` asks for 112 at 1x/2x/3x, which
  is 112, 224 and 336.
- **A `<video>`'s `width`/`height` attributes are presentational hints, so `aspect-ratio` loses
  to them.** `height="1280"` arrives as CSS `height: 1280px`, and `aspect-ratio: 9 / 16` cannot
  override a specified height: the `/ugc/` sample frames rendered 256x1280 instead of 256x455
  until `height: auto` was added. Keep the attributes (they tell the browser the intrinsic size
  before the file loads) and keep the `height: auto` next to them.
- **The zero-JS build check cannot see edge-injected JavaScript.** `find dist/client -name '*.js'`
  stays at `0` while every reader loads Cloudflare's analytics beacon, because Cloudflare adds it
  to the response on the way out. `curl` does not show it either: injection is gated on the
  User-Agent. To see what a reader actually gets, request the page with a browser User-Agent, or
  open it in a browser and list `document.scripts`.

## Astro documentation

Full documentation: https://docs.astro.build

Consult these guides before working on related tasks:

- [Adding pages, dynamic routes, or middleware](https://docs.astro.build/en/guides/routing/)
- [Working with Astro components](https://docs.astro.build/en/basics/astro-components/)
- [Using React, Vue, Svelte, or other framework components](https://docs.astro.build/en/guides/framework-components/)
- [Adding or managing content](https://docs.astro.build/en/guides/content-collections/)
- [Adding styles or using Tailwind](https://docs.astro.build/en/guides/styling/)
- [Supporting multiple languages](https://docs.astro.build/en/guides/internationalization/)

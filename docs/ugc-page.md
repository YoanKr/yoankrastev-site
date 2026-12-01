# The UGC portfolio page (`/ugc/`)

One page at <https://yoankrastev.com/ugc/> for brands and UGC marketplaces (Fiverr, Trybe,
direct pitches). Someone opens it on a phone from a message and decides in seconds whether
Yoan looks credible.

Built 2026-11-30 from the spec in *Build spec: unlisted UGC portfolio page at `/ugc/`*.

## It is unlisted, and that takes three things

Nothing on the public site links to it. Keeping it that way means all three of these, and
breaking any one of them undoes the other two:

1. **`noindex`** — forced by `src/layouts/UgcLayout.astro`, not passed per page, so it
   cannot be lost by forgetting a prop.
2. **Out of the sitemap** — `astro.config.mjs` filters it: `sitemap({ filter: (page) => !page.includes('/ugc') })`.
3. **No link from anywhere** — not the nav, the footer, `src/consts.ts`, `/links`, the
   RSS feed or the homepage.

**Do not add `Disallow: /ugc/` to `robots.txt`.** It would publish the path to anyone who
reads that file, and it stops crawlers from fetching the page at all, which means they never
see the `noindex` and can still list the URL. `noindex` plus no sitemap entry is the correct
pair.

The short URLs `/ugc_portfolio` and `/ugc-portfolio` are 302s to `/ugc/` in
[`public/_redirects`](../public/_redirects), for anything sent out before the page existed.
That file is inert under `astro dev`, so those two can only be tested on the deployed site.

## Where things live

| What | Where |
|---|---|
| Every word on the page | [`src/content/pages/ugc.md`](../src/content/pages/ugc.md) |
| Email, LinkedIn, the credential cards, the five video slots | [`src/lib/ugc.ts`](../src/lib/ugc.ts) |
| The page | `src/pages/ugc.astro` |
| The shell (no header, no footer) | `src/layouts/UgcLayout.astro` |
| Video files | `public/ugc/` |
| Poster frames | `src/assets/ugc/` |

Unlike `/links`, this page follows the site's normal rule: **wording in markdown**, settings
in the `.ts` file. Changing a line of copy means editing `ugc.md` and nothing else.

## The credential cards

Six boxes, two to a row at every width and three rows deep: the two roles, the two graduate
degrees, then the BSc and the CFA. Which cards, and in what order, is the `BACKGROUND` list
in `src/lib/ugc.ts`; their wording is in `ugc.md`, two sections per card (`## MBA title`,
`## MBA meta`).

**Keep the number even.** An odd one leaves a half-width box sitting alone on the last row,
which reads as a mistake rather than a choice — so add and remove cards in pairs, or park one
with `enabled: false`, which keeps its wording in `ugc.md` without showing it.

Keep a card's title short: in a half-width box on a 375px screen there is about 130px to
work with. The detail belongs on the meta line under it, which is why the degrees read
"MBA" / "2026 · Université de Bordeaux" rather than carrying the institution in the title.
That also matches the job cards, where the title is the role and the meta is year and
employer.

The titles deliberately do not use `text-wrap: balance`. At this width it evens the lines by
pulling a word down, which turned "CFA Level 1 Passed" into "CFA Level / 1 Passed". It made
no difference to any of the other five, so it is not worth the one it breaks.

## Adding or swapping a sample video

1. **Export and re-encode.** An Instagram Edits export is usually 1080p and far too heavy.
   Re-encode to 720×1280:

   ```bash
   ffmpeg -i input.mp4 \
     -vf "scale=720:1280:force_original_aspect_ratio=decrease,pad=720:1280:(ow-iw)/2:(oh-ih)/2,fps=30" \
     -c:v libx264 -profile:v main -crf 26 -preset slow -pix_fmt yuv420p \
     -c:a aac -b:a 128k -movflags +faststart \
     public/ugc/revolut-v1.mp4
   ```

   Raise `-crf` to 28 if the file comes out over 8 MB; lower it if the result looks soft.
   `+faststart` is what lets playback begin before the whole file has downloaded.

2. **Make a poster frame** — the still shown before anyone taps play:

   ```bash
   ffmpeg -ss 1 -i public/ugc/revolut-v1.mp4 -frames:v 1 -q:v 3 src/assets/ugc/revolut-poster.jpg
   ```

3. **Point the slot at both**, in `src/lib/ugc.ts`:

   ```ts
   import revolutPoster from '../assets/ugc/revolut-poster.jpg';
   // ...
   { slug: 'revolut', video: '/ugc/revolut-v1.mp4', poster: revolutPoster },
   ```

A slot with no `video` shows a clean "Video coming soon" frame, so a half-finished page
still looks deliberate. `enabled: false` removes a slot entirely without deleting it.

### Rules for the files

- **MP4, H.264 video, AAC audio, 9:16 portrait, 720×1280, 30 fps, `+faststart`.**
- **Target 8 MB per file.** The hard ceiling is Cloudflare's per-file limit for Worker
  static assets, 25 MiB; check their docs if a file is close. Five videos should total
  roughly 30–40 MB.
- **Always version the name** (`revolut-v1.mp4`, then `revolut-v2.mp4` after a re-edit).
  Files in `public/` are served under exactly the name you give them, with no content hash,
  so browsers and Cloudflare cache them by URL — reusing a name can keep serving the old cut
  for days. Delete the superseded file when you add the new one.
- **Never commit raw or source footage.** Every version you commit stays in git history
  forever, which is the whole cost of this approach.

## Changing the wording

Open `src/content/pages/ugc.md` and edit the text under the relevant `## Heading`. The
headings themselves are never shown — they are how the page finds each piece of text — so
renaming one breaks the page, and the build will tell you which file and which heading.

Renaming a sample slot means changing it in both places: `slug: 'tech'` in `ugc.ts` and the
`## Tech title` / `## Tech description` headings in `ugc.md`.

Employers are described, never named, by Yoan's decision. The two descriptions plus the
LinkedIn link are what identify them, so they should match what his LinkedIn says.

## Why it is built this way

- **No header, no footer.** A nav would invite a brand into the essay site, and the page is
  supposed to be a portfolio, not a door. It closes with its own contact block instead.
- **Native `<video>`, not a TikTok or YouTube embed.** An embed means a third-party script
  and trackers, which this site does not allow, and in-app browsers handle them badly. These
  are same-origin files with no script at all, so the page still ships zero JavaScript.
- **`preload="none"` on every video.** Five clips must not start downloading on someone's
  mobile data before they have tapped anything. Nothing is fetched until play.
- **No `autoplay`, no `loop`, no `muted`.** The reader decides. A video that starts talking
  by itself in a quiet room closes the tab.
- **`height: auto` on the video frame.** Load-bearing and easy to lose: a `<video>`'s
  `width`/`height` attributes are presentational hints, so `height="1280"` arrives as CSS
  `height: 1280px`, and `aspect-ratio` cannot override a specified height. Without that one
  line the frame renders 256×1280 instead of 256×455.
- **Tighter spacing than the rest of the site, and smaller boxes.** Sections are 3rem apart
  rather than `--space-section` (4.5rem), and the credential cards override `.panel`'s
  padding down to about 1rem. This page is skimmed in seconds by someone deciding whether to
  reply, not read; at the site's normal rhythm the four credentials and the gaps around them
  pushed the videos most of a screen further down. Padding is the only panel property
  overridden — the radius and the surface colour stay, so the boxes still look like the site's.
- **The site's own palette**, not the white-and-blue of the Canva draft. It keeps the page
  looking like part of yoankrastev.com and adds no new tokens. The blue option is written up
  in §13 of the build spec if it is ever wanted.

## Still open

| Item | Notes |
|---|---|
| The five videos | None added yet; all five slots show the "coming soon" frame. Expected within a day or two of 2026-11-30. |
| Page length | About 5,400px on a phone, and roughly 3,100px of that is the five sample cards at one per row. If it needs to be materially shorter, two-up video thumbnails is the lever: around 1,900px saved, at the cost of each clip being half the size. |
| The "Tech / app sample" slot | A placeholder. The NordVPN video was not made, so this is whichever product replaces it. |
| Preview image | `/ugc/` uses the site's default `og-default.png`. A dedicated 1200×630 is a nice follow-up. |
| Captions | `.vtt` files per video, if Yoan writes them. |
| Moving to R2 | If the repo gets heavy, move the files to a Cloudflare R2 bucket on `media.yoankrastev.com` and change only the `video` values in `ugc.ts` to full URLs. Not worth doing before it hurts. |

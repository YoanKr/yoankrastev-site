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
| Email, LinkedIn, the credential cards, the video slots | [`src/lib/ugc.ts`](../src/lib/ugc.ts) |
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

1. **Re-encode it.** A finished export is 1440×2560 (or 3840×2160 for a horizontal one) and
   40–70 MB, which is both over Cloudflare's 25 MiB per-file limit and far more than the page
   needs:

   ```bash
   swift -suppress-warnings scripts/ugc-video.swift encode "~/Movies/UGC/.../UGC - Revolut.mp4" public/ugc/revolut-v1.mp4
   ```

   That scales to **720×1280 for a portrait source and 1280×720 for a landscape one** — it
   reads the shape off the source, so neither comes out letterboxed — re-encodes H.264 + AAC,
   and puts the moov atom first so playback starts before the download finishes. Pass
   `1280x720` as a fourth argument to force a frame.

   **The bitrate comes from the duration, not a fixed number**, because the budget is a file
   size: it aims at `CONFIG.targetMB` (7 MB) and is capped at `CONFIG.maxVideoBitrate`
   (1.6 Mbps, where the first four samples were encoded). A 35s clip therefore lands at the
   cap and a 48s one around 1.1 Mbps — the flat 1.6 Mbps this replaced made that same
   48-second Option Samurai cut a 10 MB file. The script prints the size and warns if it
   came out over 8 MB anyway; both knobs are in `CONFIG` at the top.

   **It needs nothing installed.** ffmpeg is not on this Mac, and AVFoundation, which the
   script uses, ships with macOS. `-suppress-warnings` only hides deprecation notices from
   the Swift compiler. If you ever do install ffmpeg, the equivalent is:

   ```bash
   ffmpeg -i input.mp4 -vf "scale=720:1280:force_original_aspect_ratio=decrease,pad=720:1280:(ow-iw)/2:(oh-ih)/2,fps=30" -c:v libx264 -profile:v main -crf 26 -preset slow -pix_fmt yuv420p -c:a aac -b:a 128k -movflags +faststart public/ugc/revolut-v1.mp4
   ```

   `avconvert`, which *is* built in, is not enough on its own: it has no bitrate control and
   `Preset1280x720` produced 23 MB for a 37-second clip.

2. **Make a poster frame** — the still shown before anyone taps play. Pick the moment:

   ```bash
   swift -suppress-warnings scripts/ugc-video.swift poster public/ugc/revolut-v1.mp4 2.4 src/assets/ugc/revolut-poster.jpg
   ```

   The number is the timestamp in seconds, and **any frame will do** — it is a separate
   image file, not something the browser derives from the video, so it can even be an image
   that is not in the clip at all. Without a poster the browser shows a blank frame until
   someone taps, which is why every sample has one.

   **Pick a frame that names the product.** All four clips carry a burnt-in product title for
   the first few seconds, and a card whose still shows only a hand on a worktop tells a brand
   nothing. Where the title and the spoken subtitles overlap, two tools get a clean one.

   **A frame from the raw footage, captioned.** The subtitles are burnt in, so the finished
   clip may have no moment that carries the title alone. Cut the still from the source file
   in `~/Movies/UGC/` instead — that footage has no text on it at all — and add the title:

   ```bash
   swift -suppress-warnings scripts/ugc-video.swift poster "$HOME/Movies/UGC/Mock 2. ROSSM/End.MP4" 4.31 /tmp/rossm-base.jpg
   swift -suppress-warnings scripts/ugc-video.swift caption /tmp/rossm-base.jpg "ROSSM\nCardholder" 0.30 src/assets/ugc/rossm-poster.jpg
   ```

   `caption` draws the text in Proxima Nova Extrabold, white with a heavy black outline,
   matched to the captions the clips themselves carry. `0.30` is where the middle of the
   text block sits, as a fraction of the height; `\n` breaks the line. Put it over an empty
   part of the picture, never over the product, and compare it against a card whose caption
   is the real burnt-in one before committing it. The weight, outline and size are in
   `CONFIG`; two drawing passes make the outline, because one negative `.strokeWidth`
   centres the stroke on the glyph and leaves the letters looking hollow.

   **A frame from the clip with a subtitle painted out.** When the best composition is in the
   finished clip and only the subtitle is in the way, take the same patch of background from a
   moment in the same shot when no subtitle was up, and lay it over:

   ```bash
   swift -suppress-warnings scripts/ugc-video.swift poster public/ugc/victorinox-v1.mp4 2.61 /tmp/vic-base.jpg
   swift -suppress-warnings scripts/ugc-video.swift poster public/ugc/victorinox-v1.mp4 0.44 /tmp/vic-donor.jpg
   swift -suppress-warnings scripts/ugc-video.swift heal /tmp/vic-base.jpg /tmp/vic-donor.jpg 0.04 0.625 0.95 0.86 src/assets/ugc/victorinox-poster.jpg
   ```

   Those two commands are kept as the worked example, not as something that still runs:
   `victorinox-v1.mp4` was deleted when that sample was parked, so re-encode the clip from
   the raw footage first if you ever want this frame back.

   The four numbers are the rectangle to replace, as fractions from the top left, and the
   edges are feathered so the seam does not show. **Both frames have to come from the same
   locked-off take**, or the background will not line up — the Victorinox shot is on a tripod
   from 0.0s to about 5.0s, which is why 0.44s can stand in for 2.61s. Zoom into the patch
   afterwards and check the veining runs through it.

   **A landscape poster takes two extra numbers**, because the card is shown about twice as
   wide as a vertical one. Ask for a wider frame (the last argument), and set a smaller
   caption, which is a fraction of the width — the default 0.105 suits a 9:16 still shown
   320px wide, and on a 16:9 one it draws letters twice the size of every other card's:

   ```bash
   swift -suppress-warnings scripts/ugc-video.swift poster "$HOME/Movies/Edits/Exports/UGC_OptionSamurai_YoanKrastev.mp4" 0 /tmp/os-base.jpg 1440
   swift -suppress-warnings scripts/ugc-video.swift caption /tmp/os-base.jpg "Option Samurai" 0.80 src/assets/ugc/option-samurai-poster.jpg 0.055
   ```

3. **Point the slot at both**, in `src/lib/ugc.ts`:

   ```ts
   import revolutPoster from '../assets/ugc/revolut-poster.jpg';
   // ...
   { slug: 'revolut', video: '/ugc/revolut-v1.mp4', poster: revolutPoster },
   ```

   A horizontal clip adds `landscape: true`, which is what moves its card across the foot of
   the grid and swaps the frame to 16:9.

A slot with no `video` shows a clean "Video coming soon" frame, so a half-finished page
still looks deliberate. `enabled: false` removes a slot entirely without deleting it.

### Rules for the files

- **MP4, H.264 video, AAC audio, `+faststart`, 30 fps**, at 720×1280 for a vertical clip
  and 1280×720 for a horizontal one.
- **Target 8 MB per file**, whatever its length — the script works the bitrate out from the
  duration to hold that. The hard ceiling is Cloudflare's per-file limit for Worker static
  assets, 25 MiB; check their docs if a file is close. The three live samples total 20.4 MB.
- **Delete a sample's file when you park its card.** Everything in `public/` is copied into
  the build and deployed whether a page links to it or not, so a parked card with its video
  left behind is pure weight on every deploy; the Victorinox and ROSSM clips were 13.8 MB of
  it. Git history keeps them, and the recipes below rebuild them from the raw footage.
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

## The shape of the samples grid

The samples sit **two to a row** from tablet width up and one per row on phones. That is
fixed at two columns rather than auto-fitting, because with four samples auto-fit put three
on the first row and left one alone on the second. An even number of vertical clips is what
the grid wants; an odd one leaves a half-width card alone on the last row, the same trap as
the credential cards.

**A `landscape: true` clip is the exception**: its card takes `grid-column: 1 / -1` and runs
across the foot of the grid, with a 16:9 frame instead of a 9:16 one. Since 2026-12-16 that
is the shape — Revolut and Garmin side by side, the Option Samurai walkthrough under them —
after the Victorinox and ROSSM everyday-carry samples were parked to point the page at
finance, tech and apps, and their files deleted.

From 48em the wide frame is capped at `54 - 26.5 + 20 = 47.5rem`, which is the page width
less one grid column plus one video. That lands its edges under the outer edges of the two
vertical frames, so the three read as one block: measured at 1440px the vertical frames run
333→1093 and the wide one 333→1093. Below about 51rem of page width the panel's own padding
is the tighter constraint on all three frames alike, so they still line up; in the narrow
band between the two the wide one can sit up to ~6px proud on each side, which is not worth
special-casing. On phones it simply fills the card.

**Two landscape clips would be wrong as-is.** They would stack, each as wide as the page,
which is a lot of screen for samples nobody has tapped. Give them a row of their own instead.

## Why it is built this way

- **No header, no footer.** A nav would invite a brand into the essay site, and the page is
  supposed to be a portfolio, not a door. It closes with its own contact block instead.
- **Native `<video>`, not a TikTok or YouTube embed.** An embed means a third-party script
  and trackers, which this site does not allow, and in-app browsers handle them badly. These
  are same-origin files with no script at all, so the page still ships zero JavaScript.
- **`preload="none"` on every video.** Four clips at ~7 MB must not start downloading on
  someone's mobile data before they have tapped anything. Nothing is fetched until play, so
  the page itself stays light however many samples it carries.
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
| A fourth sample | Three are live (2026-12-16): Revolut, Garmin, Option Samurai. A fourth vertical one would make the grid 2 + 2 with the wide card under it, which is the shape to aim for; a single extra vertical would leave a card alone on its row. |
| The parked samples | Victorinox and ROSSM are `enabled: false` in `ugc.ts`, wording only: their videos and posters were deleted on 2026-12-16 to stop 13.8 MB deploying for two cards nobody could see. Bringing one back means re-encoding from `~/Movies/UGC/` and remaking its poster — the frames both used are in the poster recipes above. |
| Poster frames | Revolut 2.4s of the clip; Garmin 4.03s; Option Samurai frame 0 of the 4K export at 1440px wide, captioned. The two parked samples used Victorinox 2.61s with the subtitle patched from 0.44s, and ROSSM 4.31s of the raw `End.MP4` with a `ROSSM Cardholder` caption. Any other frame is one command; see above. |
| Page length | About 4,100px on a phone with three cards, down from ~4,900 with four. Putting the two vertical cards side by side on phones would save roughly another 600px at the cost of halving each clip. |
| Preview image | `/ugc/` uses the site's default `og-default.png`. A dedicated 1200×630 is a nice follow-up. |
| Captions | `.vtt` files per video, if Yoan writes them. |
| Moving to R2 | If the repo gets heavy, move the files to a Cloudflare R2 bucket on `media.yoankrastev.com` and change only the `video` values in `ugc.ts` to full URLs. Not worth doing before it hurts. |

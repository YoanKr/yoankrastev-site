import type { ImageMetadata } from 'astro';
import garminPoster from '../assets/ugc/garmin-poster.jpg';
import optionSamuraiPoster from '../assets/ugc/option-samurai-poster.jpg';
import revolutPoster from '../assets/ugc/revolut-poster.jpg';

// SETTINGS FOR THE /ugc/ PORTFOLIO PAGE. The words are in src/content/pages/ugc.md;
// this file holds the addresses, the links and the video slots.
//
// The page is UNLISTED on purpose: nothing on the site links to it, it is not in the
// sitemap, and it tells search engines not to index it. It is a link to send to brands,
// not a page for essay readers to find. Keep it that way — see docs/ugc-page.md.

export const UGC = {
	/** The dedicated UGC inbox. Not the address in the site footer, and that is deliberate. */
	email: 'yoan.ugc@gmail.com',
	/** Prefilled subject line on the "Work with me" button. */
	mailtoSubject: 'UGC collaboration',
	linkedin: 'https://www.linkedin.com/in/yoankrastev1111/',
};

/*
  THE CREDENTIAL CARDS, laid out two to a row: the two roles, then the two graduate
  degrees, then the BSc and the CFA. Six fills three rows exactly.

  KEEP THE NUMBER EVEN. An odd one leaves a half-width box alone on the last row, which
  reads as a mistake — so add or remove these in pairs, or park one with `enabled: false`,
  which keeps its wording in ugc.md without showing it.

  `slug` names the wording in src/content/pages/ugc.md: 'job-1' reads "## Job 1 title"
  and "## Job 1 meta". Keep a title short enough to read in a narrow box; the detail
  belongs on the meta line under it ('MSc ...' / '2026 · Sofia University').
*/
export const BACKGROUND: { slug: string; enabled?: boolean }[] = [
	{ slug: 'job-1' },
	{ slug: 'job-2' },
	{ slug: 'mba' },
	{ slug: 'msc' },
	{ slug: 'bsc' },
	{ slug: 'cfa' },
];

/** One sample video slot. A slot with no `video` shows the "coming soon" frame. */
export type Sample = {
	/**
	 * Names the slot's wording in src/content/pages/ugc.md: 'revolut' reads the
	 * "## Revolut title" and "## Revolut description" sections. Renaming a slot means
	 * renaming both headings there as well, and the build will say so if they disagree.
	 */
	slug: string;
	/**
	 * Path to the file in public/ugc/, e.g. '/ugc/revolut-v1.mp4'. Leave it out until the
	 * video exists; the slot then shows a clean "Video coming soon" frame.
	 *
	 * Always put a version number in the name (revolut-v1, then revolut-v2 after a re-edit).
	 * Files in public/ are served under the name you give them and cached by browsers and
	 * by Cloudflare, so a re-edit under the same name can keep serving the old cut for days.
	 */
	video?: string;
	/**
	 * Still frame shown before play, imported from src/assets/ugc/. Optional but worth
	 * having: without one the frame is blank until the reader taps.
	 *   import revolutPoster from '../assets/ugc/revolut-poster.jpg';
	 * then set `poster: revolutPoster` below.
	 */
	poster?: ImageMetadata;
	/**
	 * true for a 16:9 clip. The card then runs the full width of the grid, under the vertical
	 * ones, with a 16:9 frame instead of a 9:16 one. Vertical is the default because that is
	 * what a brand asks for; a landscape sample is there to show the format exists.
	 *
	 * Two of these would sit one above the other, each as wide as the page — a lot of screen
	 * for samples nobody has tapped yet. If a second one is ever added, give them a row of
	 * their own, side by side.
	 */
	landscape?: boolean;
	/** false hides the sample without deleting it, like the buttons in links.ts. */
	enabled?: boolean;
};

/*
  THE SAMPLES, in the order they appear on the page. Move a block up or down to reorder.
  See docs/ugc-page.md for how to export a video at the right size and make its poster
  frame — a heavy file is the one thing that will lose a brand's attention.

  Two vertical clips side by side, then the horizontal one across the foot of the grid
  (2026-12-16). The page is pitched at finance, tech and app brands, so it shows the two
  samples in those categories and the walkthrough, and nothing else. Everything below is
  a shape that works: two verticals and one landscape, or four verticals, or six. An odd
  number of verticals is the one to avoid — it leaves a half-width card alone on the last
  row, the same trap as the credential cards above.
*/
export const SAMPLES: Sample[] = [
	{ slug: 'revolut', video: '/ugc/revolut-v1.mp4', poster: revolutPoster },
	{ slug: 'garmin', video: '/ugc/garmin-v1.mp4', poster: garminPoster },
	/* The one horizontal sample, so a brand can see the format rather than take the word
	   of the "Format" line further down the page. */
	{
		slug: 'option-samurai',
		video: '/ugc/option-samurai-v1.mp4',
		poster: optionSamuraiPoster,
		landscape: true,
	},
	/*
	  PARKED (2026-12-16): everyday-carry samples, off the finance-and-tech pitch this page
	  now makes. Their wording is still in ugc.md, but their videos and poster frames were
	  deleted with them — everything in public/ is deployed whether a page links to it or
	  not, and that was 13.8 MB going out with every build for two cards nobody could see.

	  Bringing one back is not just `enabled: true`, then: re-encode the clip from the raw
	  footage in ~/Movies/UGC/ and remake the poster, both of which are one command each in
	  docs/ugc-page.md, where the exact frames these two used are written down. Left as they
	  are, with no `video`, each would show the "Video coming soon" frame.
	*/
	{ slug: 'victorinox', enabled: false },
	{ slug: 'rossm', enabled: false },
];

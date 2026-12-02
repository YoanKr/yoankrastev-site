import type { ImageMetadata } from 'astro';
import garminPoster from '../assets/ugc/garmin-poster.jpg';
import revolutPoster from '../assets/ugc/revolut-poster.jpg';
import rossmPoster from '../assets/ugc/rossm-poster.jpg';
import victorinoxPoster from '../assets/ugc/victorinox-poster.jpg';

// SETTINGS FOR THE /ugc/ PORTFOLIO PAGE. The words are in src/content/pages/ugc.md;
// this file holds the addresses, the links and the five video slots.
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
	/** false hides the sample without deleting it, like the buttons in links.ts. */
	enabled?: boolean;
};

/*
  THE FIVE SAMPLES, in the order they appear on the page. Move a block up or down to
  reorder. See docs/ugc-page.md for how to export a video at the right size and make
  its poster frame — a heavy file is the one thing that will lose a brand's attention.
*/
export const SAMPLES: Sample[] = [
	{ slug: 'revolut', video: '/ugc/revolut-v1.mp4', poster: revolutPoster },
	{ slug: 'garmin', video: '/ugc/garmin-v1.mp4', poster: garminPoster },
	{ slug: 'victorinox', video: '/ugc/victorinox-v1.mp4', poster: victorinoxPoster },
	{ slug: 'rossm', video: '/ugc/rossm-v1.mp4', poster: rossmPoster },
	/*
	  OFF until the fifth video exists. Switching it on with no `video` set shows a
	  "coming soon" frame, which is fine but makes the grid 2 + 2 + 1 — so switch it on
	  at the same time as adding the file. Its wording is "## Tech title" and
	  "## Tech description" in ugc.md; rename both if the product changes.
	*/
	{ slug: 'tech', enabled: false },
];

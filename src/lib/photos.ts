import type { ImageMetadata } from 'astro';
import aboutOne from '../assets/about/About-1.jpg';
import aboutTwo from '../assets/about/About-2.JPG';
import aboutThree from '../assets/about/About-3.jpeg';
import home from '../assets/about/Home.jpg';
import homeAvatar from '../assets/about/Home-avatar.jpg';

// Photos for the homepage "About" teaser and the /about page.
//
// To change a photo:
//   1. Put the file in src/assets/about/.
//   2. Import it above and use it as the slot's `src` below.
//   3. Update `alt` to describe what the photo shows, for screen readers and for
//      readers whose connection drops the image.
//
// A slot with no `src` renders as an empty frame. Frames are portrait (4:5) and photos are
// cropped from the centre to fit, so keep faces away from the very top and bottom of the frame.

export type Photo = { src?: ImageMetadata; alt: string };

export const PHOTOS = {
	/** Homepage "About" teaser. */
	home: { src: home, alt: 'Yoan Krastev in a navy blazer and light blue shirt' },
	/*
	  The circle in the sign-off at the foot of every essay. The same photograph as `home`,
	  cut square around the head first: a circle crops from the centre of whatever it is given,
	  and the centre of the full portrait is a jacket, which left the face a few pixels across.
	  Replace both files together, and keep this one square and framed on head and shoulders.
	*/
	author: { src: homeAvatar, alt: 'Yoan Krastev in a navy blazer and light blue shirt' },
	/** The unlisted /ugc/ portfolio page. Deliberately the same portrait as the homepage. */
	ugc: { src: home, alt: 'Yoan Krastev in a navy blazer and light blue shirt' },
	/** The /ugc/ closing contact block. The same file as the third /about row, not a copy. */
	ugcContact: { src: aboutThree, alt: 'Yoan Krastev on Westminster Bridge in London, with Big Ben and the Thames behind him' },
	/** /about page, top to bottom. Rows alternate: photo left, right, left. */
	about: [
		{ src: aboutOne, alt: 'Yoan Krastev in a navy blazer and light blue shirt' },
		{ src: aboutTwo, alt: 'Yoan Krastev speaking at a lectern in cap and gown at a graduation ceremony' },
		{ src: aboutThree, alt: 'Yoan Krastev on Westminster Bridge in London, with Big Ben and the Thames behind him' },
	],
} satisfies { home: Photo; author: Photo; ugc: Photo; ugcContact: Photo; about: Photo[] };

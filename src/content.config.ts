import { defineCollection } from 'astro:content';
import { glob } from 'astro/loaders';
import { z } from 'astro/zod';

// Each markdown file in src/content/essays/ is one essay.
// The file name becomes the URL: my-essay.md -> /essays/my-essay/
const essays = defineCollection({
	loader: glob({ base: './src/content/essays', pattern: '**/*.md' }),
	schema: ({ image }) =>
		z.object({
			title: z.string(),
			// The standfirst: one line under the title saying what the piece is about. It used to
			// be the first (italic) paragraph of the body, which forced the drawing above it; as a
			// field it sits in the title block, where the drawing can follow it. Plain text.
			subtitle: z.string().optional(),
			// Shown as the one-line excerpt in lists, and as the meta/social description.
			description: z.string(),
			pubDate: z.coerce.date(),
			updatedDate: z.coerce.date().optional(),
			tags: z.array(z.string()).optional(),
			// Drafts are visible in `astro dev` but never built for production.
			draft: z.boolean().default(false),
			// Optional picture for this article's cards, kept in src/assets/essays/ and drawn at
			// 1.9:1 (the same shape as a social preview). thumbnailAlt describes it; leave it out
			// for artwork that tells a screen reader nothing, and the card hides it from them.
			thumbnail: image().optional(),
			thumbnailAlt: z.string().optional(),
		}),
});

// The wording of every page, one markdown file per page (home.md, about.md, ...).
// Each `## Heading` names a piece of text; src/lib/pages.ts looks them up by name.
const pages = defineCollection({
	loader: glob({ base: './src/content/pages', pattern: '*.md' }),
	schema: z.object({
		// Search results and LinkedIn/Instagram link previews.
		description: z.string(),
	}),
});

export const collections = { essays, pages };

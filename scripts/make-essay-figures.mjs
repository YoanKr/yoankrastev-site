/**
 * Draws the line-art figures an essay uses, into src/assets/essays/.
 *
 * Usage (opentype.js and the two Fontsource packages are only needed here, hence --no-save):
 *
 *   npm install --no-save opentype.js @fontsource/source-serif-4 @fontsource/inter
 *   node scripts/make-essay-figures.mjs
 *
 * Why a script rather than hand-drawn files: the colours come from the light palette in
 * src/styles/tokens.css, so a palette change can be followed by a re-run instead of
 * redrawing by hand. The first essay's figures predate this and are still static files.
 *
 * House rules these drawings have to keep (see AGENTS.md, "Figures and thumbnails"):
 *  - two colours only, the near-black ink and the accent, on a transparent background,
 *    because global.css inverts figures in dark mode and anything else survives badly;
 *  - thumbnails at 1.9:1, the same shape as a social preview;
 *  - text converted to vector outlines, never SVG <text>: an <img> is its own document and
 *    cannot reach the site's self-hosted fonts, so a label would fall back to a system face.
 */
import fs from 'node:fs';
import { createRequire } from 'node:module';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const require = createRequire(import.meta.url);
const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const outDir = path.join(root, 'src/assets/essays');

const opentypeModule = await import('opentype.js');
const opentype = opentypeModule.parse ? opentypeModule : opentypeModule.default;

const tokens = fs.readFileSync(path.join(root, 'src/styles/tokens.css'), 'utf8');
const token = (name) => {
	// The first match is the light palette, which is the one figures are drawn in.
	const found = tokens.match(new RegExp(`--${name}:\\s*([^;]+);`));
	if (!found) throw new Error(`Token --${name} not found in src/styles/tokens.css`);
	return found[1].trim();
};
const INK = token('color-text');
const ACCENT = token('color-accent');

const loadFont = (pkg, file) => {
	const buffer = fs.readFileSync(require.resolve(`${pkg}/files/${file}`));
	const font = opentype.parse(buffer.buffer.slice(buffer.byteOffset, buffer.byteOffset + buffer.byteLength));
	// opentype.js 2.0 throws on these fonts' GSUB tables; nothing here needs ligatures.
	delete font.tables.gsub;
	return font;
};
const sans = loadFont('@fontsource/inter', 'inter-latin-400-normal.woff');

/**
 * Places glyphs one by one. font.getPath() would be simpler, but in opentype.js 2.0 it
 * returns NaN coordinates for these fonts, which silently truncates the rendered text.
 */
const outline = (string, x, y, size, letterSpacing = 0) => {
	const scale = size / sans.unitsPerEm;
	const glyphs = sans.stringToGlyphs(string);
	let d = '';
	glyphs.forEach((glyph, i) => {
		d += glyph.getPath(x, y, size).toPathData(2);
		const kerning = i < glyphs.length - 1 ? sans.getKerningValue(glyph, glyphs[i + 1]) : 0;
		x += (glyph.advanceWidth + (Number.isFinite(kerning) ? kerning : 0)) * scale + letterSpacing * size;
	});
	return d;
};
const width = (string, size, letterSpacing = 0) => {
	const scale = size / sans.unitsPerEm;
	const glyphs = sans.stringToGlyphs(string);
	return glyphs.reduce((w, glyph, i) => {
		const kerning = i < glyphs.length - 1 ? sans.getKerningValue(glyph, glyphs[i + 1]) : 0;
		return w + (glyph.advanceWidth + (Number.isFinite(kerning) ? kerning : 0)) * scale + letterSpacing * size;
	}, 0);
};
/*
  Label size, in the figures' own 760-wide coordinates. A figure is displayed at the width of
  the reading column, which is about 335px on a phone and 627px on a laptop, so one number has
  to serve both: 25 here lands at roughly 11px on a phone and 21px on a laptop. Going smaller
  reads badly on a phone, which is where most of these readers are.
*/
const LABEL = 25;
/** Every figure here is drawn 760 wide, the shape a reading-column picture wants. */
const CANVAS = 760;

/*
  A label. `anchor` is 'start', 'middle' or 'end'.

  SVG text neither wraps nor clips: a label that is too long simply runs off the side of the
  drawing, and nobody would notice until the essay was already published. So measure first and
  stop here instead, with the numbers to act on.
*/
const label = (string, x, y, { anchor = 'start', colour = INK, size = LABEL, opacity = 1 } = {}) => {
	const w = width(string, size);
	const left = anchor === 'end' ? x - w : anchor === 'middle' ? x - w / 2 : x;
	if (left < 0 || left + w > CANVAS) {
		throw new Error(
			`The label "${string}" runs off the drawing: it would sit at ${Math.round(left)}–` +
				`${Math.round(left + w)}px on a canvas ${CANVAS}px wide. Shorten it, move it, or lower LABEL.`,
		);
	}
	return `  <path d="${outline(string, left, y, size)}" fill="${colour}" opacity="${opacity}"/>\n`;
};

const svg = (w, h, body) =>
	`<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 ${w} ${h}" width="${w}" height="${h}" fill="none">\n${body}</svg>\n`;

const arrowhead = (tip, from, { size = 15, spread = 0.42, colour = INK, opacity = 1 } = {}) => {
	const a = Math.atan2(tip[1] - from[1], tip[0] - from[0]);
	const p1 = [tip[0] - size * Math.cos(a - spread), tip[1] - size * Math.sin(a - spread)];
	const p2 = [tip[0] - size * Math.cos(a + spread), tip[1] - size * Math.sin(a + spread)];
	return `  <path d="M ${tip[0].toFixed(1)} ${tip[1].toFixed(1)} L ${p1[0].toFixed(1)} ${p1[1].toFixed(1)} L ${p2[0].toFixed(1)} ${p2[1].toFixed(1)} Z" fill="${colour}" opacity="${opacity}"/>\n`;
};

/* ------------------------------------------------------------------ thumbnail
   One person climbing, the versions he has already been behind him, the ones he
   has not been yet ahead. Deliberately not another bell curve: the first essay's
   drawing is the curve, and two essays in a row of the same chart would read as
   one picture at card size.

   Each foot is set on the slope at its own x, not both at the walker's x, or the
   back foot hangs in the air and the front one sinks through the hill.          */
const stickFigure = (x, groundAt, h, { colour = INK, opacity = 1, stroke = 4 } = {}) => {
	const ground = groundAt(x);
	const r = h * 0.095;
	const lean = h * 0.07;                       // the torso tips into the climb
	const hipY = ground - h * 0.46;
	const neckY = ground - h * 0.78;
	const headY = ground - h + r;
	const s = `stroke="${colour}" stroke-width="${stroke}" stroke-linecap="round" opacity="${opacity}"`;
	const n = (v) => v.toFixed(1);
	const backX = x - h * 0.19, frontX = x + h * 0.2;
	return (
		`  <circle cx="${n(x + lean * 1.25)}" cy="${n(headY)}" r="${n(r)}" ${s}/>\n` +
		`  <path d="M ${n(x + lean)} ${n(neckY)} L ${n(x)} ${n(hipY)}" ${s}/>\n` +
		`  <path d="M ${n(x + lean - h * 0.17)} ${n(neckY + h * 0.17)} L ${n(x + lean + h * 0.16)} ${n(neckY + h * 0.06)}" ${s}/>\n` +
		`  <path d="M ${n(x)} ${n(hipY)} L ${n(backX)} ${n(groundAt(backX))}" ${s}/>\n` +
		`  <path d="M ${n(x)} ${n(hipY)} L ${n(frontX)} ${n(groundAt(frontX))}" ${s}/>\n`
	);
};

const thumbnail = () => {
	const W = 760, H = 400;
	const x0 = 22, x1 = 738, y0 = 338, y1 = 176;
	const road = (x) => y0 + ((x - x0) / (x1 - x0)) * (y1 - y0);
	const h = 108;
	let s = '';
	s += `  <path d="M ${x0} ${y0} L ${x1} ${y1}" stroke="${INK}" stroke-width="3.5" stroke-linecap="round"/>\n`;
	// versions already lived, falling away behind
	for (const [x, opacity] of [[96, 0.45], [238, 0.8]]) {
		s += stickFigure(x, road, h, { colour: ACCENT, opacity, stroke: 3.8 });
	}
	// the one doing the climbing
	s += stickFigure(386, road, h, { colour: INK, stroke: 5.2 });
	// versions not yet been, waiting further up
	for (const [x, opacity] of [[532, 0.46], [672, 0.28]]) {   // 0.2 all but vanished on a phone
		s += stickFigure(x, road, h, { colour: INK, opacity, stroke: 3.8 });
	}
	return svg(W, H, s);
};

/* ------------------------------------------------- figure: people, over a life
   One line per relationship. Most stop partway; a few run the whole width.      */
const people = () => {
	const W = 760, H = 330;
	const left = 46, right = 496, top = 34, axis = H - 40;
	const rows = [
		[0.00, 0.22], [0.00, 1.00], [0.05, 0.31], [0.12, 0.44], [0.18, 0.29],
		[0.24, 0.63], [0.30, 0.41], [0.33, 0.86], [0.41, 0.52], [0.46, 1.00],
		[0.52, 0.71], [0.58, 0.67], [0.63, 0.95], [0.70, 0.81], [0.78, 0.88],
		[0.84, 1.00], [0.90, 0.97],
	];
	const gap = (axis - 26 - top) / (rows.length - 1);
	let s = '';
	let firstLasting = null;
	let endedMark = null;
	rows.forEach(([a, b], i) => {
		const y = top + i * gap;
		const xa = left + a * (right - left);
		const xb = left + b * (right - left);
		const lasts = b >= 1;
		s += `  <path d="M ${xa.toFixed(1)} ${y.toFixed(1)} L ${xb.toFixed(1)} ${y.toFixed(1)}" stroke="${lasts ? INK : ACCENT}" stroke-width="${lasts ? 4.4 : 3}" stroke-linecap="round"/>\n`;
		if (!lasts) s += `  <circle cx="${xb.toFixed(1)}" cy="${y.toFixed(1)}" r="4.8" fill="${ACCENT}"/>\n`;
		if (lasts && firstLasting === null) firstLasting = y;
		if (i === 7) endedMark = [xb, y];      // the long one that still ends
	});
	// time runs left to right
	s += `  <path d="M ${left} ${axis} L ${right + 8} ${axis}" stroke="${INK}" stroke-width="2.6"/>\n`;
	s += arrowhead([right + 22, axis], [right, axis], { size: 13 });
	s += label('a lifetime', left, axis + 30, { colour: INK, opacity: 0.72 });

	// notation, in the margin the plot leaves free on the right. The leaders start
	// on the line they point at: a leader with a gap in front of it reads as a dash.
	const tick = right + 30;
	s += `  <path d="M ${right.toFixed(1)} ${firstLasting.toFixed(1)} L ${tick} ${firstLasting.toFixed(1)}" stroke="${INK}" stroke-width="2" opacity="0.45"/>\n`;
	s += label('still in your life', tick + 10, firstLasting + 7, { colour: INK, opacity: 0.72 });
	s += `  <path d="M ${endedMark[0].toFixed(1)} ${endedMark[1].toFixed(1)} L ${tick} ${endedMark[1].toFixed(1)}" stroke="${ACCENT}" stroke-width="2" opacity="0.5"/>\n`;
	s += label('where it ended', tick + 10, endedMark[1] + 7, { colour: ACCENT, opacity: 0.85 });
	s += label('one line per relationship', left, top - 14, { colour: INK, opacity: 0.72 });
	return svg(W, H, s);
};

/* ------------------------------------------- figure: capacity is only so high
   The container is a fixed width. Something comes out before the next thing
   goes in. The gap is at the open end, so the incoming block does not have to
   cross anything that is already in there.                                     */
const capacity = () => {
	const W = 760, H = 330;
	const boxY = 158, boxH = 96, left = 40, right = 434;
	const blocks = [104, 92, 94, 104];             // widths, filling the container exactly
	const lifted = blocks.length - 1;              // the one that comes out, at the open end
	const gapX = left + blocks.slice(0, lifted).reduce((a, b) => a + b, 0);
	const gapW = blocks[lifted];
	let s = '';
	let x = left;
	blocks.forEach((w, i) => {
		if (i !== lifted) {
			s += `  <rect x="${x}" y="${boxY}" width="${w}" height="${boxH}" rx="4" stroke="${INK}" stroke-width="3"/>\n`;
		}
		x += w;
	});
	// the container: a fixed width, drawn as a floor and two walls
	s += `  <path d="M ${left} ${boxY - 18} L ${left} ${boxY + boxH} L ${right} ${boxY + boxH} L ${right} ${boxY - 18}" stroke="${INK}" stroke-width="4"/>\n`;
	s += label('your capacity, which does not grow', (left + right) / 2, boxY + boxH + 36, { anchor: 'middle', colour: INK, opacity: 0.72 });

	// the block taken out, floating above the gap it left
	const liftH = boxH - 24, liftY = 42;   // clear of the top edge, so the label is not clipped
	s += `  <rect x="${gapX}" y="${liftY}" width="${gapW}" height="${liftH}" rx="4" fill="${ACCENT}"/>\n`;
	// The arrow runs up out of the gap to the block. Both ends are measured from the
	// block's underside, so a change to liftY or liftH cannot collapse it to nothing.
	const mid = gapX + gapW / 2;
	const under = liftY + liftH;
	s += `  <path d="M ${mid} ${boxY - 2} L ${mid} ${under + 14}" stroke="${ACCENT}" stroke-width="3" stroke-dasharray="7 7"/>\n`;
	s += arrowhead([mid, under + 8], [mid, boxY - 2], { size: 14, colour: ACCENT });
	s += label('what you drop', mid, liftY - 16, { anchor: 'middle', colour: ACCENT, opacity: 0.9 });

	// the next thing, waiting to go in
	const newX = 558;   // keeps its label inside the canvas; SVG text neither wraps nor clips
	s += `  <rect x="${newX}" y="${boxY}" width="${gapW}" height="${boxH}" rx="4" stroke="${INK}" stroke-width="3" stroke-dasharray="9 7"/>\n`;
	s += `  <path d="M ${newX - 18} ${boxY + boxH / 2} L ${right + 36} ${boxY + boxH / 2}" stroke="${INK}" stroke-width="3"/>\n`;
	s += arrowhead([right + 22, boxY + boxH / 2], [right + 44, boxY + boxH / 2], { size: 14 });
	s += label('what you want room for', newX + gapW / 2, boxY - 24, { anchor: 'middle', colour: INK, opacity: 0.72 });
	return svg(W, H, s);
};

const files = {
	'why-growth-can-feel-like-death-thumb.svg': thumbnail(),
	'why-growth-can-feel-like-death-people.svg': people(),
	'why-growth-can-feel-like-death-capacity.svg': capacity(),
};
for (const [name, contents] of Object.entries(files)) {
	fs.writeFileSync(path.join(outDir, name), contents);
	console.log(`src/assets/essays/${name}  ${(contents.length / 1024).toFixed(1)} KB`);
}

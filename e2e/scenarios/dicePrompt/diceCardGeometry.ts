/**
 * @file The geometry of a check's chat card, in the light and dark interface: each die's face centred on its die and
 * clear of its outline, and the summary's rows evenly spaced, measured on the ink the fonts draw.
 */
import type { DicePromptContext } from './shared.ts';

/**
 * How a die's face sits on it, in px: where the face's ink centre lies from the die's, its least gap to the die's edge,
 * and the optical lift `rolls.scss` gives a lone Advantage or Threat on top of the lift every face gets.
 */
type FaceFit = { die: string; face: string; dx: number; dy: number; gap: number; opticalLift: number };

/** The rows of a summary table, in px: the gap from each row's baseline to the dashes, and from them to the next row's capitals. */
type SummaryRows = { label: string; pitch: number | null; above: number | null; below: number | null }[];

type CardGeometry = { faces: FaceFit[]; blank: string[]; summary: SummaryRows };

// The faces of each die, in the order of `src/dice/DieFaces.ts`, a blank face as ' '. Every face is rolled once.
const FACES = {
	P: [' ', 's', 's', 'ss', 'ss', 'a', 'sa', 'sa', 'sa', 'aa', 'aa', 't'],
	A: [' ', 's', 's', 'ss', 'a', 'a', 'sa', 'aa'],
	D: [' ', 'f', 'ff', 'h', 'h', 'h', 'hh', 'fh'],
	B: [' ', ' ', 's', 'sa', 'aa', 'a'],
	C: [' ', 'f', 'f', 'ff', 'ff', 'h', 'h', 'fh', 'fh', 'hh', 'hh', 'd'],
	S: [' ', ' ', 'f', 'f', 'h', 'h'],
} as const;
// The order the roll's formula takes the dice in: the ability dice the pool opens with, the Difficulty, then the
// dice added by hand, in the order they were first added.
const ROLLED = ['P', 'A', 'D', 'B', 'C', 'S'] as const;
const ADDED: Record<(typeof ROLLED)[number], number> = { P: 12, A: 8, D: 6, B: 6, C: 12, S: 6 };

export async function diceCardGeometryPart(ctx: DicePromptContext) {
	const { e2e, gm, opened, control } = ctx;
	// The Dice Roller's bare pool, |DD, with a die of each type for each of its faces.
	await control(gm, []);
	await opened(gm, () => gm.evaluate(() => ui.chat.processMessage('/gendr')));
	await gm.evaluate(
		(keys) => window.dicePromptE2E.promptAdd(keys),
		ROLLED.flatMap((die) => Array<string>(ADDED[die]).fill(`${die}+`)),
	);
	await gm.fixDice(ROLLED.flatMap((die) => FACES[die].map((_, index) => ({ face: index + 1, faces: FACES[die].length }))));
	const rolled = await gm.evaluate(() => window.dicePromptE2E.promptRoll());
	e2e.expect('DG1 the roll rolls a die of each type for each of its faces', rolled.formula, '12dp + 8da + 8di + 6db + 12dc + 6ds');

	const geometry: Record<string, CardGeometry> = {};
	const saved = await gm.evaluate(() => game.settings.get('core', 'uiConfig'));
	try {
		for (const scheme of ['light', 'dark'] as const) {
			await gm.evaluate(
				({ saved, scheme }) =>
					game.settings.set('core', 'uiConfig', { ...saved, colorScheme: { applications: scheme, interface: scheme } }),
				{ saved, scheme },
			);
			await e2e.settle();
			// Playwright sends the function's source to the page: it uses nothing of this file but its types.
			geometry[scheme] = await gm.evaluate(measureCard, rolled.id);
		}
	} finally {
		await gm.evaluate((saved) => game.settings.set('core', 'uiConfig', saved), saved);
	}
	e2e.log('DG geometry of the card, light and dark', geometry);

	const shown = (fits: FaceFit[]) =>
		Object.fromEntries(
			ROLLED.map((die) => [
				die,
				fits
					.filter((fit) => fit.die === die)
					.map(({ face }) => face)
					.join(' '),
			]),
		);
	e2e.expect(
		'DG2 the card shows every face of every die, the blank ones without ink',
		{ inked: shown(geometry.light.faces), blank: geometry.light.blank.length },
		{
			inked: Object.fromEntries(ROLLED.map((die) => [die, FACES[die].filter((face) => face.trim()).join(' ')])),
			blank: ROLLED.reduce((count, die) => count + FACES[die].filter((face) => !face.trim()).length, 0),
		},
	);
	for (const scheme of ['light', 'dark'] as const) {
		const { faces, summary } = geometry[scheme];
		const off = (fit: FaceFit) => `${fit.die} ${fit.face}`;
		// A lone Advantage or Threat looks low when its ink is centred: it sits its optical lift higher, set by eye.
		e2e.expect(
			`DG3 ${scheme}: each face's ink is centred on its die's, a lone Advantage or Threat its optical lift higher, within 1 px`,
			faces.filter((fit) => Math.abs(fit.dx) > 1 || Math.abs(fit.dy + fit.opticalLift) > 1).map(off),
			[],
		);
		// The die's 1 px outline straddles its edge: a gap of 1.5 px leaves a pixel of the die's own color around the face.
		e2e.expect(`DG4 ${scheme}: each face's ink stays 1.5 px or more inside its die`, faces.filter((fit) => fit.gap < 1.5).map(off), []);
		const pitches = summary.flatMap(({ pitch }) => (pitch === null ? [] : [pitch]));
		e2e.expect(
			`DG5 ${scheme}: the summary's rows are evenly spaced, the dashes halfway between a row's baseline and the next row's capitals, within 1 px`,
			{
				evenRows: Math.max(...pitches) - Math.min(...pitches) <= 1,
				halfway: summary
					.filter(({ above, below }) => above !== null && below !== null && Math.abs(above - below) > 1)
					.map(({ label }) => label),
			},
			{ evenRows: true, halfway: [] },
		);
	}
	await gm.evaluate(() => window.dicePromptE2E.closePrompts());
	await e2e.step('DG end');
}

/**
 * Measures the card of a roll message in the page, on the ink the fonts draw: each glyph is drawn again on a canvas, at
 * 4 px per CSS px, where its text starts and on its baseline, in its computed font.
 */
async function measureCard(id: string): Promise<CardGeometry> {
	const state = await window.dicePromptE2E.showMessage(id);
	await document.fonts.ready;
	// showMessage marked the message, whose content is a check's card.
	const card = document.querySelector('[data-e2e="glyph-message"] .roll')!;
	const scale = 4;
	const round = (value: number) => Math.round(value * 10) / 10;

	// Where an element's text is drawn: the left of its first character and its baseline, which an empty inline block
	// set right after its last character sits on (after the template's trailing white space, it would wrap to a line of
	// its own). Both carry the element's transforms (a die's `translate`). Each element measured holds its text in a
	// text node, whose `textContent` is never null.
	const drawn = (element: Element) => {
		const node = [...element.childNodes].find((child) => child.nodeType === Node.TEXT_NODE && child.textContent!.trim())!;
		const text = node.textContent!.trim();
		const range = document.createRange();
		const start = node.textContent!.indexOf(text);
		range.setStart(node, start);
		range.setEnd(node, start + text.length);
		const { left, width } = range.getBoundingClientRect();
		const probe = document.createElement('span');
		probe.style.cssText = 'display: inline-block; width: 0; height: 0;';
		range.collapse(false);
		range.insertNode(probe);
		const baseline = probe.getBoundingClientRect().bottom;
		probe.remove();
		element.normalize();
		const style = getComputedStyle(element);
		return { text, left, width, baseline, font: `${style.fontStyle} ${style.fontWeight} ${style.fontSize} ${style.fontFamily}` };
	};

	// A glyph's ink as a mask over a frame of the page, `scale` pixels per CSS px.
	type Frame = { left: number; top: number; width: number; height: number };
	const inkMask = (glyph: ReturnType<typeof drawn>, frame: Frame) => {
		const canvas = document.createElement('canvas');
		canvas.width = Math.ceil(frame.width * scale);
		canvas.height = Math.ceil(frame.height * scale);
		const context = canvas.getContext('2d', { willReadFrequently: true })!;
		context.font = glyph.font;
		// The canvas must shape the text as the page does, its ligatures included: a face of two symbols is one glyph.
		if (Math.abs(context.measureText(glyph.text).width - glyph.width) > 0.5) {
			throw new Error(
				`The canvas draws "${glyph.text}" ${context.measureText(glyph.text).width} px wide, the page ${glyph.width} px.`,
			);
		}
		context.scale(scale, scale);
		context.fillText(glyph.text, glyph.left - frame.left, glyph.baseline - frame.top);
		const { data } = context.getImageData(0, 0, canvas.width, canvas.height);
		const mask = new Uint8Array(canvas.width * canvas.height);
		for (let index = 0; index < mask.length; index++) mask[index] = data[index * 4 + 3] >= 128 ? 1 : 0;
		return { mask, width: canvas.width, height: canvas.height };
	};

	const centre = ({ mask, width }: { mask: Uint8Array; width: number }) => {
		let [left, top, right, bottom] = [Infinity, Infinity, -Infinity, -Infinity];
		mask.forEach((inked, index) => {
			if (!inked) return;
			const [x, y] = [index % width, Math.floor(index / width)];
			[left, top, right, bottom] = [Math.min(left, x), Math.min(top, y), Math.max(right, x), Math.max(bottom, y)];
		});
		return left === Infinity ? null : { x: (left + right + 1) / 2 / scale, y: (top + bottom + 1) / 2 / scale };
	};

	// The distance from each pixel of the die's ink to the nearest pixel outside it, by a two-pass chamfer transform.
	const insideDistance = ({ mask, width, height }: { mask: Uint8Array; width: number; height: number }) => {
		const distance = new Float32Array(mask.length).map((_, index) => (mask[index] ? Infinity : 0));
		const pass = (indices: number[], neighbours: [number, number, number][]) => {
			for (const index of indices) {
				const [x, y] = [index % width, Math.floor(index / width)];
				for (const [dx, dy, cost] of neighbours) {
					const [nx, ny] = [x + dx, y + dy];
					const reached = nx < 0 || ny < 0 || nx >= width || ny >= height ? 0 : distance[ny * width + nx];
					distance[index] = Math.min(distance[index], reached + cost);
				}
			}
		};
		const all = [...distance.keys()];
		pass(all, [
			[-1, 0, 1],
			[0, -1, 1],
			[-1, -1, Math.SQRT2],
			[1, -1, Math.SQRT2],
		]);
		pass(all.reverse(), [
			[1, 0, 1],
			[0, 1, 1],
			[1, 1, Math.SQRT2],
			[-1, 1, Math.SQRT2],
		]);
		return distance;
	};

	const faces: FaceFit[] = [];
	const blank: string[] = [];
	for (const result of card.querySelectorAll('.dice .result')) {
		// skill.hbs gives every result a die's span and a face's.
		const die = drawn(result.querySelector('.type > span')!);
		const faceElement = result.querySelector<HTMLElement>('.face > span')!;
		const face = faceElement.textContent.trim();
		if (!face) {
			blank.push(die.text);
			continue;
		}
		const box = result.getBoundingClientRect();
		// The die's glyph may spill out of its box: a margin around it holds the whole ink.
		const frame = { left: box.left - 8, top: box.top - 8, width: box.width + 16, height: box.height + 16 };
		const dieInk = inkMask(die, frame);
		const faceInk = inkMask(drawn(faceElement), frame);
		const [dieCentre, faceCentre] = [centre(dieInk), centre(faceInk)];
		const distance = insideDistance(dieInk);
		// The custom property holds the value as written, in em of the face's own font size.
		const faceStyle = getComputedStyle(faceElement);
		const opticalLift = parseFloat(faceStyle.getPropertyValue('--optical-lift')) * parseFloat(faceStyle.fontSize);
		let gap = Infinity;
		faceInk.mask.forEach((inked, index) => {
			if (inked) gap = Math.min(gap, distance[index] / scale);
		});
		faces.push({
			die: die.text,
			face,
			dx: round(faceCentre!.x - dieCentre!.x),
			dy: round(faceCentre!.y - dieCentre!.y),
			gap: round(gap),
			opticalLift: round(opticalLift),
		});
	}

	// The summary's rows: each label's baseline and capitals, and the dashes under it.
	const table = card.querySelector('.summary-table')!;
	const context = document.createElement('canvas').getContext('2d')!;
	const labels = [...table.querySelectorAll('.label')].map((label) => {
		const glyph = drawn(label);
		context.font = glyph.font;
		const separator = label.nextElementSibling?.nextElementSibling;
		const dashes =
			separator?.matches('.separator') && getComputedStyle(separator).borderBottomStyle !== 'none'
				? separator.getBoundingClientRect().bottom - 0.5
				: null;
		return {
			label: glyph.text,
			baseline: glyph.baseline,
			capitals: glyph.baseline - context.measureText('H').actualBoundingBoxAscent,
			dashes,
		};
	});
	const summary = labels.map(({ label, baseline, dashes }, index) => {
		const next = labels[index + 1];
		return {
			label,
			pitch: next ? round(next.baseline - baseline) : null,
			above: next && dashes !== null ? round(dashes - baseline) : null,
			below: next && dashes !== null ? round(next.capitals - dashes) : null,
		};
	});

	window.dicePromptE2E.restoreSidebar(state);
	return { faces, blank, summary };
}

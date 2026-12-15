import type { DicePromptContext } from './shared.ts';

export async function repeatableEffectsPart(ctx: DicePromptContext) {
	const { e2e, gm, opened, click, roll } = ctx;
	await gm.evaluate(async () => {
		const effect = (id: string, name: string, difficulty: number, changes: Record<string, boolean>) => ({
			id,
			name,
			description: '',
			difficulty,
			startsChecked: false,
			repeatable: false,
			qualities: [],
			critical: null,
			doublesDamageCharacteristic: false,
			...changes,
		});
		// An Easy spell with Range (+1), which can be added more than once and starts checked, and Additional Target (+2).
		const veil = {
			name: 'E2E Veil',
			type: 'spell',
			system: {
				action: 'custom',
				difficulty: 1,
				skills: ['Arcana'],
				additionalEffects: [
					effect('range', 'Range', 1, { repeatable: true, startsChecked: true }),
					effect('target', 'Additional Target', 2, {}),
				],
			},
		};
		await Actor.createDocuments([
			{
				name: 'E2E Illusionist',
				type: 'character',
				system: { characteristics: { intellect: 3 } },
				items: [{ name: 'Arcana', type: 'skill', system: { characteristic: 'intellect', rank: 2 } }, veil],
			},
		]);
	});
	const step = (name: string, direction: 1 | -1) =>
		gm.evaluate((args) => window.dicePromptE2E.promptStepEffect(args), { name, direction });
	const check = (name: string) => gm.evaluate((name) => window.dicePromptE2E.promptCheckEffect(name), name);
	const targetRow = (enabled: boolean) => ({
		name: 'Additional Target',
		adds: '+DD',
		checked: false,
		disabled: !enabled,
		why: enabled ? '' : 'Would take the difficulty beyond Formidable.',
	});

	await opened(gm, click(gm, { actor: 'Illusionist' }, '.tab-magic .spell .name button|E2E Veil'));
	e2e.expect(
		'#761 S1 Range, which can be added more than once and starts checked, opens at a count of 1 on an Average check, beside a checkbox for Additional Target',
		await gm.evaluate(() => window.dicePromptE2E.promptSpellEffects()),
		{
			effects: [{ name: 'Range', adds: '+D', count: 1, max: 4, canIncrease: true, why: '' }, targetRow(true)],
			difficulty: 'Difficulty: Average',
			pool: 'PPA|DD',
		},
	);

	// Range's count, at each value its + shows.
	const rangeCount = async () =>
		(await gm.evaluate(() => window.dicePromptE2E.countLayout())).find(({ label }) => label.startsWith('Range'));
	const rangeCounts = [await rangeCount()];
	await step('Range', 1);
	rangeCounts.push(await rangeCount());
	await step('Range', 1);
	rangeCounts.push(await rangeCount());
	e2e.expect(
		"#971 C2 at 1, 2 and 3, Range's + covers nothing of its label, and its count stays centred on Additional Target's checkbox",
		rangeCounts.map((count) => ({
			clear: (count?.plusToLabel ?? -1) > 0,
			inLine: Math.abs(count?.offCheckbox ?? 1) <= 0.5,
		})),
		[
			{ clear: true, inLine: true },
			{ clear: true, inLine: true },
			{ clear: true, inLine: true },
		],
	);
	e2e.expect(
		"#971 C2 with Range's count, the rows of the Pool Modifications, the Additional Effects and the Story Points still have their labels, and the columns of what they add, on shared edges",
		await gm.evaluate(() => {
			const { apps, htmlOf } = window.e2e;
			// The Veil's prompt shows, and every row has a label and a column; the count is a span too.
			const rows = [
				...htmlOf(apps('app-dice-prompt')[0])!.querySelectorAll(
					'.pool-modifications-container > div, .spell-effect, .story-point-spend',
				),
			];
			const edges = (selector: string) =>
				new Set(rows.map((row) => Math.round(row.querySelector(selector)!.getBoundingClientRect().left))).size;
			return { labels: edges(':scope > span:not(.counter)'), columns: edges(':scope > div') };
		}),
		{ labels: 1, columns: 1 },
	);
	const atFour = await step('Range', 1);
	e2e.expect(
		"#761 S2 Range raised to 4 takes the Easy spell to Formidable, and its count, like Additional Target, can't go further",
		{ effects: atFour.effects, difficulty: atFour.difficulty },
		{
			effects: [
				{ name: 'Range', adds: '+D', count: 4, max: 4, canIncrease: false, why: 'Would take the difficulty beyond Formidable.' },
				targetRow(false),
			],
			difficulty: 'Difficulty: Formidable',
		},
	);

	await step('Range', -1);
	const atTwo = await step('Range', -1);
	const withTarget = await check('Additional Target');
	e2e.expect(
		'#761 S3 Range lowered to 2 frees Additional Target, which, once checked, caps Range at 2 under Formidable',
		{ lowered: atTwo.difficulty, target: atTwo.effects[1], range: withTarget.effects[0], difficulty: withTarget.difficulty },
		{
			lowered: 'Difficulty: Hard',
			target: targetRow(true),
			range: { name: 'Range', adds: '+D', count: 2, max: 2, canIncrease: false, why: 'Would take the difficulty beyond Formidable.' },
			difficulty: 'Difficulty: Formidable',
		},
	);

	const freed = await check('Additional Target');
	e2e.expect(
		'#761 S4 unchecking Additional Target lets Range go up to 4 again',
		{ range: freed.effects[0], difficulty: freed.difficulty },
		{ range: { name: 'Range', adds: '+D', count: 2, max: 4, canIncrease: true, why: '' }, difficulty: 'Difficulty: Hard' },
	);

	await step('Range', 1);
	const cast = await step('Range', 1);
	await roll();
	const card = await gm.evaluate(() => window.dicePromptE2E.lastCard());
	e2e.expect(
		'#761 S5 the card of a Veil cast with Range 4 times, at Formidable, lists Range once, as « Range ×4 »',
		{ difficulty: cast.difficulty, effects: card.spellEffects },
		{ difficulty: 'Difficulty: Formidable', effects: ['Range ×4'] },
	);

	// #790: the Veil at Easy, raised to Hard by hand; Range added at Formidable adds nothing then, but counts once
	// Additional Target is taken off.
	await opened(gm, click(gm, { actor: 'Illusionist' }, '.tab-magic .spell .name button|E2E Veil'));
	await step('Range', -1);
	await gm.evaluate(() => window.dicePromptE2E.setPromptDifficulty([3]));
	await check('Additional Target');
	const rangeAtFormidable = (await step('Range', 1)).difficulty;
	const targetOff = (await check('Additional Target')).difficulty;
	await gm.evaluate(() => window.dicePromptE2E.setPromptDifficulty([6]));
	const impossibleRangeOff = (await step('Range', -1)).difficulty;
	await gm.evaluate(() => window.dicePromptE2E.closePrompts());
	e2e.expect(
		'#790 S1 an Easy Veil raised by hand to Hard, with Additional Target then Range added, is Daunting once Additional Target is taken off, and an Impossible one stays Impossible as Range is taken off',
		{ rangeAtFormidable, targetOff, impossibleRangeOff },
		{
			rangeAtFormidable: 'Difficulty: Formidable',
			targetOff: 'Difficulty: Daunting',
			impossibleRangeOff: 'Difficulty: Impossible',
		},
	);

	// #1003: the Veil at Formidable with Range 4 times, lowered by hand by two, as Signature Spell (Improved) does (RoT
	// p. 91), lets Range be added twice more.
	await opened(gm, click(gm, { actor: 'Illusionist' }, '.tab-magic .spell .name button|E2E Veil'));
	await step('Range', 1);
	await step('Range', 1);
	const rangeAtFour = (await step('Range', 1)).difficulty;
	const lowered = await gm.evaluate(() => window.dicePromptE2E.setPromptDifficulty([3]));
	const loweredRange = (await gm.evaluate(() => window.dicePromptE2E.promptSpellEffects())).effects[0];
	await step('Range', 1);
	const rangeAtSix = await step('Range', 1);
	await gm.evaluate(() => window.dicePromptE2E.closePrompts());
	e2e.expect(
		'#1003 S2 an Easy Veil with Range 4 times, Formidable, lowered by hand to Hard, lets Range go up to 6, back to Formidable',
		{
			rangeAtFour,
			lowered: lowered.difficulty.label,
			loweredRange,
			rangeAtSix: { range: rangeAtSix.effects[0], difficulty: rangeAtSix.difficulty },
		},
		{
			rangeAtFour: 'Difficulty: Formidable',
			lowered: 'Difficulty: Hard',
			loweredRange: { name: 'Range', adds: '+D', count: 4, max: 6, canIncrease: true, why: '' },
			rangeAtSix: {
				range: {
					name: 'Range',
					adds: '+D',
					count: 6,
					max: 6,
					canIncrease: false,
					why: 'Would take the difficulty beyond Formidable.',
				},
				difficulty: 'Difficulty: Formidable',
			},
		},
	);
	await e2e.step('repeatableEffects end');
}

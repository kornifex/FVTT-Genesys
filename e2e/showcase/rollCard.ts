/**
 * @file Takes a check's chat card as PNGs, in the light and dark interface, into the folder `SHOWCASE_OUT` names, to
 * look at the dice and the summary after a change to their styles. It runs through the harness like a scenario,
 * `pnpm e2e e2e/showcase/rollCard.ts`, and lives outside `e2e/scenarios/` so that `pnpm e2e:all` never runs it: the
 * `diceCardGeometry` part of `dicePrompt` measures what it shows.
 */
import fs from 'node:fs';
import path from 'node:path';

import type { ScenarioContext } from '../scenario.ts';
import { installDicePromptHelpers } from '../scenarios/dicePrompt/shared.ts';

// A world of its own: the card is the only message of its chat log.
export const isolated = true;

export async function run(e2e: ScenarioContext) {
	const out = process.env.SHOWCASE_OUT;
	if (!out) throw new Error('Set SHOWCASE_OUT to the folder the screenshots go to.');
	fs.mkdirSync(out, { recursive: true });

	const { gm } = e2e;
	await gm.evaluate(installDicePromptHelpers);
	// The Dice Roller's bare pool, |DD, with a die of every type: 1dp+2da+2di+1db+1dc+1ds.
	await gm.evaluate(() => ui.chat.processMessage('/gendr'));
	await gm.evaluate(() => window.dicePromptE2E.waitForPrompt());
	await gm.evaluate(() => window.dicePromptE2E.promptAdd(['P+', 'A+', 'A+', 'B+', 'C+', 'S+']));
	// Faces of one symbol and of two, on each shape of die: a Triumph, two Success-Advantage faces and two Advantages, a
	// Failure-Threat and two Threats, a Despair, a Failure.
	await gm.fixDice([
		{ face: 12, faces: 12 },
		{ face: 7, faces: 8 },
		{ face: 8, faces: 8 },
		{ face: 8, faces: 8 },
		{ face: 7, faces: 8 },
		{ face: 4, faces: 6 },
		{ face: 12, faces: 12 },
		{ face: 3, faces: 6 },
	]);
	const { id, formula } = await gm.evaluate(() => window.dicePromptE2E.promptRoll());
	e2e.log('rolled', formula);

	const saved = await gm.evaluate(() => game.settings.get('core', 'uiConfig'));
	try {
		for (const scheme of ['light', 'dark'] as const) {
			await gm.evaluate(
				({ saved, scheme }) =>
					game.settings.set('core', 'uiConfig', { ...saved, colorScheme: { applications: scheme, interface: scheme } }),
				{ saved, scheme },
			);
			await gm.evaluate((id) => window.dicePromptE2E.showMessage(id), id);
			const file = path.join(out, `roll-card-${scheme}.png`);
			await gm.page.locator('[data-e2e="glyph-message"]').screenshot({ path: file, animations: 'disabled' });
			e2e.log(`captured roll-card-${scheme}.png`, file);
		}
	} finally {
		await gm.evaluate((saved) => game.settings.set('core', 'uiConfig', saved), saved);
	}
}

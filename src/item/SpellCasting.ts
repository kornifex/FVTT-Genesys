/**
 * @file Casting a spell (CRB pp. 210–215): the magic skill it is cast with, the Additional Effects the caster adds, some
 * more than once, and the difficulty they add, never beyond Formidable once reductions apply, the qualities they give,
 * the strain casting costs, and the profile of a magic attack.
 */

import { ownedSkill, type Skill } from '@/data/Skills';
import type { CheckPurpose } from '@/dice/Check';
import { FORMIDABLE, IMPOSSIBLE } from '@/dice/Difficulty';
import { DIE_GLYPHS, removalGlyph } from '@/dice/GenesysPoolModifications';
import { type ContainedAdditionalEffect, type SpellQuality, spellQualityRating } from '@/item/data/Spells';
import type { DamageCharacteristic, RangeBand } from '@/item/Weapons';
import type { AttackProfile } from '@/item/WeaponProfiles';

/**
 * The strain a caster suffers once the check is resolved, whether it succeeds or not (CRB p. 210).
 */
const CASTING_STRAIN = 2;

/**
 * The strain a check costs the actor who rolls it: a spell's cast costs its caster {@link CASTING_STRAIN}, any other
 * check none.
 */
export function castingStrain(purpose: CheckPurpose) {
	return purpose.kind === 'spell' ? CASTING_STRAIN : 0;
}

/**
 * The range band of a magic attack's target, whose defense it meets: short, which the table may change with Range or
 * Close Combat (CRB p. 215).
 */
export const MAGIC_ATTACK_RANGE = 'short' satisfies RangeBand;

/**
 * The magic skill a character casts a spell with, or why they can't: of the spell's skills, the one they have the most
 * ranks in, then the first in the spell's order. They can't cast a spell that lists no skill, nor one whose skills they
 * have no rank in (CRB p. 210).
 */
export function castingSkillName(
	ownedSkills: Skill[],
	spellSkills: string[],
): { ok: true; skill: string } | { ok: false; reason: 'noSkillListed' | 'noRank' } {
	if (spellSkills.length === 0) {
		return { ok: false, reason: 'noSkillListed' };
	}

	let best: Skill | undefined;

	for (const name of spellSkills) {
		const owned = ownedSkill(ownedSkills, name);
		if (owned && owned.system.rank > 0 && (!best || owned.system.rank > best.system.rank)) {
			best = owned;
		}
	}

	return best ? { ok: true, skill: best.name } : { ok: false, reason: 'noRank' };
}

/**
 * What casting reads of an Additional Effect: its id among the spell's, the difficulty it adds, whether it starts
 * checked, and whether it can be added more than once.
 */
type CastEffect = Pick<ContainedAdditionalEffect, 'id' | 'difficulty' | 'startsChecked' | 'repeatable'>;

/**
 * How many times the caster adds each of a spell's Additional Effects, by the effect's id: an effect left out is not
 * added, and one that can't be added more than once counts 1 at most.
 */
export type EffectCounts = Readonly<Record<string, number>>;

function countOf(counts: EffectCounts, effect: Pick<CastEffect, 'id'>) {
	return counts[effect.id] ?? 0;
}

/**
 * The Difficulty dice the Additional Effects add to the spell's: each effect's own, once each time it is added (CRB
 * p. 215).
 */
export function addedDifficulty(effects: readonly CastEffect[], counts: EffectCounts) {
	return effects.reduce((sum, effect) => sum + effect.difficulty * countOf(counts, effect), 0);
}

/**
 * The most times the caster may add an Additional Effect, given what the others add: as many as keep the spell's
 * difficulty and its effects' within Formidable once the roller's reduction applies, and once at most for an effect that
 * can't be added more than once (CRB p. 215). A reduction, such as Signature Spell (RoT p. 89) or an implement's free
 * effect (CRB pp. 218–219), frees as much room; a raise, or an Impossible task, takes none. It is never below the
 * effect's count, so an effect added can always be taken off.
 */
export function maxEffectCount(
	spellDifficulty: number,
	effects: readonly CastEffect[],
	counts: EffectCounts,
	change: RollerChange,
	effect: CastEffect,
) {
	const count = countOf(counts, effect);
	const reduction = change === 'impossible' ? 0 : Math.max(0, -change);
	const room = FORMIDABLE - spellDifficulty - addedDifficulty(effects, counts) + reduction;
	const fitting = count + Math.max(0, Math.floor(room / effect.difficulty));
	return Math.max(count, effect.repeatable ? fitting : Math.min(fitting, 1));
}

/**
 * How far the roller moved a spell's difficulty by hand from what the spell and its effects added give: a number of
 * levels, below 0 for the free effects of an implement (CRB pp. 218–219), or an Impossible task.
 */
export type RollerChange = number | 'impossible';

/**
 * The roller's change that a difficulty level set by hand holds, given the effects added and the Difficulty dice the
 * roller's Pool Modifications remove, which lower the level apart from it.
 */
export function rollerChange(
	level: number,
	spellDifficulty: number,
	effects: readonly CastEffect[],
	counts: EffectCounts,
	removedDice: number,
): RollerChange {
	return level >= IMPOSSIBLE ? 'impossible' : level - castingDifficulty(spellDifficulty, effects, counts) + removedDice;
}

/**
 * The glyph of a Pool Modification that removes a Difficulty die.
 */
const REMOVED_DIFFICULTY_DIE = removalGlyph(DIE_GLYPHS.Difficulty);

/**
 * The Difficulty dice the roller's Pool Modifications remove from a spell's check, each row counted as many times as the
 * roller chose. Signature Spell (RoT p. 89), modelled as a talent's effect, lowers the spell's difficulty this way: the
 * reduction counts before the Formidable cap (CRB p. 215), as a click on the Difficulty line does.
 */
export function removedDifficultyDice(modifications: readonly { mods: readonly string[]; count: number }[]) {
	return modifications.reduce((sum, { mods, count }) => sum + count * mods.filter((glyph) => glyph === REMOVED_DIFFICULTY_DIE).length, 0);
}

/**
 * The roller's change lowered by the Difficulty dice their Pool Modifications remove; an Impossible task stays
 * Impossible.
 */
export function reducedChange(change: RollerChange, removedDice: number): RollerChange {
	return change === 'impossible' ? change : change - removedDice;
}

/**
 * A spell's Pool Modifications without the Difficulty dice they remove, which the spell's difficulty already counts, so
 * that each reduction counts once.
 */
export function withoutDifficultyRemovals<M extends { mods: string[] }>(modifications: readonly M[]): M[] {
	return modifications.map((modification) => ({
		...modification,
		mods: modification.mods.filter((glyph) => glyph !== REMOVED_DIFFICULTY_DIE),
	}));
}

/**
 * The difficulty level of a spell's check: its casting difficulty moved by the roller's change, then kept from Simple to
 * Formidable, so a reduction counts before the cap (CRB p. 215); or Impossible whatever effects are added. Derived from
 * the counts alone, so adding and taking off effects in any order lands on the same level.
 */
export function spellCheckLevel(spellDifficulty: number, effects: readonly CastEffect[], counts: EffectCounts, change: RollerChange) {
	if (change === 'impossible') {
		return IMPOSSIBLE;
	}
	return Math.max(0, Math.min(castingDifficulty(spellDifficulty, effects, counts) + change, FORMIDABLE));
}

/**
 * The Additional Effects added as the Dice Prompt opens: once each that starts checked, in the spell's order, as long as
 * it keeps the difficulty within Formidable.
 */
export function initialEffectCounts(spellDifficulty: number, effects: readonly CastEffect[]) {
	return effects.reduce<EffectCounts>(
		(counts, effect) =>
			effect.startsChecked && maxEffectCount(spellDifficulty, effects, counts, 0, effect) >= 1
				? { ...counts, [effect.id]: 1 }
				: counts,
		{},
	);
}

/**
 * The difficulty a spell cast with Additional Effects added reaches before any reduction: its own, raised by theirs. It
 * may go beyond Formidable, as the cap applies after reductions (CRB p. 215): {@link spellCheckLevel} gives the level
 * rolled.
 */
export function castingDifficulty(spellDifficulty: number, effects: readonly CastEffect[], counts: EffectCounts) {
	return spellDifficulty + addedDifficulty(effects, counts);
}

/**
 * A quality an Additional Effect gives, as a card shows it: its rating is the caster's ranks in the spell's skill when
 * it counts them.
 */
type CastQuality = { name: string; description: string; isRated: boolean; rating: number };

/**
 * What a spell's card shows of its casting: the Additional Effects added, each once with how many times it is added and
 * its qualities, and the strain the caster suffers.
 */
export type SpellCast = {
	effects: { name: string; description: string; count: number; qualities: CastQuality[] }[];
	strain: number;
};

/**
 * What a spell cast with Additional Effects added shows on its card, in the spell's order. An effect added more than
 * once is listed once, with its qualities once. A quality rated by the caster's ranks counts them in the spell's skill,
 * which `ranksIn` gives.
 */
export function spellCast(
	spell: {
		additionalEffects: readonly Pick<ContainedAdditionalEffect, 'id' | 'name' | 'description' | 'qualities'>[];
		ratingSkill: string;
	},
	counts: EffectCounts,
	ranksIn: (skill: string) => number,
): SpellCast {
	const skillRanks = ranksIn(spell.ratingSkill);
	return {
		effects: spell.additionalEffects
			.filter((effect) => countOf(counts, effect) > 0)
			.map((effect) => ({
				name: effect.name,
				description: effect.description,
				count: countOf(counts, effect),
				qualities: effect.qualities.map((quality) => castQuality(quality, skillRanks)),
			})),
		strain: CASTING_STRAIN,
	};
}

/**
 * The profile of a magic attack cast with Additional Effects added (CRB p. 215): its damage adds the characteristic
 * linked to the skill rolled, twice with Empowered, to the spell's base damage, an implement's bonus; it has no Critical
 * rating, so only a Triumph inflicts a Critical Injury, unless an effect gives one, as Deadly does; its qualities are its
 * effects', once however many times each is added, a rating counted from the caster's ranks in the spell's skill.
 */
export function spellAttackProfile(
	spell: {
		name: string;
		system: { baseDamage: number; additionalEffects: readonly ContainedAdditionalEffect[]; ratingSkill: string };
	},
	counts: EffectCounts,
	damageCharacteristic: DamageCharacteristic,
	ranksIn: (skill: string) => number,
): AttackProfile {
	const effects = spell.system.additionalEffects.filter((effect) => countOf(counts, effect) > 0);
	const skillRanks = ranksIn(spell.system.ratingSkill);
	// Of two effects that give a Critical rating, the lower one triggers more often.
	const criticals = effects.flatMap((effect) => effect.critical ?? []);

	return {
		attackName: spell.name,
		skills: [],
		baseDamage: spell.system.baseDamage,
		damageCharacteristic,
		doublesDamageCharacteristic: effects.some((effect) => effect.doublesDamageCharacteristic),
		critical: criticals.length > 0 ? Math.min(...criticals) : 0,
		range: MAGIC_ATTACK_RANGE,
		// The qualities an Additional Effect gives are copied without Active Effects (#704), so they have no id to tag any.
		qualities: effects.flatMap((effect) =>
			effect.qualities.map((quality) => ({
				...castQuality(quality, skillRanks),
				id: '',
				activation: quality.activation,
				advantageCost: quality.advantageCost,
				attachmentRatings: [],
				heldByItem: true,
			})),
		),
	};
}

function castQuality(quality: SpellQuality, skillRanks: number): CastQuality {
	const { name, description } = quality;
	const source = spellQualityRating(quality);
	switch (source.ratingSource) {
		case 'unrated':
			return { name, description, isRated: false, rating: 0 };
		case 'fixed':
			return { name, description, isRated: true, rating: source.rating };
		case 'skillRanks':
			return { name, description, isRated: true, rating: skillRanks };
	}
}

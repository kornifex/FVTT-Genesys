/** @file The version the welcome message summarizes, which its template names, and how two versions compare. */

const SUMMARIZES = /\{\{!-- Summarizes (\S+) \(/;

/**
 * The version a welcome message template names in its `{{!-- Summarizes <version> (…) --}}` comment. Throws when the
 * template has none.
 */
export function summarizedVersion(template: string): string {
	const version = SUMMARIZES.exec(template)?.[1];
	if (!version) throw new Error('The welcome message names no version in a "{{!-- Summarizes <version> (…) --}}" comment.');
	return version;
}

/**
 * Below 0 when `left` comes before `right`, 0 when they are equal, above 0 after it, in semantic versioning's order: a
 * pre-release comes before its version (`1.0.0-rc.2` before `1.0.0`), and its numeric parts compare as numbers.
 */
export function compareVersions(left: string, right: string): number {
	const [leftCore, leftPre] = parts(left);
	const [rightCore, rightPre] = parts(right);
	const core = compareIdentifiers(leftCore, rightCore);
	if (core !== 0) return core;
	if (!leftPre.length || !rightPre.length) return rightPre.length - leftPre.length;
	return compareIdentifiers(leftPre, rightPre);
}

function parts(version: string): [string[], string[]] {
	const [core, ...pre] = version.split('-');
	return [core.split('.'), pre.length ? pre.join('-').split('.') : []];
}

function compareIdentifiers(left: string[], right: string[]): number {
	for (let index = 0; index < Math.min(left.length, right.length); index++) {
		const [a, b] = [left[index], right[index]];
		const [aNumeric, bNumeric] = [/^\d+$/.test(a), /^\d+$/.test(b)];
		// A numeric identifier comes before a word (`rc.1` before `rc.beta`), and words compare in ASCII order.
		const order =
			aNumeric && bNumeric ? Number(a) - Number(b) : aNumeric !== bNumeric ? (aNumeric ? -1 : 1) : a < b ? -1 : a > b ? 1 : 0;
		if (order !== 0) return order;
	}
	return left.length - right.length;
}

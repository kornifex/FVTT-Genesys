import fs from 'fs';
import { load } from 'js-yaml';
import path from 'path';
import { describe, expect, it } from 'vitest';

import { compareVersions, summarizedVersion } from './welcomeMessage.ts';

const root = path.resolve(import.meta.dirname, '..');
const read = (file: string) => fs.readFileSync(path.join(root, file), 'utf8');

describe('summarizedVersion', () => {
	it('reads the version the template names', () => {
		expect(summarizedVersion('{{!-- Summarizes 1.0.0-rc.2 (see releasing.md) --}}\n<h3></h3>')).toBe('1.0.0-rc.2');
	});

	it('throws when the template names none', () => {
		expect(() => summarizedVersion('<h3></h3>')).toThrow(/names no version/);
	});
});

describe('compareVersions', () => {
	it.each([
		['0.8.2', '1.0.0'],
		['0.9.0', '0.10.0'],
		['1.0.0-rc.1', '1.0.0'],
		['1.0.0-rc.2', '1.0.0-rc.10'],
		['1.0.0-rc.1', '1.0.0-rc.beta'],
		['1.0.0', '1.0.1-rc.1'],
	])('puts %s before %s', (earlier, later) => {
		expect(compareVersions(earlier, later)).toBeLessThan(0);
		expect(compareVersions(later, earlier)).toBeGreaterThan(0);
	});

	it('finds a version equal to itself', () => {
		expect(compareVersions('1.0.0-rc.2', '1.0.0-rc.2')).toBe(0);
	});
});

// release-please writes the next version into yaml/system.yml on its release PR, while the welcome message's PR merges
// before it: on `main` the message may name a later version than the manifest, never an earlier one.
describe('the welcome message', () => {
	it("summarizes the manifest's version or a later one", () => {
		const summarized = summarizedVersion(read('public/templates/chat/alpha-notice.hbs'));
		// yaml/system.yml is the system manifest, whose version release-please keeps.
		const { version } = load(read('yaml/system.yml')) as { version: string };
		expect(
			compareVersions(summarized, version),
			`public/templates/chat/alpha-notice.hbs summarizes ${summarized}, and yaml/system.yml is at ${version}: rewrite the welcome message for ${version} (docs/agents/releasing.md) before merging the release PR.`,
		).toBeGreaterThanOrEqual(0);
	});
});

import { describe, expect, it } from 'vitest';

import { estimateLine, poolTime, progressLine } from './progress.ts';

const slices = (...ms: number[]) => ms.map((duration) => ({ ms: duration }));

describe('poolTime', () => {
	it('hands the slices out longest first, each to the launch free first', () => {
		// 5 and 3 start; 3 ends first and takes 2, then 2 ends and takes 1: 5, and 3 + 2 + 1 = 6.
		expect(poolTime(slices(1, 2, 3, 5), 2)).toBe(6);
	});

	it('is the longest slice when there are as many launches as slices', () => {
		expect(poolTime(slices(4, 1, 7), 8)).toBe(7);
	});

	it('starts each launch after the slice it is still running', () => {
		expect(poolTime(slices(2), 2, [5, 1])).toBe(5);
		expect(poolTime(slices(6), 2, [5, 1])).toBe(7);
	});

	it('is 0 when nothing is left', () => {
		expect(poolTime([], 4)).toBe(0);
	});
});

describe('progressLine', () => {
	it('gives the scenarios done, the time elapsed and the time left in minutes', () => {
		expect(progressLine({ done: 3, total: 10, elapsed: 6.4 * 60_000, left: 4.6 * 60_000 })).toBe(
			'Progress: 3/10 scenarios done, 6 min elapsed, about 5 min left',
		);
	});

	it('says under a minute below one', () => {
		expect(progressLine({ done: 2, total: 3, elapsed: 90_000, left: 20_000 })).toBe(
			'Progress: 2/3 scenarios done, 2 min elapsed, under a minute left',
		);
	});

	it('leaves out the time left without an estimate', () => {
		expect(progressLine({ done: 0, total: 2, elapsed: 59_000 })).toBe('Progress: 0/2 scenarios done, under a minute elapsed');
	});
});

describe('estimateLine', () => {
	it('gives the estimate in minutes, or says there is none', () => {
		expect(estimateLine(12 * 60_000)).toBe('Estimated time: about 12 min, from the durations the previous runs logged');
		expect(estimateLine(0)).toBe('Estimated time: unknown, as no previous run logged these scenarios');
	});
});

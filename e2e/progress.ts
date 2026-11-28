/** @file How long a run of the pool should take, and has left, from its slices' estimated durations. */

/**
 * The time a pool of `launches` takes to run slices of these estimated durations, in ms: each slice goes, longest first,
 * to the launch that is free first, as the pool hands them out. `busy` holds the time each launch still needs for the
 * slice it is running. A launch's start and its clients' joins aren't counted: the estimate falls a little short.
 */
export function poolTime(slices: { ms: number }[], launches: number, busy: number[] = []): number {
	const freeIn = [...busy, ...Array<number>(Math.max(0, launches - busy.length)).fill(0)];
	for (const ms of slices.map((slice) => slice.ms).sort((left, right) => right - left)) {
		const first = freeIn.indexOf(Math.min(...freeIn));
		freeIn[first] += ms;
	}
	return Math.max(0, ...freeIn);
}

/**
 * The line a run prints as it goes: the scenarios done out of all, the time since the start and the time left, in ms;
 * no time left when no previous step log sized the slices.
 */
export function progressLine({ done, total, elapsed, left }: { done: number; total: number; elapsed: number; left?: number }) {
	const estimate = left === undefined ? '' : `, ${approximately(left)} left`;
	return `Progress: ${done}/${total} scenarios done, ${minutes(elapsed)} elapsed${estimate}`;
}

/**
 * The line a run prints as it starts: its estimated time, in ms, which is 0 when no previous step log sized its slices.
 */
export function estimateLine(estimate: number) {
	return estimate > 0
		? `Estimated time: ${approximately(estimate)}, from the durations the previous runs logged`
		: 'Estimated time: unknown, as no previous run logged these scenarios';
}

function minutes(ms: number) {
	return ms < 60_000 ? 'under a minute' : `${Math.round(ms / 60_000)} min`;
}

function approximately(ms: number) {
	return ms < 60_000 ? 'under a minute' : `about ${minutes(ms)}`;
}

import type { NoteHealth } from "./types";

export function reviewAfterThirtyDays(now = Date.now()): number {
	const date = new Date(now);
	date.setDate(date.getDate() + 30);
	return date.getTime();
}

export function readDeferrals(value: unknown, now = Date.now()): Map<string, number> {
	const entries = new Map<string, number>();
	if (!value || typeof value !== "object" || Array.isArray(value)) return entries;
	for (const [path, until] of Object.entries(value as Record<string, unknown>)) {
		if (path.toLowerCase().endsWith(".md") && typeof until === "number" && Number.isFinite(until) && until > now && until <= 8.64e15) {
			entries.set(path, until);
		}
	}
	return entries;
}

/** Analysis orders notes by ascending health score and then by path. */
export function reviewQueue(orderedNotes: readonly NoteHealth[], deferrals: ReadonlyMap<string, number>, now = Date.now()) {
	let next: NoteHealth | undefined;
	let firstReturn: number | undefined;
	for (const note of orderedNotes) {
		if (note.readError || note.result.status === "healthy") continue;
		const until = deferrals.get(note.metrics.path);
		if (until === undefined || until <= now) {
			next ??= note;
		} else {
			firstReturn = Math.min(firstReturn ?? until, until);
		}
	}
	return { next, firstReturn };
}

export function relocateDeferrals(deferrals: Map<string, number>, oldPath: string, newPath?: string): boolean {
	let changed = false;
	for (const [path, until] of [...deferrals]) {
		if (path !== oldPath && !path.startsWith(`${oldPath}/`)) continue;
		deferrals.delete(path);
		if (newPath !== undefined) {
			const destination = newPath + path.slice(oldPath.length);
			if (destination.toLowerCase().endsWith(".md")) deferrals.set(destination, until);
		}
		changed = true;
	}
	return changed;
}

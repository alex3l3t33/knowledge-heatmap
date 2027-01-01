import { describe, expect, it } from "vitest";
import { readDeferrals, relocateDeferrals, reviewAfterThirtyDays, reviewQueue } from "../src/core/review";
import { calculateScore } from "../src/core/scoring";
import type { NoteHealth } from "../src/core/types";
import { metrics, NOW, settings } from "./test-helpers";

function sample(path: string, score: number): NoteHealth {
	const input = metrics({ path });
	return {
		metrics: input,
		result: { ...calculateScore(input, settings(), NOW), score, status: score < 40 ? "forgotten" : score < 70 ? "stale" : "healthy" },
		readError: false,
	};
}

describe("review queue", () => {
	const first = sample("Archive/A.md", 21);
	const second = sample("Archive/B.md", 53);
	const healthy = sample("Studio/C.md", 82);
	const unreadable = { ...sample("Err.md", 0), readError: true };
	const notes = [unreadable, first, second, healthy];

	it("resumes in score order at the exact deadline without changing health", () => {
		const until = reviewAfterThirtyDays(NOW);
		const deferred = new Map([[first.metrics.path, until]]);
		expect(reviewQueue(notes, deferred, NOW)).toEqual({ next: second, firstReturn: until });
		expect(reviewQueue(notes, deferred, until - 1).next).toBe(second);
		expect(reviewQueue(notes, deferred, until).next).toBe(first);
		deferred.delete(first.metrics.path);
		expect(reviewQueue(notes, deferred, NOW).next).toBe(first);
		expect(first.result.score).toBe(21);
	});

	it("shows the earliest return when every eligible note is postponed", () => {
		const deferred = new Map([[first.metrics.path, NOW + 100], [second.metrics.path, NOW + 10]]);
		expect(reviewQueue(notes, deferred, NOW)).toEqual({ next: undefined, firstReturn: NOW + 10 });
		expect(reviewQueue([unreadable, healthy], deferred, NOW)).toEqual({ next: undefined, firstReturn: undefined });
		expect(reviewQueue([], deferred, NOW).next).toBeUndefined();
	});

	it("loads valid future dates and tolerates existing settings without deferrals", () => {
		const until = reviewAfterThirtyDays(NOW);
		expect(new Date(until).getDate()).toBe(new Date(new Date(NOW).getFullYear(), new Date(NOW).getMonth(), new Date(NOW).getDate() + 30).getDate());
		const raw = { "A.md": until, "B.md": NOW, "C.md": "future", "D.png": until, "E.md": Number.POSITIVE_INFINITY };
		expect([...readDeferrals(raw, NOW)]).toEqual([["A.md", until]]);
		expect(readDeferrals(undefined, NOW).size).toBe(0);
	});

	it("moves schedules with files and folders and removes deleted paths only", () => {
		const deferred = new Map([["Old/A.md", 17], ["Old/Nested/B.md", 18], ["Older/Keep.md", 19]]);
		expect(relocateDeferrals(deferred, "Old", "New")).toBe(true);
		expect(relocateDeferrals(deferred, "New/A.md", "New/Name.md")).toBe(true);
		expect(deferred.get("New/Name.md")).toBe(17);
		expect(relocateDeferrals(deferred, "New/Nested")).toBe(true);
		expect(relocateDeferrals(deferred, "New/Name.md", "New/Name.txt")).toBe(true);
		expect(relocateDeferrals(deferred, "Unknown")).toBe(false);
		expect([...deferred]).toEqual([["Older/Keep.md", 19]]);
	});
});

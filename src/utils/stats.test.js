import test from "node:test";
import assert from "node:assert/strict";
import {
    aggregateWrappedStats,
    buildTopLanguages,
    calculateAchievements,
    isInYear,
} from "./stats.js";
import { getWrappedYear } from "./year.js";

test("wrapped year stays on the previous year through January", () => {
    assert.equal(getWrappedYear(new Date(2027, 0, 1, 0, 0, 0)), 2026);
    assert.equal(getWrappedYear(new Date(2027, 0, 31, 23, 59, 59)), 2026);
    assert.equal(getWrappedYear(new Date(2027, 1, 1, 0, 0, 0)), 2027);
    assert.equal(getWrappedYear(new Date(2026, 11, 31, 23, 59, 59)), 2026);
});

test("isInYear checks UTC calendar year safely", () => {
    assert.equal(isInYear("2026-01-01T00:00:00Z", 2026), true);
    assert.equal(isInYear("2025-12-31T23:59:59Z", 2026), false);
    assert.equal(isInYear(null, 2026), false);
});

test("buildTopLanguages sorts descending and computes percentages", () => {
    const top = buildTopLanguages({ TypeScript: 600, JavaScript: 300, CSS: 100 });
    assert.equal(top.length, 3);
    assert.deepEqual(top[0], { name: "TypeScript", bytes: 600, percentage: 60 });
    assert.deepEqual(top[1], { name: "JavaScript", bytes: 300, percentage: 30 });
    assert.deepEqual(top[2], { name: "CSS", bytes: 100, percentage: 10 });
});

test("aggregateWrappedStats handles zero-commit users and guarantees min 3 badges", () => {
    const stats = aggregateWrappedStats({
        repos: [
            { name: "old-repo", stargazers_count: 15, created_at: "2023-02-01T00:00:00Z" },
            { name: "new-repo", stargazers_count: 5, created_at: "2026-02-01T00:00:00Z" },
        ],
        languageUsage: {},
        repoCommitCounts: {},
        monthlyActivity: Array(12).fill(0),
        year: 2026,
    });

    assert.equal(stats.totalCommits, 0);
    assert.equal(stats.mostActiveMonth, null);
    assert.equal(stats.mostContributedRepo, null);
    assert.equal(stats.starsGained, 5);
    assert.equal(stats.totalRepoStars, 20);

    const badges = calculateAchievements(stats, { followers: 0 });
    assert.ok(badges.length >= 3 && badges.length <= 8);
});

test("calculateAchievements selects highest tier per category and caps at max 8 badges", () => {
    const monthlyActivity = [50, 60, 70, 80, 90, 100, 110, 120, 130, 140, 150, 160];
    const stats = aggregateWrappedStats({
        repos: [
            { name: "alpha", stargazers_count: 600, created_at: "2026-01-15T00:00:00Z" },
        ],
        languageUsage: {
            Python: 5000,
            TypeScript: 4000,
            JavaScript: 3000,
            CSS: 2000,
            HTML: 1000,
            Rust: 800,
            Go: 600,
            C: 400,
        },
        repoCommitCounts: Object.fromEntries(
            Array.from({ length: 26 }, (_, i) => [`repo-${i}`, 50])
        ),
        monthlyActivity,
        prsOpened: 15,
        prsMerged: 12,
        issuesOpened: 8,
        issuesClosed: 11,
        year: 2026,
    });

    const badges = calculateAchievements(stats, { followers: 80 });
    const labels = badges.map((b) => b.label);

    assert.equal(badges.length, 8);
    assert.ok(labels.includes("👑 Commit Emperor"));
    assert.ok(!labels.includes("🌱 First Spark"));
    assert.ok(!labels.includes("🧠 Brainstormer"));
    assert.ok(labels.includes("🐐 The GOAT"));
    assert.ok(!labels.includes("🛠️ Marvelous Maker"));
    assert.ok(labels.includes("🧙 Language Wizard"));
    assert.ok(labels.includes("🐍 Pythonista"));
    assert.ok(labels.includes("🌟 Open Source Royalty"));
    assert.ok(labels.includes("🤝 Merge Master"));
    assert.ok(labels.includes("🔧 Issue Resolver"));
    assert.ok(labels.includes("🗓️ Year-Round Builder"));
});

test("different developer profiles earn distinct archetype badges", () => {
    const jsStats = aggregateWrappedStats({
        repos: [{ name: "web-app", stargazers_count: 25, created_at: "2026-03-01T00:00:00Z" }],
        languageUsage: { TypeScript: 9000 },
        repoCommitCounts: { "web-app": 60 },
        monthlyActivity: [0, 0, 60, 0, 0, 0, 0, 0, 0, 0, 0, 0],
        year: 2026,
    });

    const jsLabels = calculateAchievements(jsStats, { followers: 12 }).map((b) => b.label);
    assert.ok(jsLabels.includes("⚡ Code Sprinter"));
    assert.ok(jsLabels.includes("🎯 Stack Specialist"));
    assert.ok(jsLabels.includes("🟨 Web Architect"));
    assert.ok(jsLabels.includes("❄️ Early Bird"));
    assert.ok(jsLabels.includes("👋 Network Builder"));
    assert.ok(jsLabels.length >= 3 && jsLabels.length <= 8);
});

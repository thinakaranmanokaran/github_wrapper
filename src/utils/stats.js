import { getWrappedYear } from "./year.js";

export const MONTH_LABELS = [
    "Jan",
    "Feb",
    "Mar",
    "Apr",
    "May",
    "Jun",
    "Jul",
    "Aug",
    "Sep",
    "Oct",
    "Nov",
    "Dec",
];

/**
 * Returns whether an ISO date string falls within the target calendar year.
 */
export function isInYear(dateStr, year = getWrappedYear()) {
    if (!dateStr) return false;
    return new Date(dateStr).getUTCFullYear() === year;
}

/**
 * Computes top languages with byte share percentages (up to top 5).
 */
export function buildTopLanguages(languageUsage, limit = 5) {
    const entries = Object.entries(languageUsage)
        .filter(([, bytes]) => bytes > 0)
        .sort((a, b) => b[1] - a[1]);

    const totalBytes = entries.reduce((sum, [, bytes]) => sum + bytes, 0);
    if (totalBytes === 0) return [];

    return entries.slice(0, limit).map(([name, bytes]) => ({
        name,
        bytes,
        percentage: Math.round((bytes / totalBytes) * 1000) / 10,
    }));
}

/**
 * Aggregates statistics from GraphQL contributions + repository data or REST per-repo data.
 */
export function aggregateWrappedStats({
    repos = [],
    languageUsage = {},
    repoCommitCounts = {},
    monthlyActivity = Array(12).fill(0),
    prsOpened = 0,
    prsMerged = 0,
    issuesOpened = 0,
    issuesClosed = 0,
    year = getWrappedYear(),
    totalCommitsOverride = null,
}) {
    const normalizedMonthly = Array.from(
        { length: 12 },
        (_, idx) => monthlyActivity[idx] || 0
    );

    let starsGained = 0;
    let totalRepoStars = 0;
    for (const repo of repos) {
        const stars = repo.stargazers_count ?? repo.stargazerCount ?? 0;
        totalRepoStars += stars;
        const createdAt = repo.created_at ?? repo.createdAt;
        if (isInYear(createdAt, year)) {
            starsGained += stars;
        }
    }

    const activeRepoEntries = Object.entries(repoCommitCounts).filter(
        ([, count]) => count > 0
    );
    activeRepoEntries.sort((a, b) => b[1] - a[1]);

    const activeRepos = activeRepoEntries.map(([name]) => name);
    const mostContributedRepo = activeRepoEntries[0]?.[0] || null;

    const summedMonthlyCommits = normalizedMonthly.reduce((sum, n) => sum + n, 0);
    const totalCommits =
        typeof totalCommitsOverride === "number"
            ? totalCommitsOverride
            : summedMonthlyCommits;

    const topLanguageBreakdown = buildTopLanguages(languageUsage, 5);
    const topLanguages = topLanguageBreakdown.map((item) => [item.name, item.bytes]);
    const totalLanguagesCount = Object.keys(languageUsage).filter(
        (k) => languageUsage[k] > 0
    ).length;

    const maxMonthCommits = Math.max(...normalizedMonthly);
    const mostActiveMonth =
        maxMonthCommits > 0 ? normalizedMonthly.indexOf(maxMonthCommits) : null;
    const activeMonthsCount = normalizedMonthly.filter((count) => count > 0).length;

    return {
        year,
        activeRepos,
        mostContributedRepo,
        totalCommits,
        prsOpened,
        prsMerged,
        issuesOpened,
        issuesClosed,
        topLanguages,
        topLanguageBreakdown,
        totalLanguagesCount,
        monthlyActivity: normalizedMonthly,
        mostActiveMonth,
        activeMonthsCount,
        starsGained,
        totalRepoStars,
    };
}

const LANGUAGE_ARCHETYPE_BADGES = [
    {
        match: (lang) => lang === "Python",
        label: "🐍 Pythonista",
        description: "Python is your #1 coding language this year",
    },
    {
        match: (lang) => lang === "TypeScript" || lang === "JavaScript",
        label: "🟨 Web Architect",
        description: "JavaScript / TypeScript leads your codebase",
    },
    {
        match: (lang) =>
            ["Rust", "Go", "C", "C++", "Zig"].includes(lang),
        label: "⚙️ Systems Crafter",
        description: "Low-level or systems languages power your work",
    },
    {
        match: (lang) =>
            ["Java", "Kotlin", "Swift", "Dart"].includes(lang),
        label: "📱 App Artisan",
        description: "Mobile & application languages top your stack",
    },
    {
        match: (lang) =>
            ["HTML", "CSS", "SCSS", "Vue", "Svelte", "Astro"].includes(lang),
        label: "🎨 UI Sculptor",
        description: "Frontend styling & interface code lead your stack",
    },
    {
        match: (lang) =>
            ["Jupyter Notebook", "R", "Julia"].includes(lang),
        label: "📊 Data Alchemist",
        description: "Data science & notebooks lead your repositories",
    },
];

const FALLBACK_BADGES = [
    {
        label: "🧭 GitHub Explorer",
        description: "Discovering open source across GitHub",
    },
    {
        label: "📘 Code Reader",
        description: "Staying connected to the developer community",
    },
    {
        label: "💡 Future Shipper",
        description: "Ready to ship new commits and repositories",
    },
];

const MIN_BADGES = 3;
const MAX_BADGES = 8;

/**
 * Computes between 3 and 8 distinctive achievement badges per user
 * (picking only the highest earned tier per category + archetype variants).
 */
export function calculateAchievements(stats, userData = null) {
    if (!stats) return [];

    const badges = [];
    const activeRepoCount = stats.activeRepos?.length || 0;
    const languageCount =
        stats.totalLanguagesCount ?? stats.topLanguages?.length ?? 0;
    const topLang = stats.topLanguages?.[0]?.[0] || null;
    const activeMonths = stats.activeMonthsCount ?? 0;
    const followers = userData?.followers ?? 0;
    const totalRepoStars = stats.totalRepoStars ?? userData?.total_repo_stars ?? 0;

    // 1. Highest Commit Tier (pick 1)
    if (stats.totalCommits >= 1000) {
        badges.push({
            label: "👑 Commit Emperor",
            description: "Shipped 1,000+ commits this year",
        });
    } else if (stats.totalCommits >= 500) {
        badges.push({
            label: "🏆 Code Machine",
            description: "Shipped 500+ commits this year",
        });
    } else if (stats.totalCommits >= 100) {
        badges.push({
            label: "🧠 Brainstormer",
            description: "Shipped 100+ commits this year",
        });
    } else if (stats.totalCommits >= 50) {
        badges.push({
            label: "⚡ Code Sprinter",
            description: "Shipped 50+ commits this year",
        });
    } else if (stats.totalCommits >= 1) {
        badges.push({
            label: "🌱 First Spark",
            description: "Made your first commits this year",
        });
    }

    // 2. Highest Active Repo Tier (pick 1)
    if (activeRepoCount >= 25) {
        badges.push({
            label: "🐐 The GOAT",
            description: "Contributed to 25+ active repositories",
        });
    } else if (activeRepoCount >= 10) {
        badges.push({
            label: "🐯 Champion Tiger",
            description: "Contributed to 10+ active repositories",
        });
    } else if (activeRepoCount >= 6) {
        badges.push({
            label: "🚀 Project Builder",
            description: "Contributed to 6+ active repositories",
        });
    } else if (activeRepoCount >= 3) {
        badges.push({
            label: "🛠️ Marvelous Maker",
            description: "Contributed to 3+ active repositories",
        });
    } else if (activeRepoCount >= 1) {
        badges.push({
            label: "📦 Repo Starter",
            description: "Active in at least 1 repository this year",
        });
    }

    // 3. Language Breadth Tier (pick 1)
    if (languageCount >= 8) {
        badges.push({
            label: "🧙 Language Wizard",
            description: "Built across 8+ programming languages",
        });
    } else if (languageCount >= 5) {
        badges.push({
            label: "🌍 Polyglot Dev",
            description: "Built across 5+ programming languages",
        });
    } else if (languageCount >= 2) {
        badges.push({
            label: "🗣️ Multilingual Mind",
            description: "Used 2+ programming languages",
        });
    } else if (languageCount === 1) {
        badges.push({
            label: "🎯 Stack Specialist",
            description: "Focused deeply on a single primary language",
        });
    }

    // 4. Primary Language Flavor (pick 1)
    if (topLang) {
        const matched = LANGUAGE_ARCHETYPE_BADGES.find((item) =>
            item.match(topLang)
        );
        badges.push(
            matched
                ? { label: matched.label, description: matched.description }
                : {
                      label: "💎 Craft Specialist",
                      description: `${topLang} is your #1 coding language`,
                  }
        );
    }

    // 5. Highest Stars / Recognition Tier (pick 1)
    if (stats.starsGained >= 500) {
        badges.push({
            label: "🌟 Open Source Royalty",
            description: "Earned 500+ stars on new repos this year",
        });
    } else if (stats.starsGained >= 100) {
        badges.push({
            label: "⭐ Community Favorite",
            description: "Earned 100+ stars on new repos this year",
        });
    } else if (stats.starsGained >= 50) {
        badges.push({
            label: "💫 Star Magnet",
            description: "Earned 50+ stars on new repos this year",
        });
    } else if (stats.starsGained >= 10) {
        badges.push({
            label: "✨ Rising Spark",
            description: "Earned 10+ stars on new repos this year",
        });
    } else if (totalRepoStars >= 100) {
        badges.push({
            label: "🏛️ Open Source Pillar",
            description: "100+ lifetime stars across your repositories",
        });
    } else if (totalRepoStars >= 1) {
        badges.push({
            label: "🌠 Stargazed",
            description: "Repositories have earned community stars",
        });
    }

    // 6. PR & Issue Collaboration (up to 2)
    if (stats.prsMerged >= 10) {
        badges.push({
            label: "🤝 Merge Master",
            description: "10+ pull requests merged this year",
        });
    } else if (stats.prsOpened >= 1) {
        badges.push({
            label: "🔀 PR Pioneer",
            description: "Opened pull requests this year",
        });
    }

    if (stats.issuesClosed >= 10) {
        badges.push({
            label: "🔧 Issue Resolver",
            description: "10+ issues closed this year",
        });
    } else if (stats.issuesOpened >= 3) {
        badges.push({
            label: "🐛 Bug Hunter",
            description: "Opened 3+ issues this year",
        });
    }

    // 7. Consistency & Seasonal Peak (pick 1)
    if (activeMonths >= 10) {
        badges.push({
            label: "🗓️ Year-Round Builder",
            description: "Active across 10+ months of the year",
        });
    } else if (activeMonths >= 6) {
        badges.push({
            label: "📅 Half-Year Hustler",
            description: "Active across 6+ months of the year",
        });
    } else if (stats.mostActiveMonth !== null) {
        if (stats.mostActiveMonth <= 3) {
            badges.push({
                label: "❄️ Early Bird",
                description: "Peak coding momentum in Jan–Apr",
            });
        } else if (stats.mostActiveMonth <= 7) {
            badges.push({
                label: "☀️ Mid-Year Shipper",
                description: "Peak coding momentum in May–Aug",
            });
        } else {
            badges.push({
                label: "🍂 Year-End Sprinter",
                description: "Peak coding momentum in Sep–Dec",
            });
        }
    }

    // 8. Special Combo & Community Variants
    if (stats.totalCommits >= 800 && activeRepoCount >= 10) {
        badges.push({
            label: "💥 Unstoppable Force",
            description: "800+ commits across 10+ repositories",
        });
    } else if (stats.totalCommits >= 300 && activeRepoCount >= 5) {
        badges.push({
            label: "⚡ Hustle Mode",
            description: "300+ commits across 5+ repositories",
        });
    }

    if (followers >= 50) {
        badges.push({
            label: "📣 Community Voice",
            description: "50+ developers follow your work",
        });
    } else if (followers >= 10) {
        badges.push({
            label: "👋 Network Builder",
            description: "10+ GitHub followers",
        });
    }

    // Guarantee min 3, max 10
    for (const fallback of FALLBACK_BADGES) {
        if (badges.length >= MIN_BADGES) break;
        if (!badges.some((b) => b.label === fallback.label)) {
            badges.push(fallback);
        }
    }

    return badges.slice(0, MAX_BADGES);
}

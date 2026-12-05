import axios from "axios";
import { aggregateWrappedStats } from "../utils/stats";
import { getWrappedYear } from "../utils/year";

const API_BASE = import.meta.env.VITE_GITHUB_API || "https://api.github.com";
const GITHUB_TOKEN = import.meta.env.VITE_GITHUB_TOKEN;
const CACHE_TTL_MS = 10 * 60 * 1000;

const githubClient = axios.create({
    baseURL: API_BASE,
    headers: GITHUB_TOKEN
        ? { Authorization: `Bearer ${GITHUB_TOKEN}` }
        : undefined,
});

const searchCache = new Map();
const wrappedCache = new Map();

function readSessionCache(key) {
    try {
        const raw = sessionStorage.getItem(key);
        if (!raw) return null;
        const parsed = JSON.parse(raw);
        if (Date.now() - parsed.timestamp > CACHE_TTL_MS) {
            sessionStorage.removeItem(key);
            return null;
        }
        return parsed.data;
    } catch {
        return null;
    }
}

function writeSessionCache(key, data) {
    try {
        sessionStorage.setItem(
            key,
            JSON.stringify({ timestamp: Date.now(), data })
        );
    } catch {
        // Ignore storage quota or private-mode errors
    }
}

export function withAvatarSize(url, size = 160) {
    if (!url) return url;
    return `${url}${url.includes("?") ? "&" : "?"}s=${size}`;
}

export async function mapWithConcurrency(items, limit, worker) {
    const results = new Array(items.length);
    let cursor = 0;

    async function runWorker() {
        while (cursor < items.length) {
            const index = cursor++;
            try {
                results[index] = {
                    status: "fulfilled",
                    value: await worker(items[index], index),
                };
            } catch (reason) {
                results[index] = { status: "rejected", reason };
            }
        }
    }

    const workerCount = Math.min(limit, items.length);
    await Promise.all(Array.from({ length: workerCount }, runWorker));
    return results;
}

export function isAbortError(error) {
    return (
        axios.isCancel(error) ||
        error?.name === "AbortError" ||
        error?.name === "CanceledError" ||
        error?.code === "ERR_CANCELED"
    );
}

export function formatGitHubError(error, fallbackMessage = "Failed to fetch data.") {
    const status = error?.response?.status;
    if (status === 404) return "GitHub user not found.";
    if (status === 401) return "Invalid GitHub token. Check VITE_GITHUB_TOKEN.";
    if (status === 403 || status === 429) {
        return "GitHub API rate limit reached. Please wait a bit and try again.";
    }
    return error?.message && !status ? fallbackMessage : fallbackMessage;
}

/**
 * Fast debounced-friendly user autocomplete search with caching & request cancellation.
 */
export async function searchGitHubUsers(query, signal) {
    const trimmed = query.trim();
    if (trimmed.length < 2) return [];

    const cacheKey = trimmed.toLowerCase();
    if (searchCache.has(cacheKey)) {
        return searchCache.get(cacheKey);
    }

    const res = await githubClient.get("/search/users", {
        params: { q: trimmed, per_page: 5 },
        signal,
    });

    const items = res.data?.items || [];
    searchCache.set(cacheKey, items);
    return items;
}

/**
 * Fetches lightweight pinned user metadata (cached across focuses).
 */
export async function fetchGitHubUserSummary(username, signal) {
    const key = `summary:${username.toLowerCase()}`;
    if (searchCache.has(key)) return searchCache.get(key);

    const res = await githubClient.get(`/users/${username}`, { signal });
    const summary = {
        id: res.data.id,
        login: res.data.login,
        avatar_url: res.data.avatar_url,
    };
    searchCache.set(key, summary);
    return summary;
}

const WRAPPED_GRAPHQL_QUERY = `
query UserWrapped(
  $login: String!
  $from: DateTime!
  $to: DateTime!
  $prsOpenedQuery: String!
  $prsMergedQuery: String!
  $issuesOpenedQuery: String!
  $issuesClosedQuery: String!
) {
  user(login: $login) {
    login
    name
    avatarUrl
    createdAt
    followers {
      totalCount
    }
    contributionsCollection(from: $from, to: $to) {
      totalCommitContributions
      commitContributionsByRepository(maxRepositories: 100) {
        repository {
          name
        }
        contributions {
          totalCount
        }
      }
      contributionCalendar {
        weeks {
          contributionDays {
            date
            contributionCount
          }
        }
      }
    }
    repositories(
      first: 100
      ownerAffiliations: OWNER
      orderBy: { field: PUSHED_AT, direction: DESC }
    ) {
      nodes {
        name
        createdAt
        stargazerCount
        languages(first: 10, orderBy: { field: SIZE, direction: DESC }) {
          edges {
            size
            node {
              name
            }
          }
        }
      }
    }
  }
  prsOpened: search(query: $prsOpenedQuery, type: ISSUE, first: 1) {
    issueCount
  }
  prsMerged: search(query: $prsMergedQuery, type: ISSUE, first: 1) {
    issueCount
  }
  issuesOpened: search(query: $issuesOpenedQuery, type: ISSUE, first: 1) {
    issueCount
  }
  issuesClosed: search(query: $issuesClosedQuery, type: ISSUE, first: 1) {
    issueCount
  }
}
`;

async function fetchWrappedGraphQL(username, year, signal) {
    const from = `${year}-01-01T00:00:00Z`;
    const to = `${year}-12-31T23:59:59Z`;
    const range = `${year}-01-01..${year}-12-31`;

    const res = await githubClient.post(
        "/graphql",
        {
            query: WRAPPED_GRAPHQL_QUERY,
            variables: {
                login: username,
                from,
                to,
                prsOpenedQuery: `author:${username} type:pr created:${range}`,
                prsMergedQuery: `author:${username} type:pr is:merged merged:${range}`,
                issuesOpenedQuery: `author:${username} type:issue created:${range}`,
                issuesClosedQuery: `author:${username} type:issue is:closed closed:${range}`,
            },
        },
        { signal }
    );

    if (res.data?.errors?.length) {
        const notFound = res.data.errors.some((e) => e.type === "NOT_FOUND");
        if (notFound) {
            const err = new Error("GitHub user not found.");
            err.response = { status: 404 };
            throw err;
        }
        throw new Error(res.data.errors[0].message || "GraphQL error");
    }

    const userNode = res.data?.data?.user;
    if (!userNode) {
        const err = new Error("GitHub user not found.");
        err.response = { status: 404 };
        throw err;
    }

    const repos = userNode.repositories?.nodes || [];
    const languageUsage = {};
    for (const repo of repos) {
        for (const edge of repo.languages?.edges || []) {
            const langName = edge.node?.name;
            if (langName) {
                languageUsage[langName] = (languageUsage[langName] || 0) + edge.size;
            }
        }
    }

    const repoCommitCounts = {};
    for (const item of userNode.contributionsCollection?.commitContributionsByRepository || []) {
        const repoName = item.repository?.name;
        const count = item.contributions?.totalCount || 0;
        if (repoName && count > 0) {
            repoCommitCounts[repoName] = (repoCommitCounts[repoName] || 0) + count;
        }
    }

    const monthlyActivity = Array(12).fill(0);
    for (const week of userNode.contributionsCollection?.contributionCalendar?.weeks || []) {
        for (const day of week.contributionDays || []) {
            if (!day.date || !day.contributionCount) continue;
            const month = new Date(day.date).getUTCMonth();
            monthlyActivity[month] += day.contributionCount;
        }
    }

    const stats = aggregateWrappedStats({
        repos,
        languageUsage,
        repoCommitCounts,
        monthlyActivity,
        prsOpened: res.data.data.prsOpened?.issueCount || 0,
        prsMerged: res.data.data.prsMerged?.issueCount || 0,
        issuesOpened: res.data.data.issuesOpened?.issueCount || 0,
        issuesClosed: res.data.data.issuesClosed?.issueCount || 0,
        year,
        totalCommitsOverride:
            userNode.contributionsCollection?.totalCommitContributions ?? null,
    });

    const userData = {
        login: userNode.login,
        name: userNode.name,
        avatar_url: userNode.avatarUrl,
        created_at: userNode.createdAt,
        followers: userNode.followers?.totalCount ?? 0,
        total_repo_stars: stats.totalRepoStars,
    };

    return { userData, stats };
}

async function fetchPrIssueCountsRest(username, year, signal) {
    const range = `${year}-01-01..${year}-12-31`;
    const queries = [
        `author:${username} type:pr created:${range}`,
        `author:${username} type:pr is:merged merged:${range}`,
        `author:${username} type:issue created:${range}`,
        `author:${username} type:issue is:closed closed:${range}`,
    ];

    const results = await Promise.allSettled(
        queries.map((q) =>
            githubClient.get("/search/issues", {
                params: { q, per_page: 1 },
                signal,
            })
        )
    );

    const extractCount = (result) =>
        result.status === "fulfilled" ? result.value.data?.total_count || 0 : 0;

    return {
        prsOpened: extractCount(results[0]),
        prsMerged: extractCount(results[1]),
        issuesOpened: extractCount(results[2]),
        issuesClosed: extractCount(results[3]),
    };
}

async function fetchWrappedRest(username, year, signal) {
    const [userRes, repoRes, prIssueCounts] = await Promise.all([
        githubClient.get(`/users/${username}`, { signal }),
        githubClient.get(`/users/${username}/repos`, {
            params: { per_page: 100, sort: "pushed", direction: "desc" },
            signal,
        }),
        fetchPrIssueCountsRest(username, year, signal),
    ]);

    const repos = Array.isArray(repoRes.data) ? repoRes.data : [];
    const languageRepos = repos.filter((r) => r.size > 0 && r.language);
    const activeCandidateRepos = repos.filter(
        (r) =>
            r.size > 0 &&
            (!r.pushed_at || new Date(r.pushed_at).getUTCFullYear() >= year)
    );

    const [langResults, commitResults] = await Promise.all([
        mapWithConcurrency(languageRepos, 10, (repo) =>
            githubClient.get(repo.languages_url, { signal })
        ),
        mapWithConcurrency(activeCandidateRepos, 10, (repo) =>
            githubClient.get(`/repos/${repo.full_name}/commits`, {
                params: {
                    author: username,
                    per_page: 100,
                    since: `${year}-01-01T00:00:00Z`,
                    until: `${year}-12-31T23:59:59Z`,
                },
                signal,
            })
        ),
    ]);

    const languageUsage = {};
    for (const res of langResults) {
        if (res.status !== "fulfilled") continue;
        Object.entries(res.value.data || {}).forEach(([lang, bytes]) => {
            languageUsage[lang] = (languageUsage[lang] || 0) + bytes;
        });
    }

    const repoCommitCounts = {};
    const monthlyActivity = Array(12).fill(0);
    commitResults.forEach((res, idx) => {
        if (res.status !== "fulfilled" || !Array.isArray(res.value.data)) return;
        const repoName = activeCandidateRepos[idx].name;
        for (const commit of res.value.data) {
            const dateStr = commit.commit?.author?.date;
            if (!dateStr) continue;
            const date = new Date(dateStr);
            if (date.getUTCFullYear() === year) {
                repoCommitCounts[repoName] = (repoCommitCounts[repoName] || 0) + 1;
                monthlyActivity[date.getUTCMonth()]++;
            }
        }
    });

    const stats = aggregateWrappedStats({
        repos,
        languageUsage,
        repoCommitCounts,
        monthlyActivity,
        ...prIssueCounts,
        year,
    });

    const userData = {
        ...userRes.data,
        followers: userRes.data?.followers ?? 0,
        total_repo_stars: stats.totalRepoStars,
    };

    return { userData, stats };
}

/**
 * Fetches the full GitHub Wrapped payload for the active wrapped year using:
 * 1) Memory/session cache
 * 2) Single-request GraphQL fast-path (when token is present)
 * 3) Pruned & batched REST fallback
 */
export async function fetchUserWrapped(username, { signal } = {}) {
    const year = getWrappedYear();
    const cleanName = username.trim();
    const cacheKey = `${cleanName.toLowerCase()}:${year}`;

    if (wrappedCache.has(cacheKey)) {
        return wrappedCache.get(cacheKey);
    }

    const sessionHit = readSessionCache(`gh_wrapped:${cacheKey}`);
    if (sessionHit) {
        wrappedCache.set(cacheKey, sessionHit);
        return sessionHit;
    }

    let payload;
    if (GITHUB_TOKEN) {
        try {
            payload = await fetchWrappedGraphQL(cleanName, year, signal);
        } catch (err) {
            if (isAbortError(err) || err?.response?.status === 404) {
                throw err;
            }
            payload = await fetchWrappedRest(cleanName, year, signal);
        }
    } else {
        payload = await fetchWrappedRest(cleanName, year, signal);
    }

    wrappedCache.set(cacheKey, payload);
    writeSessionCache(`gh_wrapped:${cacheKey}`, payload);
    return payload;
}

import {
    aggregateWrappedStats,
    calculateAchievements,
} from "../../src/utils/stats.js";
import { getWrappedYear } from "../../src/utils/year.js";

const GITHUB_API = "https://api.github.com";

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

function getToken() {
    return process.env.GITHUB_TOKEN || process.env.VITE_GITHUB_TOKEN || "";
}

export function hasGitHubToken() {
    return Boolean(getToken());
}

export async function fetchWrappedData(username, year = getWrappedYear()) {
    const token = getToken();
    if (!token) {
        const error = new Error("No GitHub token configured for wrapped stats");
        error.code = "NO_TOKEN";
        throw error;
    }

    const from = `${year}-01-01T00:00:00Z`;
    const to = `${year}-12-31T23:59:59Z`;
    const range = `${year}-01-01..${year}-12-31`;

    const res = await fetch(`${GITHUB_API}/graphql`, {
        method: "POST",
        headers: {
            Authorization: `Bearer ${token}`,
            "Content-Type": "application/json",
            Accept: "application/json",
            "User-Agent": "github-wrapper-og-image",
        },
        body: JSON.stringify({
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
        }),
        signal: AbortSignal.timeout(8500),
    });

    if (!res.ok) {
        throw new Error(`GitHub GraphQL failed: ${res.status}`);
    }

    const json = await res.json();

    if (json.errors?.length) {
        const notFound = json.errors.some((error) => error.type === "NOT_FOUND");
        if (notFound) {
            const error = new Error("GitHub user not found");
            error.code = "NOT_FOUND";
            throw error;
        }
        throw new Error(json.errors[0].message || "GraphQL error");
    }

    const userNode = json.data?.user;
    if (!userNode) {
        const error = new Error("GitHub user not found");
        error.code = "NOT_FOUND";
        throw error;
    }

    const repos = userNode.repositories?.nodes || [];
    const languageUsage = {};
    for (const repo of repos) {
        for (const edge of repo.languages?.edges || []) {
            const langName = edge.node?.name;
            if (langName) {
                languageUsage[langName] =
                    (languageUsage[langName] || 0) + edge.size;
            }
        }
    }

    const repoCommitCounts = {};
    for (const item of
        userNode.contributionsCollection?.commitContributionsByRepository || []) {
        const repoName = item.repository?.name;
        const count = item.contributions?.totalCount || 0;
        if (repoName && count > 0) {
            repoCommitCounts[repoName] =
                (repoCommitCounts[repoName] || 0) + count;
        }
    }

    const monthlyActivity = Array(12).fill(0);
    for (const week of
        userNode.contributionsCollection?.contributionCalendar?.weeks || []) {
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
        prsOpened: json.data.prsOpened?.issueCount || 0,
        prsMerged: json.data.prsMerged?.issueCount || 0,
        issuesOpened: json.data.issuesOpened?.issueCount || 0,
        issuesClosed: json.data.issuesClosed?.issueCount || 0,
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

    return {
        userData,
        stats,
        achievements: calculateAchievements(stats, userData),
    };
}

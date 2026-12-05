import { getWrappedYear } from "../../src/utils/year.js";

const GITHUB_API = "https://api.github.com";
const USERNAME_RE = /^[a-zA-Z0-9](?:[a-zA-Z0-9-]{0,37}[a-zA-Z0-9])?$/;
const USER_CACHE_TTL_MS = 10 * 60 * 1000;
const USER_CACHE_MAX = 100;

const META_KEYS = [
    "description",
    "og:site_name",
    "og:type",
    "og:title",
    "og:description",
    "og:url",
    "og:image",
    "og:image:type",
    "og:image:width",
    "og:image:height",
    "og:image:alt",
    "profile:username",
    "twitter:card",
    "twitter:title",
    "twitter:description",
    "twitter:image",
    "twitter:image:alt",
];

const userCache = new Map();

const escapeHtml = (value) =>
    String(value ?? "")
        .replace(/&/g, "&amp;")
        .replace(/</g, "&lt;")
        .replace(/>/g, "&gt;")
        .replace(/"/g, "&quot;")
        .replace(/'/g, "&#39;");

const cleanText = (value, maxLength) => {
    const text = String(value ?? "")
        .replace(/<[^>]*>/g, "")
        .replace(/\s+/g, " ")
        .trim();
    const characters = Array.from(text);
    if (characters.length <= maxLength) return text;
    return `${characters.slice(0, maxLength - 1).join("").trimEnd()}…`;
};

const compactNumber = (value) =>
    new Intl.NumberFormat("en-US", {
        notation: "compact",
        maximumFractionDigits: 1,
    }).format(Number(value) || 0);

function githubHeaders() {
    const token =
        Netlify.env.get("GITHUB_TOKEN") || Netlify.env.get("VITE_GITHUB_TOKEN");

    return {
        Accept: "application/vnd.github+json",
        "User-Agent": "github-wrapper-og",
        "X-GitHub-Api-Version": "2022-11-28",
        ...(token ? { Authorization: `Bearer ${token}` } : {}),
    };
}

async function getGitHubUser(username) {
    const key = username.toLowerCase();
    const cached = userCache.get(key);
    if (cached && cached.expiresAt > Date.now()) return cached.user;

    try {
        const res = await fetch(
            `${GITHUB_API}/users/${encodeURIComponent(username)}`,
            {
                headers: githubHeaders(),
                signal: AbortSignal.timeout(3000),
            }
        );
        if (!res.ok) return null;

        const user = await res.json();

        if (userCache.size >= USER_CACHE_MAX) {
            userCache.delete(userCache.keys().next().value);
        }
        userCache.set(key, {
            user,
            expiresAt: Date.now() + USER_CACHE_TTL_MS,
        });

        return user;
    } catch {
        return null;
    }
}

function buildHead({ user, origin, year }) {
    const login = user.login || user.username;
    const name = cleanText(user.name || login, 50);
    const displayName =
        name && name.toLowerCase() !== login.toLowerCase()
            ? `${name} (@${login})`
            : login;
    const title = `${displayName} · GitHub Wrapped ${year}`;
    const description = cleanText(
        `${name || login}'s ${year} GitHub Wrapped — ${compactNumber(
            user.followers
        )} followers and ${compactNumber(
            user.public_repos
        )} public repos. Commits, stars, languages and achievements, beautifully wrapped.`,
        200
    );
    const shareUrl = `${origin}/share/${encodeURIComponent(login)}`;
    const imageUrl = `${origin}/og/${encodeURIComponent(login)}.png`;
    const imageAlt = `${displayName} — GitHub Wrapped ${year}`;

    const person = {
        "@context": "https://schema.org",
        "@type": "Person",
        name: user.name || login,
        alternateName: login,
        url: user.html_url || `https://github.com/${login}`,
        image: user.avatar_url || undefined,
        description: user.bio || undefined,
    };
    const jsonLd = JSON.stringify(person).replace(/</g, "\\u003c");

    const meta = (attr, key, content) =>
        `<meta ${attr}="${key}" content="${escapeHtml(content)}" />`;

    return [
        `<title>${escapeHtml(title)}</title>`,
        meta("name", "description", description),
        `<link rel="canonical" href="${escapeHtml(shareUrl)}" />`,
        meta("property", "og:type", "profile"),
        meta("property", "og:site_name", "Github Wrapper"),
        meta("property", "og:title", title),
        meta("property", "og:description", description),
        meta("property", "og:url", shareUrl),
        meta("property", "og:image", imageUrl),
        meta("property", "og:image:type", "image/png"),
        meta("property", "og:image:width", "1200"),
        meta("property", "og:image:height", "630"),
        meta("property", "og:image:alt", imageAlt),
        meta("property", "profile:username", login),
        meta("name", "twitter:card", "summary_large_image"),
        meta("name", "twitter:title", title),
        meta("name", "twitter:description", description),
        meta("name", "twitter:image", imageUrl),
        meta("name", "twitter:image:alt", imageAlt),
        `<script type="application/ld+json">${jsonLd}</script>`,
    ].join("\n     ");
}

function injectHead(html, headMarkup) {
    let output = html;

    output = output.replace(/<title\b[^>]*>[\s\S]*?<\/title>/gi, "");
    output = output.replace(
        /<link\b[^>]*\brel=["']canonical["'][^>]*>/gi,
        ""
    );

    for (const key of META_KEYS) {
        const escapedKey = key.replace(/[.*+?^${}()|[\]\\]/g, "\\$&");
        output = output.replace(
            new RegExp(
                `<meta\\b[^>]*?(?:property|name)=["']${escapedKey}["'][^>]*>`,
                "gi"
            ),
            ""
        );
    }

    return output.replace(/<\/head>/i, `${headMarkup}\n</head>`);
}

export default async (request, context) => {
    const url = new URL(request.url);
    const match = url.pathname.match(/^\/share\/([^/]+)\/?$/);

    let username = "";
    if (match) {
        try {
            username = decodeURIComponent(match[1]).trim();
        } catch {
            username = "";
        }
    }

    if (!USERNAME_RE.test(username)) return context.next();

    const [response, user] = await Promise.all([
        context.next(),
        getGitHubUser(username),
    ]);
    const contentType = response.headers.get("content-type") || "";

    if (!response.ok || !contentType.includes("text/html")) {
        return response;
    }

    if (!user || !user.login) return response;

    const html = await response.text();
    const year = getWrappedYear();
    const transformed = injectHead(
        html,
        buildHead({ user, origin: url.origin, year })
    );

    const headers = new Headers(response.headers);
    headers.delete("content-length");
    headers.delete("content-encoding");
    headers.delete("etag");
    headers.delete("last-modified");
    headers.set("content-type", "text/html; charset=utf-8");
    headers.set("cache-control", "public, max-age=0, must-revalidate");
    headers.set(
        "netlify-cdn-cache-control",
        "public, s-maxage=3600, stale-while-revalidate=86400"
    );

    return new Response(transformed, {
        status: 200,
        headers,
    });
};

export const config = {
    path: "/share/*",
    cache: "manual",
};

import satori from "satori";
import { initWasm, Resvg } from "@resvg/resvg-wasm";

const GITHUB_API = "https://api.github.com";
const GITHUB_OG = "https://opengraph.githubassets.com/1";
const USERNAME_RE = /^[a-zA-Z0-9](?:[a-zA-Z0-9-]{0,37}[a-zA-Z0-9])?$/;
const IMAGE_CACHE_TTL_MS = 15 * 60 * 1000;
const IMAGE_CACHE_MAX = 60;

const imageCache = new Map();
const fontCache = new Map();
let wasmPromise = null;

const el = (type, style, ...children) => {
    const flatChildren = children
        .flat(Infinity)
        .filter((child) => child !== null && child !== undefined && child !== false);

    return {
        type,
        props: {
            style,
            children: flatChildren.length === 1 ? flatChildren[0] : flatChildren,
        },
    };
};

const EMOJI_RE = /[\p{Extended_Pictographic}\p{Emoji_Modifier}\uFE0F\u200D]/gu;
const UNSUPPORTED_SCRIPT_RE = /[^\p{Script=Latin}\p{N}\p{P}\p{Z}\p{S}]/gu;

function escapeText(value, maxLength) {
    const characters = Array.from(
        String(value ?? "")
            .replace(/<[^>]*>/g, "")
            .replace(EMOJI_RE, "")
            .replace(UNSUPPORTED_SCRIPT_RE, "")
            .replace(/[\u3000-\u303F\uFF00-\uFFEF]/g, "")
            .replace(/\s*[（(]\s*[)）]\s*/g, " ")
            .replace(/\s+/g, " ")
            .replace(/^[\s\-–—·|,;:]+|[\s\-–—·|,;:]+$/g, "")
            .trim()
    );

    if (characters.length <= maxLength) return characters.join("");
    return `${characters.slice(0, maxLength - 1).join("").trimEnd()}…`;
}

function compactNumber(value) {
    return new Intl.NumberFormat("en-US", {
        notation: "compact",
        maximumFractionDigits: 1,
    }).format(Number(value) || 0);
}

function getOrigin(event) {
    const host = event.headers.host || event.headers["x-forwarded-host"];

    if (host) {
        const isLocal = /^(localhost|127\.0\.0\.1|\[::1\])(:\d+)?$/i.test(host);
        const proto =
            event.headers["x-forwarded-proto"] || (isLocal ? "http" : "https");
        return `${proto}://${host}`;
    }

    const envOrigin =
        process.env.DEPLOY_PRIME_URL ||
        process.env.URL ||
        (process.env.NODE_ENV === "development" ? process.env.VITE_DEV_ORIGIN : "");

    if (envOrigin) return envOrigin.replace(/\/$/, "");

    return "https://git-wrapper.netlify.app";
}

function githubHeaders() {
    const token = process.env.GITHUB_TOKEN || process.env.VITE_GITHUB_TOKEN;
    return {
        Accept: "application/vnd.github+json",
        "User-Agent": "github-wrapper-og-image",
        "X-GitHub-Api-Version": "2022-11-28",
        ...(token ? { Authorization: `Bearer ${token}` } : {}),
    };
}

async function fetchJson(url) {
    const res = await fetch(url, {
        headers: githubHeaders(),
        signal: AbortSignal.timeout(6000),
    });
    if (!res.ok) throw new Error(`GitHub request failed: ${res.status}`);
    return res.json();
}

function getTopLanguage(repos) {
    const usage = new Map();
    for (const repo of repos) {
        if (!repo || repo.fork || !repo.language) continue;
        usage.set(repo.language, (usage.get(repo.language) || 0) + (repo.size || 1));
    }

    let top = null;
    let topSize = -1;
    for (const [language, size] of usage) {
        if (size > topSize) {
            top = language;
            topSize = size;
        }
    }
    return top;
}

async function getProfile(username) {
    const [user, repos] = await Promise.all([
        fetchJson(`${GITHUB_API}/users/${encodeURIComponent(username)}`),
        fetchJson(
            `${GITHUB_API}/users/${encodeURIComponent(username)}/repos?per_page=100&sort=pushed`
        ).catch(() => []),
    ]);

    return {
        login: user.login || username,
        name: user.name || "",
        bio: user.bio || "",
        avatarUrl: user.avatar_url || "",
        followers: user.followers || 0,
        publicRepos: user.public_repos || 0,
        joinedYear: user.created_at
            ? new Date(user.created_at).getUTCFullYear()
            : null,
        topLanguage: getTopLanguage(Array.isArray(repos) ? repos : []),
    };
}

async function getAvatarDataUrl(avatarUrl) {
    if (!avatarUrl) return null;

    const url = `${avatarUrl}${avatarUrl.includes("?") ? "&" : "?"}s=320`;
    const res = await fetch(url, {
        headers: { "User-Agent": "github-wrapper-og-image" },
        signal: AbortSignal.timeout(6000),
    });
    if (!res.ok) return null;

    const contentType = res.headers.get("content-type") || "image/png";
    const buffer = Buffer.from(await res.arrayBuffer());
    return `data:${contentType};base64,${buffer.toString("base64")}`;
}

async function getFonts(origin) {
    if (!fontCache.has(origin)) {
        const promise = Promise.all(
            [
                ["General Sans", "GeneralSans-Regular.otf", 400],
                ["General Sans", "GeneralSans-Medium.otf", 500],
                ["General Sans", "GeneralSans-Bold.otf", 700],
                ["Clash Grotesk", "ClashGrotesk-Bold.otf", 700],
            ].map(async ([name, file, weight]) => {
                const res = await fetch(`${origin}/fonts/og/${file}`, {
                    signal: AbortSignal.timeout(6000),
                });
                if (!res.ok) throw new Error(`Font ${file} failed: ${res.status}`);
                return {
                    name,
                    weight,
                    style: "normal",
                    data: await res.arrayBuffer(),
                };
            })
        ).catch((err) => {
            fontCache.delete(origin);
            throw err;
        });

        fontCache.set(origin, promise);
    }

    return fontCache.get(origin);
}

function statTile(label, value) {
    const text = String(value);
    const fontSize = text.length > 14 ? 20 : text.length > 10 ? 26 : 34;

    return el(
        "div",
        {
            display: "flex",
            flexDirection: "column",
            flex: 1,
            padding: "18px 22px",
            borderRadius: "16px",
            border: "1px solid rgba(255,255,255,0.09)",
            backgroundColor: "rgba(255,255,255,0.045)",
        },
        el(
            "div",
            {
                display: "flex",
                fontFamily: "Clash Grotesk",
                fontWeight: 700,
                fontSize,
                lineHeight: 1.1,
                color: "#fafafa",
            },
            text
        ),
        el(
            "div",
            {
                display: "flex",
                marginTop: 6,
                fontFamily: "General Sans",
                fontSize: 13,
                fontWeight: 500,
                letterSpacing: 1.4,
                textTransform: "uppercase",
                color: "#8f8f8f",
            },
            label
        )
    );
}

function buildCard({ profile, avatarDataUrl, year }) {
    const name = escapeText(profile.name || profile.login, 46) || profile.login;
    const bio = escapeText(profile.bio, 110);
    const handle = `@${profile.login}`;
    const initial = (name || profile.login).charAt(0).toUpperCase() || "G";

    const avatar = avatarDataUrl
        ? {
              type: "img",
              props: {
                  src: avatarDataUrl,
                  width: 188,
                  height: 188,
                  style: {
                      width: "188px",
                      height: "188px",
                      borderRadius: "94px",
                      objectFit: "cover",
                  },
              },
          }
        : el(
              "div",
              {
                  display: "flex",
                  alignItems: "center",
                  justifyContent: "center",
                  width: "188px",
                  height: "188px",
                  borderRadius: "94px",
                  backgroundImage:
                      "linear-gradient(135deg, #fb923c 0%, #c2410c 100%)",
                  fontFamily: "Clash Grotesk",
                  fontWeight: 700,
                  fontSize: 76,
                  color: "#ffffff",
              },
              initial
          );

    const avatarRing = el(
        "div",
        {
            display: "flex",
            alignItems: "center",
            justifyContent: "center",
            padding: "7px",
            borderRadius: "110px",
            border: "2px solid rgba(249,115,22,0.55)",
            backgroundColor: "rgba(249,115,22,0.08)",
        },
        avatar
    );

    const textBlock = el(
        "div",
        {
            display: "flex",
            flexDirection: "column",
            flex: 1,
            minWidth: 0,
            marginLeft: "44px",
        },
        el(
            "div",
            {
                display: "flex",
                fontFamily: "Clash Grotesk",
                fontWeight: 700,
                fontSize: 56,
                lineHeight: 1.05,
                letterSpacing: -1,
                color: "#fafafa",
                lineClamp: 2,
            },
            name
        ),
        el(
            "div",
            {
                display: "flex",
                alignItems: "center",
                marginTop: 12,
            },
            el(
                "div",
                {
                    display: "flex",
                    fontFamily: "General Sans",
                    fontSize: 28,
                    fontWeight: 500,
                    color: "#fb923c",
                },
                handle
            ),
            profile.joinedYear
                ? el(
                      "div",
                      {
                          display: "flex",
                          marginLeft: 14,
                          fontFamily: "General Sans",
                          fontSize: 20,
                          color: "#8f8f8f",
                      },
                      `· Joined ${profile.joinedYear}`
                  )
                : null
        ),
        bio
            ? el(
                  "div",
                  {
                      display: "flex",
                      marginTop: 14,
                      fontFamily: "General Sans",
                      fontSize: 21,
                      lineHeight: 1.4,
                      color: "#b8b8b8",
                      lineClamp: 2,
                  },
                  bio
              )
            : null
    );

    return el(
        "div",
        {
            display: "flex",
            flexDirection: "column",
            width: "1200px",
            height: "630px",
            position: "relative",
            overflow: "hidden",
            backgroundImage:
                "linear-gradient(135deg, #080809 0%, #101012 52%, #1b120b 100%)",
            fontFamily: "General Sans",
            color: "#fafafa",
        },
        el("div", {
            display: "flex",
            position: "absolute",
            top: 0,
            left: 0,
            right: 0,
            height: "6px",
            backgroundImage:
                "linear-gradient(90deg, #f97316 0%, #fb923c 45%, rgba(251,146,60,0) 100%)",
        }),
        el("div", {
            display: "flex",
            position: "absolute",
            top: "-260px",
            right: "-180px",
            width: "720px",
            height: "720px",
            borderRadius: "360px",
            backgroundImage:
                "radial-gradient(circle, rgba(249,115,22,0.20) 0%, rgba(249,115,22,0) 68%)",
        }),
        el("div", {
            display: "flex",
            position: "absolute",
            top: "-150px",
            right: "-120px",
            width: "440px",
            height: "440px",
            borderRadius: "220px",
            border: "1px solid rgba(249,115,22,0.16)",
        }),
        el(
            "div",
            {
                display: "flex",
                flexDirection: "column",
                justifyContent: "space-between",
                width: "100%",
                height: "100%",
                padding: "54px 64px 48px",
                boxSizing: "border-box",
            },
            el(
                "div",
                {
                    display: "flex",
                    alignItems: "center",
                    justifyContent: "space-between",
                    width: "100%",
                },
                el(
                    "div",
                    { display: "flex", alignItems: "center" },
                    el(
                        "div",
                        {
                            display: "flex",
                            alignItems: "center",
                            justifyContent: "center",
                            width: "38px",
                            height: "38px",
                            borderRadius: "11px",
                            backgroundColor: "#f97316",
                            color: "#0a0a0a",
                            fontFamily: "Clash Grotesk",
                            fontWeight: 700,
                            fontSize: 21,
                        },
                        "G"
                    ),
                    el(
                        "div",
                        {
                            display: "flex",
                            marginLeft: "13px",
                            fontFamily: "Clash Grotesk",
                            fontWeight: 700,
                            fontSize: 24,
                            letterSpacing: 1.4,
                            color: "#fafafa",
                        },
                        "GITHUB WRAPPER"
                    )
                ),
                el(
                    "div",
                    {
                        display: "flex",
                        padding: "10px 18px",
                        borderRadius: "999px",
                        border: "1px solid rgba(249,115,22,0.42)",
                        backgroundColor: "rgba(249,115,22,0.10)",
                        color: "#fdba74",
                        fontSize: 15,
                        fontWeight: 600,
                        letterSpacing: 2.2,
                    },
                    `WRAPPED · ${year}`
                )
            ),
            el(
                "div",
                {
                    display: "flex",
                    alignItems: "center",
                    width: "100%",
                },
                avatarRing,
                textBlock
            ),
            el(
                "div",
                {
                    display: "flex",
                    width: "100%",
                    gap: "16px",
                },
                statTile("Followers", compactNumber(profile.followers)),
                statTile("Public repos", compactNumber(profile.publicRepos)),
                statTile("Top language", profile.topLanguage || "N/A")
            ),
            el(
                "div",
                {
                    display: "flex",
                    alignItems: "center",
                    justifyContent: "space-between",
                    width: "100%",
                    fontSize: 16,
                    color: "#747474",
                },
                el("div", { display: "flex" }, `github.com/${profile.login}`),
                el(
                    "div",
                    { display: "flex", color: "#9a9a9a" },
                    "git-wrapper.netlify.app"
                )
            )
        )
    );
}

async function ensureWasm(origin) {
    if (!wasmPromise) {
        wasmPromise = (async () => {
            const res = await fetch(`${origin}/fonts/og/resvg.wasm`, {
                signal: AbortSignal.timeout(15000),
            });
            if (!res.ok) {
                throw new Error(`resvg wasm failed: ${res.status}`);
            }
            await initWasm(await res.arrayBuffer());
        })().catch((err) => {
            wasmPromise = null;
            throw err;
        });
    }

    return wasmPromise;
}

async function renderPng(profile, origin, year) {
    const [fonts, avatarDataUrl] = await Promise.all([
        getFonts(origin),
        getAvatarDataUrl(profile.avatarUrl).catch(() => null),
    ]);

    await ensureWasm(origin);

    const svg = await satori(
        buildCard({ profile, avatarDataUrl, year }),
        {
            width: 1200,
            height: 630,
            fonts,
        }
    );

    return Buffer.from(
        new Resvg(svg, { fitTo: { mode: "width", value: 1200 } })
            .render()
            .asPng()
    );
}

function pngResponse(body, source = "wrapped") {
    return {
        statusCode: 200,
        isBase64Encoded: true,
        headers: {
            "Content-Type": "image/png",
            "Cache-Control": "public, max-age=0, must-revalidate",
            "Netlify-CDN-Cache-Control":
                "public, s-maxage=86400, stale-while-revalidate=604800",
            "X-OG-Source": source,
        },
        body: Buffer.from(body).toString("base64"),
    };
}

function redirectToDefault() {
    return {
        statusCode: 302,
        headers: {
            Location: "/preview.png",
            "Cache-Control": "public, max-age=60",
        },
    };
}

async function fetchGitHubCard(username) {
    try {
        const res = await fetch(`${GITHUB_OG}/${encodeURIComponent(username)}`, {
            headers: { "User-Agent": "github-wrapper-og-image" },
            signal: AbortSignal.timeout(6000),
        });
        if (!res.ok) return null;
        return Buffer.from(await res.arrayBuffer());
    } catch {
        return null;
    }
}

export const handler = async (event) => {
    const rawUsername =
        event.queryStringParameters?.username ||
        new URL(
            event.rawUrl ||
                `https://git-wrapper.netlify.app${event.path || "/og/preview.png"}`
        ).pathname
            .replace(/^\/og\//, "")
            .replace(/\.png$/i, "");

    const username = String(rawUsername || "").trim();

    if (!USERNAME_RE.test(username)) return redirectToDefault();

    const cacheKey = username.toLowerCase();
    const cached = imageCache.get(cacheKey);
    if (cached && cached.expiresAt > Date.now()) {
        return pngResponse(cached.body, "wrapped-cache");
    }

    const origin = getOrigin(event);
    const year = new Date().getFullYear();

    try {
        const profile = await getProfile(username);
        const png = await renderPng(profile, origin, year);

        if (imageCache.size >= IMAGE_CACHE_MAX) {
            imageCache.delete(imageCache.keys().next().value);
        }
        imageCache.set(cacheKey, {
            body: png,
            expiresAt: Date.now() + IMAGE_CACHE_TTL_MS,
        });

        return pngResponse(png);
    } catch (error) {
        console.error("OG image generation failed", error);

        const fallback = await fetchGitHubCard(username);
        if (fallback) return pngResponse(fallback, "github-fallback");

        return redirectToDefault();
    }
};

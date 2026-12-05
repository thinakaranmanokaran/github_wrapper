import satori from "satori";
import { initWasm, Resvg } from "@resvg/resvg-wasm";
import { fetchWrappedData } from "../lib/github-wrapped.js";
import { buildCard } from "../lib/og-card.js";
import { getWrappedYear } from "../../src/utils/year.js";

const GITHUB_OG = "https://opengraph.githubassets.com/1";
const USERNAME_RE = /^[a-zA-Z0-9](?:[a-zA-Z0-9-]{0,37}[a-zA-Z0-9])?$/;
const IMAGE_CACHE_TTL_MS = 15 * 60 * 1000;
const IMAGE_CACHE_MAX = 60;

const FONT_FILES = [
    ["GeneralSans", "GeneralSans-Regular.otf", 400],
    ["GeneralSans", "GeneralSans-Medium.otf", 500],
    ["GeneralSans", "GeneralSans-Semibold.otf", 600],
    ["GeneralSans", "GeneralSans-Bold.otf", 700],
    ["Clash", "ClashGrotesk-Semibold.otf", 600],
    ["Clash", "ClashGrotesk-Bold.otf", 700],
];

const ASSET_PATHS = {
    logo: "/fonts/og/logo.png",
    trophy: "/fonts/og/icons/trophy.png",
    projects: "/fonts/og/icons/projects.png",
    fire: "/fonts/og/icons/fire.png",
    no1: "/fonts/og/icons/no1.png",
    medal: "/fonts/og/icons/medal.png",
    ball: "/fonts/og/icons/ball.png",
};

const imageCache = new Map();
const fontCache = new Map();
const assetCache = new Map();
let wasmPromise = null;

function getOrigin(event) {
    const host = event.headers.host || event.headers["x-forwarded-host"];

    if (host) {
        const isLocal = /^(localhost|127\.0\.0\.1|\[::1\])(:\d+)?$/i.test(host);
        const proto =
            event.headers["x-forwarded-proto"] || (isLocal ? "http" : "https");
        return `${proto}://${host}`;
    }

    const envOrigin = process.env.DEPLOY_PRIME_URL || process.env.URL;
    if (envOrigin) return envOrigin.replace(/\/$/, "");

    return "https://git-wrapper.netlify.app";
}

async function fetchDataUrl(url, label, timeout = 7000) {
    const res = await fetch(url, {
        headers: { "User-Agent": "github-wrapper-og-image" },
        signal: AbortSignal.timeout(timeout),
    });

    if (!res.ok) {
        throw new Error(`${label} failed: ${res.status}`);
    }

    const contentType = res.headers.get("content-type") || "";
    if (!contentType.startsWith("image/")) {
        throw new Error(`${label} returned ${contentType || "unknown"}`);
    }

    const buffer = Buffer.from(await res.arrayBuffer());
    return `data:${contentType};base64,${buffer.toString("base64")}`;
}

async function getFonts(origin) {
    if (!fontCache.has(origin)) {
        const promise = Promise.all(
            FONT_FILES.map(async ([name, file, weight]) => {
                const res = await fetch(`${origin}/fonts/og/${file}`, {
                    signal: AbortSignal.timeout(7000),
                });
                if (!res.ok) {
                    throw new Error(`Font ${file} failed: ${res.status}`);
                }
                return {
                    name,
                    weight,
                    style: "normal",
                    data: await res.arrayBuffer(),
                };
            })
        ).catch((error) => {
            fontCache.delete(origin);
            throw error;
        });

        fontCache.set(origin, promise);
    }

    return fontCache.get(origin);
}

async function getAssets(origin) {
    if (!assetCache.has(origin)) {
        const promise = Promise.all(
            Object.entries(ASSET_PATHS).map(async ([key, path]) => [
                key,
                await fetchDataUrl(`${origin}${path}`, `Asset ${key}`),
            ])
        )
            .then((entries) => Object.fromEntries(entries))
            .catch((error) => {
                assetCache.delete(origin);
                throw error;
            });

        assetCache.set(origin, promise);
    }

    return assetCache.get(origin);
}

async function getAvatar(username) {
    try {
        return await fetchDataUrl(
            `https://github.com/${encodeURIComponent(username)}.png?size=320`,
            "Avatar"
        );
    } catch {
        return null;
    }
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
        })().catch((error) => {
            wasmPromise = null;
            throw error;
        });
    }

    return wasmPromise;
}

async function renderPng({
    userData,
    stats,
    achievements,
    avatarDataUrl,
    assets,
    origin,
}) {
    const [fonts] = await Promise.all([getFonts(origin), ensureWasm(origin)]);

    const svg = await satori(
        buildCard({ userData, stats, achievements, avatarDataUrl, assets }),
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

    const origin = getOrigin(event);
    const year = getWrappedYear();
    const cacheKey = `${username.toLowerCase()}:${year}`;
    const cached = imageCache.get(cacheKey);
    if (cached && cached.expiresAt > Date.now()) {
        return pngResponse(cached.body, "wrapped-cache");
    }

    try {
        const [wrapped, avatarDataUrl, assets] = await Promise.all([
            fetchWrappedData(username, year),
            getAvatar(username),
            getAssets(origin),
        ]);

        const png = await renderPng({
            ...wrapped,
            avatarDataUrl,
            assets,
            origin,
        });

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

        if (error?.code === "NOT_FOUND") {
            return redirectToDefault();
        }

        const fallback = await fetchGitHubCard(username);
        if (fallback) return pngResponse(fallback, "github-fallback");

        return redirectToDefault();
    }
};

import React, { useState, useEffect, useCallback, useRef } from "react";
import {
    useNavigate,
    useOutletContext,
    useParams,
    useSearchParams,
} from "react-router-dom";
import { CardSkeleton, HomeTop, ProfileCard, ShareHero } from "../components";
import {
    fetchUserWrapped,
    formatGitHubError,
    isAbortError,
    searchGitHubUsers,
} from "../services/github";
import { calculateAchievements } from "../utils/stats";
import {
    THEME_QUERY_KEY,
    getPreferredThemeId,
    getThemeIdFromValue,
} from "../utils/themes";
import { getWrappedYear } from "../utils/year";

const WRAPPED_YEAR = getWrappedYear();

const Home = ({ isShareView = false }) => {
    const navigate = useNavigate();
    const { username } = useParams();
    const { openHeaderMenu } = useOutletContext() || {};
    const [searchParams, setSearchParams] = useSearchParams();
    const themeFromUrl = getThemeIdFromValue(
        searchParams.get(THEME_QUERY_KEY)
    );

    const [query, setQuery] = useState("");
    const [results, setResults] = useState([]);
    const [loading, setLoading] = useState(false);
    const [error, setError] = useState("");
    const [userData, setUserData] = useState(null);
    const [profileLoading, setProfileLoading] = useState(() => Boolean(username));
    const [stats, setStats] = useState(null);
    const [achievements, setAchievements] = useState([]);
    const [selectedThemeId, setSelectedThemeId] = useState(
        () => themeFromUrl || getPreferredThemeId()
    );
    const [bgChange, setBgChange] = useState(false);
    const [shareMenu, setShareMenu] = useState(false);
    const [copied, setCopied] = useState(false);
    const [capturing, setCapturing] = useState(false);

    const debounceTimer = useRef(null);
    const copyTimer = useRef(null);
    const searchAbortRef = useRef(null);
    const profileAbortRef = useRef(null);
    const profileRef = useRef(null);
    const captureRef = useRef(null);

    // Debounced autocomplete search with request cancellation
    useEffect(() => {
        clearTimeout(debounceTimer.current);
        searchAbortRef.current?.abort();

        const trimmed = query.trim();
        if (trimmed.length < 2) {
            setResults([]);
            setLoading(false);
            return undefined;
        }

        debounceTimer.current = setTimeout(async () => {
            const controller = new AbortController();
            searchAbortRef.current = controller;

            try {
                setLoading(true);
                setError("");
                const items = await searchGitHubUsers(trimmed, controller.signal);
                setResults(items);
            } catch (err) {
                if (isAbortError(err)) return;
                setError(formatGitHubError(err, "Failed to fetch users. Try again."));
                setResults([]);
            } finally {
                if (searchAbortRef.current === controller) {
                    setLoading(false);
                }
            }
        }, 250);

        return () => {
            clearTimeout(debounceTimer.current);
            searchAbortRef.current?.abort();
        };
    }, [query]);

    useEffect(() => {
        return () => {
            clearTimeout(copyTimer.current);
            profileAbortRef.current?.abort();
        };
    }, []);

    // ?theme= wins; otherwise follow the viewer's browser colour scheme.
    useEffect(() => {
        if (themeFromUrl) {
            setSelectedThemeId(themeFromUrl);
            return undefined;
        }

        setSelectedThemeId(getPreferredThemeId());

        if (typeof window === "undefined" || typeof window.matchMedia !== "function") {
            return undefined;
        }

        const media = window.matchMedia("(prefers-color-scheme: dark)");
        const handleSchemeChange = () => setSelectedThemeId(getPreferredThemeId());
        media.addEventListener("change", handleSchemeChange);

        return () => media.removeEventListener("change", handleSchemeChange);
    }, [themeFromUrl]);

    const loadUserProfile = useCallback(async (targetUsername) => {
        profileAbortRef.current?.abort();
        const controller = new AbortController();
        profileAbortRef.current = controller;

        setResults([]);
        setBgChange(false);
        setShareMenu(false);

        try {
            setProfileLoading(true);
            setError("");

            const payload = await fetchUserWrapped(targetUsername, {
                signal: controller.signal,
            });

            if (profileAbortRef.current !== controller) return;

            setUserData(payload.userData);
            setStats(payload.stats);
            setAchievements(calculateAchievements(payload.stats, payload.userData));
            setQuery("");
            setResults([]);
        } catch (err) {
            if (isAbortError(err)) return;
            setUserData(null);
            setStats(null);
            setAchievements([]);
            setError(formatGitHubError(err, "Failed to fetch user data."));
        } finally {
            if (profileAbortRef.current === controller) {
                setProfileLoading(false);
            }
        }
    }, []);

    // Sync profile view with URL (:username / /share/:username)
    useEffect(() => {
        if (!username) {
            profileAbortRef.current?.abort();
            setUserData(null);
            setStats(null);
            setAchievements([]);
            setProfileLoading(false);
            setError("");
            return;
        }

        setQuery("");
        setResults([]);
        loadUserProfile(username);
    }, [username, loadUserProfile]);

    const handleClear = () => {
        setQuery("");
        setResults([]);
        setError("");
    };

    const handleSelectUser = (selectedUsername) => {
        const clean = selectedUsername.trim();
        if (!clean) return;
        setQuery("");
        setResults([]);

        if (username?.toLowerCase() === clean.toLowerCase() && !isShareView) {
            loadUserProfile(clean);
            return;
        }

        const themeSearch = themeFromUrl
            ? `?${new URLSearchParams({
                  [THEME_QUERY_KEY]: themeFromUrl,
              }).toString()}`
            : "";
        navigate(`/${encodeURIComponent(clean)}${themeSearch}`);
    };

    const handleSelectTheme = useCallback(
        (themeId) => {
            const nextThemeId = getThemeIdFromValue(themeId);
            if (!nextThemeId) return;

            setSelectedThemeId(nextThemeId);
            setSearchParams(
                (prev) => {
                    const next = new URLSearchParams(prev);
                    next.set(THEME_QUERY_KEY, nextThemeId);
                    return next;
                },
                { replace: true }
            );
        },
        [setSearchParams]
    );

    const closeShareMenu = () => {
        setBgChange(false);
        setShareMenu(false);
    };

    const toggleShareMenu = () => {
        setBgChange((prev) => !prev);
        setShareMenu((prev) => !prev);
    };

    const getShareUrl = (currUsername) => {
        const url = new URL(
            `/share/${encodeURIComponent(currUsername)}`,
            window.location.origin
        );

        // Only pin a theme when the sharer explicitly picked one; otherwise the
        // viewer's browser preference decides how the card looks.
        if (themeFromUrl) {
            url.searchParams.set(THEME_QUERY_KEY, selectedThemeId);
        }

        return url.toString();
    };

    const handleDownload = () => {
        if (!userData || !stats) return;
        setCapturing(true);
    };

    // Capture a hidden desktop-width copy so mobile downloads always use the PC layout.
    useEffect(() => {
        if (!capturing || !captureRef.current) return undefined;

        let cancelled = false;

        const capture = async () => {
            const node = captureRef.current;
            try {
                await document.fonts.ready;
                await Promise.all(
                    Array.from(node.querySelectorAll("img")).map((img) =>
                        img.decode?.().catch(() => {})
                    )
                );
                await new Promise((resolve) =>
                    requestAnimationFrame(() => requestAnimationFrame(resolve))
                );
                if (cancelled) return;

                const { toPng } = await import("html-to-image");
                const dataUrl = await toPng(node, {
                    cacheBust: true,
                    pixelRatio: 2,
                });
                if (cancelled) return;

                const link = document.createElement("a");
                link.download = `${userData.login}-${WRAPPED_YEAR}-github-wrapped.png`;
                link.href = dataUrl;
                link.click();
            } catch (err) {
                console.error("Image download failed", err);
            } finally {
                if (!cancelled) setCapturing(false);
            }
        };

        capture();

        return () => {
            cancelled = true;
        };
    }, [capturing, userData]);

    const handleCopyLink = async (currUsername) => {
        try {
            const url = getShareUrl(currUsername);
            await navigator.clipboard.writeText(url);
            setCopied(true);
            clearTimeout(copyTimer.current);
            copyTimer.current = setTimeout(() => setCopied(false), 2000);
            closeShareMenu();
        } catch (err) {
            console.error("Failed to copy link", err);
        }
    };

    const handleGlobalShare = async (currUsername) => {
        const url = getShareUrl(currUsername);
        if (navigator.share) {
            try {
                await navigator.share({
                    title: `GitHub Wrapped ${WRAPPED_YEAR}`,
                    text: `Check out ${userData.login}'s ${WRAPPED_YEAR} GitHub Wrapped!`,
                    url,
                });
                closeShareMenu();
            } catch (err) {
                console.error("Share failed", err);
            }
        } else {
            handleCopyLink(currUsername);
        }
    };

    return (
        <div className="py-6">
            {isShareView ? (
                <ShareHero
                    year={WRAPPED_YEAR}
                    onOpenMenu={openHeaderMenu}
                />
            ) : (
                <HomeTop
                    year={WRAPPED_YEAR}
                    handleClear={handleClear}
                    query={query}
                    setQuery={setQuery}
                    results={results}
                    loading={loading}
                    handleSelectUser={handleSelectUser}
                    error={error}
                />
            )}

            <div className="flex justify-center mt-6 px-3 sm:px-6">
                {profileLoading ? (
                    <CardSkeleton />
                ) : (
                    stats &&
                    userData && (
                        <ProfileCard
                            profileRef={profileRef}
                            userData={userData}
                            stats={stats}
                            achievements={achievements}
                            year={WRAPPED_YEAR}
                            selectedThemeId={selectedThemeId}
                            onSelectTheme={handleSelectTheme}
                            isShareView={isShareView}
                            copied={copied}
                            shareMenu={shareMenu}
                            bgChange={bgChange}
                            onToggleMenu={toggleShareMenu}
                            onCloseMenu={closeShareMenu}
                            onCopyLink={handleCopyLink}
                            onDownload={handleDownload}
                            onNativeShare={handleGlobalShare}
                        />
                    )
                )}
            </div>

            {capturing && stats && userData && (
                <div
                    aria-hidden="true"
                    className="pointer-events-none fixed top-0 left-[-99999px] w-[1024px]"
                    style={{
                        position: "fixed",
                        top: 0,
                        left: "-99999px",
                        width: 1024,
                        opacity: 0,
                        pointerEvents: "none",
                        zIndex: -1,
                    }}
                >
                    <ProfileCard
                        profileRef={captureRef}
                        userData={userData}
                        stats={stats}
                        achievements={achievements}
                        year={WRAPPED_YEAR}
                        selectedThemeId={selectedThemeId}
                        onSelectTheme={() => {}}
                        isCapture
                    />
                </div>
            )}
        </div>
    );
};

export default Home;

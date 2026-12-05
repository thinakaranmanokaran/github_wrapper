import { useCallback, useEffect, useRef, useState } from "react";
import { useLocation, useNavigate } from "react-router-dom";
import {
    formatGitHubError,
    isAbortError,
    searchGitHubUsers,
} from "../services/github";
import { THEME_QUERY_KEY, getThemeIdFromValue } from "../utils/themes";

/**
 * Shared GitHub username autocomplete used by the desktop header search and
 * the mobile full-page menu.
 */
export default function useUserSearch({ enabled = true, onSelect } = {}) {
    const navigate = useNavigate();
    const location = useLocation();

    const [query, setQuery] = useState("");
    const [results, setResults] = useState([]);
    const [loading, setLoading] = useState(false);
    const [error, setError] = useState("");
    const [settledQuery, setSettledQuery] = useState("");
    const [activeIndex, setActiveIndex] = useState(-1);

    const debounceTimer = useRef(null);
    const searchAbortRef = useRef(null);

    useEffect(() => {
        clearTimeout(debounceTimer.current);
        searchAbortRef.current?.abort();

        const trimmed = query.trim();
        if (!enabled || trimmed.length < 2) {
            setResults([]);
            setLoading(false);
            setError("");
            setSettledQuery("");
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
                setSettledQuery(trimmed);
            } catch (err) {
                if (isAbortError(err)) return;
                setError(formatGitHubError(err, "Search failed. Try again."));
                setResults([]);
                setSettledQuery(trimmed);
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
    }, [enabled, query]);

    useEffect(() => {
        return () => {
            clearTimeout(debounceTimer.current);
            searchAbortRef.current?.abort();
        };
    }, []);

    const handleSelect = useCallback(
        (selectedUsername) => {
            const clean = selectedUsername.trim();
            if (!clean) return;

            const themeId = getThemeIdFromValue(
                new URLSearchParams(location.search).get(THEME_QUERY_KEY)
            );
            const themeSearch = themeId
                ? `?${new URLSearchParams({ [THEME_QUERY_KEY]: themeId }).toString()}`
                : "";

            setQuery("");
            setResults([]);
            setError("");
            setActiveIndex(-1);
            onSelect?.();
            navigate(`/${encodeURIComponent(clean)}${themeSearch}`);
        },
        [location.search, navigate, onSelect]
    );

    const handleSubmit = (event) => {
        event.preventDefault();

        if (activeIndex >= 0 && results[activeIndex]) {
            handleSelect(results[activeIndex].login);
            return;
        }

        if (query.trim()) {
            handleSelect(query.trim());
        }
    };

    const handleKeyDown = (event) => {
        if (event.key === "ArrowDown" && results.length > 0) {
            event.preventDefault();
            setActiveIndex((prev) => (prev + 1) % results.length);
            return;
        }

        if (event.key === "ArrowUp" && results.length > 0) {
            event.preventDefault();
            setActiveIndex((prev) =>
                prev <= 0 ? results.length - 1 : prev - 1
            );
        }
    };

    return {
        query,
        setQuery,
        results,
        loading,
        error,
        settledQuery,
        activeIndex,
        setActiveIndex,
        handleSelect,
        handleSubmit,
        handleKeyDown,
    };
}

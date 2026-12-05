import React, { useRef, useState } from "react";
import { MdClear } from "react-icons/md";
import { IoArrowForward } from "react-icons/io5";
import { FiSearch } from "react-icons/fi";
import { GrPin } from "react-icons/gr";
import { fetchGitHubUserSummary, withAvatarSize } from "../../services/github";
import YearBalloons from "./YearBalloons";

const PINNED_USERNAME = "thinakaranmanokaran";

const HomeTop = ({
    year,
    query,
    setQuery,
    handleClear,
    results,
    loading,
    handleSelectUser,
    error,
}) => {
    const [pinUser, setPinUser] = useState(null);
    const [focused, setFocused] = useState(false);
    const [activeIndex, setActiveIndex] = useState(-1);
    const pinFetchedRef = useRef(false);

    const loadPinnedUser = async () => {
        if (pinFetchedRef.current) return;
        pinFetchedRef.current = true;
        try {
            const summary = await fetchGitHubUserSummary(PINNED_USERNAME);
            setPinUser(summary);
        } catch {
            pinFetchedRef.current = false;
        }
    };

    const visibleResults = results.slice(0, 5);
    const showPinned = focused && pinUser && query.trim().length === 0;
    const showDropdown = (focused || query.trim().length > 0) && (showPinned || visibleResults.length > 0);
    const hasClearableResults = visibleResults.length > 0 && query.length > 0;

    const handleSubmit = (e) => {
        e.preventDefault();
        if (showDropdown && activeIndex >= 0) {
            if (showPinned && activeIndex === 0) {
                handleSelectUser(pinUser.login);
                setFocused(false);
                return;
            }
            const target = visibleResults[activeIndex];
            if (target) {
                handleSelectUser(target.login);
                setFocused(false);
                return;
            }
        }
        if (query.trim()) {
            handleSelectUser(query.trim());
            setFocused(false);
        }
    };

    const handleKeyDown = (e) => {
        const optionCount = showPinned ? 1 : visibleResults.length;
        if (e.key === "ArrowDown" && optionCount > 0) {
            e.preventDefault();
            setActiveIndex((prev) => (prev + 1) % optionCount);
        } else if (e.key === "ArrowUp" && optionCount > 0) {
            e.preventDefault();
            setActiveIndex((prev) => (prev <= 0 ? optionCount - 1 : prev - 1));
        } else if (e.key === "Escape") {
            setFocused(false);
            setActiveIndex(-1);
        }
    };

    return (
        <div className="flex justify-center items-center px-4">
            <div className="text-center relative w-full max-w-2xl">
                <YearBalloons
                    year={year}
                    className="mx-auto -mt-3 mb-1 h-32 w-full sm:-mt-4 sm:h-40 md:h-48"
                />
                <h1 className="text-4xl md:text-6xl font-clash font-semibold tracking-tight">
                    Just wrap your <br /> Github profile
                </h1>

                <p className="text-sm mt-2 md:mt-4 md:text-base font-general text-neutral-700 dark:text-neutral-300">
                    Insert your GitHub username and know your stats and achievements of
                    the wrapped year
                </p>

                <form
                    onSubmit={handleSubmit}
                    className="flex flex-col items-center my-6 gap-2 w-full group"
                >
                    <div className="relative w-full max-w-sm sm:max-w-md focus-within:max-w-lg transition-all duration-300">
                        <input
                            type="text"
                            autoComplete="username"
                            aria-label="GitHub username"
                            role="combobox"
                            aria-expanded={showDropdown}
                            aria-controls="github-user-suggestions"
                            aria-autocomplete="list"
                            value={query}
                            onChange={(e) => {
                                setQuery(e.target.value);
                                setActiveIndex(-1);
                            }}
                            onFocus={() => {
                                setFocused(true);
                                loadPinnedUser();
                            }}
                            onBlur={() => setTimeout(() => setFocused(false), 150)}
                            onKeyDown={handleKeyDown}
                            placeholder="Github username"
                            className="border border-neutral-400 dark:border-neutral-600 bg-white dark:bg-neutral-900 text-neutral-900 dark:text-neutral-100 w-full p-3 pr-14 md:px-6 md:py-4 md:pr-16 focus:outline-none focus:border-black dark:focus:border-white transition-all duration-300 font-general"
                        />

                        <button
                            type={hasClearableResults ? "button" : "submit"}
                            onClick={hasClearableResults ? handleClear : undefined}
                            aria-label={hasClearableResults ? "Clear search" : "Search GitHub user"}
                            disabled={loading || (!hasClearableResults && query.trim().length === 0)}
                            className="absolute right-0 top-0 h-full w-12 bg-black dark:bg-white dark:enabled:text-black text-white flex items-center justify-center transition-all enabled:cursor-pointer disabled:cursor-not-allowed duration-300 disabled:bg-neutral-600 disabled:text-white"
                        >
                            {loading ? (
                                <span
                                    aria-hidden="true"
                                    className="w-5 h-5 border-2 border-white dark:border-black border-t-transparent rounded-full animate-spin"
                                />
                            ) : hasClearableResults ? (
                                <MdClear />
                            ) : (
                                <FiSearch />
                            )}
                        </button>

                        {showDropdown && (
                            <ul
                                id="github-user-suggestions"
                                role="listbox"
                                aria-label="GitHub user suggestions"
                                className="absolute left-0 right-0 mt-2 dark:bg-neutral-900 bg-white border border-neutral-400 dark:border-neutral-600 py-1 shadow-lg max-h-80 overflow-y-auto z-30 text-left"
                            >
                                {showPinned && (
                                    <li role="option" aria-selected={activeIndex === 0}>
                                        <button
                                            type="button"
                                            onMouseDown={(e) => e.preventDefault()}
                                            onClick={() => {
                                                handleSelectUser(pinUser.login);
                                                setFocused(false);
                                            }}
                                            className={`w-full flex items-center gap-3 px-4 py-3 cursor-pointer hover:bg-neutral-200 dark:hover:bg-neutral-800 transition ${
                                                activeIndex === 0
                                                    ? "bg-neutral-200 dark:bg-neutral-800"
                                                    : ""
                                            }`}
                                        >
                                            <img
                                                src={withAvatarSize(pinUser.avatar_url, 64)}
                                                alt={`${pinUser.login} avatar`}
                                                width="32"
                                                height="32"
                                                className="w-8 h-8 rounded-full shrink-0"
                                            />
                                            <span className="text-sm font-medium font-general">
                                                {pinUser.login}
                                            </span>
                                            <span
                                                className="ml-auto text-neutral-600 dark:text-neutral-300"
                                                aria-label="Pinned creator"
                                            >
                                                <GrPin />
                                            </span>
                                        </button>
                                    </li>
                                )}

                                {!showPinned &&
                                    visibleResults.map((user, idx) => (
                                        <li
                                            key={user.id}
                                            role="option"
                                            aria-selected={activeIndex === idx}
                                        >
                                            <button
                                                type="button"
                                                onMouseDown={(e) => e.preventDefault()}
                                                onClick={() => {
                                                    handleSelectUser(user.login);
                                                    setFocused(false);
                                                }}
                                                className={`group/item w-full flex items-center gap-3 px-4 py-2.5 cursor-pointer hover:bg-neutral-200 dark:hover:bg-neutral-800 transition ${
                                                    activeIndex === idx
                                                        ? "bg-neutral-200 dark:bg-neutral-800"
                                                        : ""
                                                }`}
                                            >
                                                <img
                                                    src={withAvatarSize(user.avatar_url, 64)}
                                                    alt={`${user.login} avatar`}
                                                    width="32"
                                                    height="32"
                                                    className="w-8 h-8 rounded-full shrink-0"
                                                />
                                                <span className="text-sm font-medium font-general truncate">
                                                    {user.login}
                                                </span>
                                                <IoArrowForward className="ml-auto text-neutral-600 dark:text-neutral-300 transform transition-transform duration-200 group-hover/item:translate-x-1 shrink-0" />
                                            </button>
                                        </li>
                                    ))}
                            </ul>
                        )}
                    </div>

                    <div className="w-full max-w-sm sm:max-w-md group-focus-within:max-w-lg flex justify-end transition-all duration-300">
                        <a
                            href="https://github.com"
                            target="_blank"
                            rel="noopener noreferrer"
                            className="font-general text-sm text-neutral-700 dark:text-neutral-300 hover:underline underline-offset-4"
                        >
                            forgot username?
                        </a>
                    </div>

                    {error && (
                        <p
                            role="alert"
                            className="text-red-700 dark:text-red-400 font-medium text-sm mt-2"
                        >
                            {error}
                        </p>
                    )}
                </form>
            </div>
        </div>
    );
};

export default HomeTop;

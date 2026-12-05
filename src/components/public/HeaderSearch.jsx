import React, { useEffect, useRef, useState } from "react";
import { FiSearch } from "react-icons/fi";
import { IoArrowForward } from "react-icons/io5";
import { MdClear } from "react-icons/md";
import { withAvatarSize } from "../../services/github";
import useUserSearch from "../../hooks/useUserSearch";

const HeaderSearch = () => {
    const {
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
    } = useUserSearch();

    const [focused, setFocused] = useState(false);
    const wrapperRef = useRef(null);
    const inputRef = useRef(null);

    useEffect(() => {
        if (!focused) return undefined;

        const handlePointerDown = (event) => {
            if (!wrapperRef.current?.contains(event.target)) {
                setFocused(false);
            }
        };

        document.addEventListener("pointerdown", handlePointerDown);
        return () => document.removeEventListener("pointerdown", handlePointerDown);
    }, [focused]);

    const trimmedQuery = query.trim();
    const showEmptyState =
        !loading &&
        !error &&
        trimmedQuery.length >= 2 &&
        settledQuery === trimmedQuery &&
        results.length === 0;
    const showDropdown =
        focused && (results.length > 0 || Boolean(error) || showEmptyState);
    const activeOptionId =
        activeIndex >= 0 && results[activeIndex]
            ? `desktop-search-option-${results[activeIndex].id}`
            : undefined;

    return (
        <div ref={wrapperRef} className="relative">
            <form onSubmit={handleSubmit} className="relative">
                <FiSearch className="pointer-events-none absolute left-3 top-1/2 -translate-y-1/2 text-neutral-500 dark:text-neutral-400" />
                <input
                    ref={inputRef}
                    id="header-search-input"
                    type="text"
                    autoComplete="off"
                    aria-label="GitHub username"
                    role="combobox"
                    aria-expanded={showDropdown}
                    aria-controls="desktop-search-results"
                    aria-autocomplete="list"
                    aria-activedescendant={activeOptionId}
                    value={query}
                    onChange={(event) => {
                        setFocused(true);
                        setQuery(event.target.value);
                        setActiveIndex(-1);
                    }}
                    onFocus={() => setFocused(true)}
                    onKeyDown={(event) => {
                        if (event.key === "Escape") {
                            setFocused(false);
                            inputRef.current?.blur();
                            return;
                        }
                        handleKeyDown(event);
                    }}
                    placeholder="Search GitHub"
                    className="w-44 rounded-full border border-neutral-400 bg-white py-1.5 pl-9 pr-9 text-base text-neutral-900 placeholder:text-neutral-500 focus:border-black focus:outline-none dark:border-neutral-600 dark:bg-neutral-900 dark:text-neutral-100 dark:placeholder:text-neutral-400 dark:focus:border-white xl:w-52"
                />

                <div className="absolute right-2.5 top-1/2 -translate-y-1/2">
                    {loading ? (
                        <span
                            aria-hidden="true"
                            className="block h-4 w-4 animate-spin rounded-full border-2 border-neutral-500 border-t-transparent dark:border-neutral-300 dark:border-t-transparent"
                        />
                    ) : query ? (
                        <button
                            type="button"
                            onClick={() => {
                                setQuery("");
                                setActiveIndex(-1);
                                inputRef.current?.focus();
                            }}
                            aria-label="Clear search"
                            className="cursor-pointer text-neutral-500 hover:text-neutral-900 dark:text-neutral-400 dark:hover:text-neutral-100"
                        >
                            <MdClear />
                        </button>
                    ) : null}
                </div>
            </form>

            {showDropdown && (
                <div className="absolute right-0 top-full z-40 mt-2 w-72 rounded-2xl border border-neutral-300 bg-white p-2 text-left shadow-xl dark:border-neutral-700 dark:bg-neutral-900">
                    {error && (
                        <p
                            role="alert"
                            className="px-2 py-1.5 text-xs font-medium text-red-700 dark:text-red-400"
                        >
                            {error}
                        </p>
                    )}

                    {showEmptyState && (
                        <p className="px-2 py-1.5 text-sm text-neutral-600 dark:text-neutral-400">
                            No GitHub users found.
                        </p>
                    )}

                    {results.length > 0 && (
                        <ul
                            id="desktop-search-results"
                            role="listbox"
                            aria-label="GitHub user suggestions"
                            className="max-h-64 overflow-y-auto"
                        >
                            {results.map((user, index) => (
                                <li
                                    key={user.id}
                                    id={`desktop-search-option-${user.id}`}
                                    role="option"
                                    aria-selected={activeIndex === index}
                                >
                                    <button
                                        type="button"
                                        onMouseDown={(event) =>
                                            event.preventDefault()
                                        }
                                        onClick={() => handleSelect(user.login)}
                                        className={`group/item flex w-full cursor-pointer items-center gap-2.5 rounded-xl px-2 py-2 text-left transition hover:bg-neutral-100 dark:hover:bg-neutral-800 ${
                                            activeIndex === index
                                                ? "bg-neutral-100 dark:bg-neutral-800"
                                                : ""
                                        }`}
                                    >
                                        <img
                                            src={withAvatarSize(user.avatar_url, 64)}
                                            alt={`${user.login} avatar`}
                                            width="28"
                                            height="28"
                                            className="h-7 w-7 shrink-0 rounded-full"
                                        />
                                        <span className="truncate text-sm font-medium">
                                            {user.login}
                                        </span>
                                        <IoArrowForward className="ml-auto shrink-0 text-neutral-500 transition-transform duration-200 group-hover/item:translate-x-1 dark:text-neutral-400" />
                                    </button>
                                </li>
                            ))}
                        </ul>
                    )}
                </div>
            )}
        </div>
    );
};

export default HeaderSearch;

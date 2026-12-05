import React, { useEffect, useRef } from "react";
import { createPortal } from "react-dom";
import {
    FiArrowUpRight,
    FiGithub,
    FiHome,
    FiMenu,
    FiSearch,
    FiTrendingUp,
    FiX,
} from "react-icons/fi";
import { IoArrowForward } from "react-icons/io5";
import { MdClear } from "react-icons/md";
import { Link } from "react-router-dom";
import { withAvatarSize } from "../../services/github";
import useUserSearch from "../../hooks/useUserSearch";

const HeaderMenu = ({ open, onOpen, onClose }) => {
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
    } = useUserSearch({ enabled: open, onSelect: onClose });

    const inputRef = useRef(null);

    useEffect(() => {
        if (!open) return undefined;

        inputRef.current?.focus();

        const previousOverflow = document.body.style.overflow;
        document.body.style.overflow = "hidden";

        const handleEscape = (event) => {
            if (event.key === "Escape") {
                event.preventDefault();
                onClose();
            }
        };

        const desktopQuery = window.matchMedia("(min-width: 1024px)");
        const handleDesktop = (event) => {
            if (event.matches) onClose();
        };

        document.addEventListener("keydown", handleEscape);
        desktopQuery.addEventListener("change", handleDesktop);

        return () => {
            document.removeEventListener("keydown", handleEscape);
            desktopQuery.removeEventListener("change", handleDesktop);
            document.body.style.overflow = previousOverflow;
        };
    }, [open, onClose]);

    const trimmedQuery = query.trim();
    const isSearching = trimmedQuery.length >= 2;
    const showEmptyState =
        !loading &&
        !error &&
        trimmedQuery.length >= 2 &&
        settledQuery === trimmedQuery &&
        results.length === 0;
    const activeOptionId =
        activeIndex >= 0 && results[activeIndex]
            ? `share-menu-option-${results[activeIndex].id}`
            : undefined;

    return (
        <>
            <button
                type="button"
                onClick={() => (open ? onClose() : onOpen())}
                aria-haspopup="dialog"
                aria-expanded={open}
                aria-controls="share-header-menu"
                aria-label={open ? "Close menu" : "Open menu"}
                className="flex cursor-pointer items-center justify-center rounded-xl p-1.5 text-xl transition-colors hover:bg-neutral-200 hover:text-black dark:hover:bg-neutral-800 dark:hover:text-white"
            >
                {open ? <FiX /> : <FiMenu />}
            </button>

            {open &&
                createPortal(
                    <div
                        id="share-header-menu"
                        role="dialog"
                        aria-modal="true"
                        aria-label="Site menu"
                        onKeyDown={handleKeyDown}
                        className="animate-menu-in fixed inset-0 z-50 overflow-y-auto overscroll-contain bg-white font-general text-neutral-900 dark:bg-neutral-950 dark:text-neutral-100"
                    >
                        <div className="mx-auto flex min-h-full w-full max-w-2xl flex-col px-4 py-4 sm:px-6 sm:py-6">
                            <div className="flex items-center justify-between gap-4">
                                <span className="font-clash text-lg font-semibold tracking-tight sm:text-2xl">
                                    Github Wrapper
                                </span>
                                <button
                                    type="button"
                                    onClick={onClose}
                                    aria-label="Close menu"
                                    className="cursor-pointer rounded-full p-2 text-2xl transition-colors hover:bg-neutral-100 hover:text-black dark:hover:bg-neutral-900 dark:hover:text-white"
                                >
                                    <FiX />
                                </button>
                            </div>

                            <div className="mt-10 sm:mt-14">
                                <p className="text-xs font-semibold uppercase tracking-[0.22em] text-neutral-500 dark:text-neutral-400">
                                    Search GitHub
                                </p>

                                <div className="relative mt-3">
                                    <form onSubmit={handleSubmit} className="relative">
                                        <FiSearch className="pointer-events-none absolute left-4 top-1/2 -translate-y-1/2 text-lg text-neutral-500 dark:text-neutral-400" />
                                        <input
                                            ref={inputRef}
                                            type="text"
                                            autoComplete="off"
                                            aria-label="GitHub username"
                                            role="combobox"
                                            aria-expanded={results.length > 0}
                                            aria-controls="share-menu-search-results"
                                            aria-autocomplete="list"
                                            aria-activedescendant={activeOptionId}
                                            value={query}
                                            onChange={(event) => {
                                                setQuery(event.target.value);
                                                setActiveIndex(-1);
                                            }}
                                            placeholder="Search GitHub username"
                                            className="w-full rounded-2xl border-2 border-neutral-300 bg-transparent py-3.5 pl-11 pr-12 text-base text-neutral-900 placeholder:text-neutral-500 focus:border-black focus:outline-none dark:border-neutral-700 dark:text-neutral-100 dark:placeholder:text-neutral-400 dark:focus:border-white"
                                        />

                                        <div className="absolute right-3 top-1/2 -translate-y-1/2">
                                            {loading ? (
                                                <span
                                                    aria-hidden="true"
                                                    className="block h-5 w-5 animate-spin rounded-full border-2 border-neutral-500 border-t-transparent dark:border-neutral-300 dark:border-t-transparent"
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
                                                    className="cursor-pointer text-lg text-neutral-500 hover:text-neutral-900 dark:text-neutral-400 dark:hover:text-neutral-100"
                                                >
                                                    <MdClear />
                                                </button>
                                            ) : null}
                                        </div>
                                    </form>

                                    {results.length > 0 && (
                                        <ul
                                            id="share-menu-search-results"
                                            role="listbox"
                                            aria-label="GitHub user suggestions"
                                            className="absolute left-0 right-0 top-full z-20 mt-2 max-h-[min(24rem,calc(100dvh-12rem))] overflow-y-auto overscroll-contain rounded-2xl border border-neutral-200 bg-white p-1 shadow-xl dark:border-neutral-800 dark:bg-neutral-900"
                                        >
                                            {results.map((user, index) => (
                                                <li
                                                    key={user.id}
                                                    id={`share-menu-option-${user.id}`}
                                                    role="option"
                                                    aria-selected={activeIndex === index}
                                                >
                                                    <button
                                                        type="button"
                                                        onMouseDown={(event) =>
                                                            event.preventDefault()
                                                        }
                                                        onClick={() =>
                                                            handleSelect(user.login)
                                                        }
                                                        className={`group/item flex w-full cursor-pointer items-center gap-3 px-3 py-3 text-left transition hover:bg-neutral-100 dark:hover:bg-neutral-900 ${
                                                            activeIndex === index
                                                                ? "bg-neutral-100 dark:bg-neutral-900"
                                                                : ""
                                                        }`}
                                                    >
                                                        <img
                                                            src={withAvatarSize(
                                                                user.avatar_url,
                                                                64
                                                            )}
                                                            alt={`${user.login} avatar`}
                                                            width="36"
                                                            height="36"
                                                            className="h-9 w-9 shrink-0 rounded-full"
                                                        />
                                                        <span className="truncate text-base font-medium">
                                                            {user.login}
                                                        </span>
                                                        <IoArrowForward className="ml-auto shrink-0 text-neutral-500 transition-transform duration-200 group-hover/item:translate-x-1 dark:text-neutral-400" />
                                                    </button>
                                                </li>
                                            ))}
                                        </ul>
                                    )}
                                </div>

                                {error && (
                                    <p
                                        role="alert"
                                        className="px-1 pt-2 text-sm font-medium text-red-700 dark:text-red-400"
                                    >
                                        {error}
                                    </p>
                                )}

                                {!trimmedQuery && !error && (
                                    <p className="px-1 pt-2 text-xs text-neutral-600 dark:text-neutral-400">
                                        Type at least 2 characters to search.
                                    </p>
                                )}

                                {showEmptyState && (
                                    <p className="px-1 pt-2 text-sm text-neutral-600 dark:text-neutral-400">
                                        No GitHub users found.
                                    </p>
                                )}
                            </div>

                            {!isSearching && (
                                <nav
                                    aria-label="Menu links"
                                    className="mt-auto pt-10"
                                >
                                    <div className="border-t border-neutral-200 pt-3 dark:border-neutral-800">
                                    <Link
                                        to="/"
                                        onClick={onClose}
                                        className="flex items-center justify-between gap-4 rounded-2xl px-3 py-4 text-base font-medium transition hover:bg-neutral-100 dark:hover:bg-neutral-900"
                                    >
                                        <span className="flex items-center gap-3">
                                            <FiHome className="text-xl text-neutral-600 dark:text-neutral-300" />
                                            Home
                                        </span>
                                        <IoArrowForward className="text-neutral-500 dark:text-neutral-400" />
                                    </Link>
                                    <a
                                        href="https://github.com/thinakaranmanokaran/github_wrapper"
                                        target="_blank"
                                        rel="noopener noreferrer"
                                        onClick={onClose}
                                        className="flex items-center justify-between gap-4 rounded-2xl px-3 py-4 text-base font-medium transition hover:bg-neutral-100 dark:hover:bg-neutral-900"
                                    >
                                        <span className="flex items-center gap-3">
                                            <FiGithub className="text-xl text-neutral-600 dark:text-neutral-300" />
                                            GitHub repository
                                        </span>
                                        <FiArrowUpRight className="text-neutral-500 dark:text-neutral-400" />
                                    </a>
                                    <Link
                                        to="/thinakaranmanokaran"
                                        onClick={onClose}
                                        className="flex items-center justify-between gap-4 rounded-2xl px-3 py-4 text-base font-medium transition hover:bg-neutral-100 dark:hover:bg-neutral-900"
                                    >
                                        <span className="flex items-center gap-3">
                                            <FiTrendingUp className="text-xl text-neutral-600 dark:text-neutral-300" />
                                            Developer&apos;s Stats
                                        </span>
                                        <IoArrowForward className="text-neutral-500 dark:text-neutral-400" />
                                    </Link>
                                    </div>
                                </nav>
                            )}
                        </div>
                    </div>,
                    document.body
                )}
        </>
    );
};

export default HeaderMenu;

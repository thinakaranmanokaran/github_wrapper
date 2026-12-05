import React from "react";
import images from "../../assets/images";
import { Link, useLocation } from "react-router-dom";
import HeaderMenu from "./HeaderMenu";
import HeaderSearch from "./HeaderSearch";

const Header = ({ menuOpen = false, onMenuOpen, onMenuClose }) => {
    const { pathname } = useLocation();
    const isShareView = /^\/share\/[^/]+\/?$/.test(pathname);

    const navigationLinks = (
        <>
            <a
                href="https://github.com/thinakaranmanokaran/github_wrapper"
                target="_blank"
                rel="noopener noreferrer"
                className="hover:text-black dark:hover:text-white hover:underline underline-offset-4 transition-colors"
            >
                GitHub
            </a>
            <Link
                to="/thinakaranmanokaran"
                className="hover:text-black dark:hover:text-white hover:underline underline-offset-4 transition-colors whitespace-nowrap"
            >
                <span className="sm:hidden">Stats</span>
                <span className="hidden sm:inline">Developer&apos;s Stats</span>
            </Link>
        </>
    );

    return (
        <header className="p-2 sm:px-4 sm:py-4">
            <div className="flex flex-wrap justify-between items-center gap-x-2 gap-y-1">
                <Link to="/" className="flex items-center gap-2">
                    <img
                        src={images.LightLogo}
                        width="48"
                        height="48"
                        className="w-10 h-10 md:w-14 md:h-14 dark:hidden"
                        alt="GitHub Wrapper logo"
                    />
                    <img
                        src={images.DarkLogo}
                        width="48"
                        height="48"
                        className="w-10 h-10 md:w-14 md:h-14 hidden dark:block"
                        alt="GitHub Wrapper logo"
                    />
                    <span className="text-lg sm:text-2xl md:text-4xl font-clash tracking-tight font-medium whitespace-nowrap">
                        Github Wrapper
                    </span>
                </Link>
                <nav
                    aria-label="Primary navigation"
                    className="relative flex items-center gap-3 sm:gap-5 font-general text-sm sm:text-lg pr-1 sm:pr-4 text-neutral-700 dark:text-neutral-200"
                >
                    {isShareView ? (
                        <>
                            <div className="hidden items-center gap-4 lg:flex lg:gap-5">
                                <HeaderSearch />
                                {navigationLinks}
                            </div>
                            <div className="lg:hidden">
                                <HeaderMenu
                                    open={menuOpen}
                                    onOpen={onMenuOpen}
                                    onClose={onMenuClose}
                                />
                            </div>
                        </>
                    ) : (
                        navigationLinks
                    )}
                </nav>
            </div>
            <div className="h-[1px] w-4/5 mx-auto bg-black/30 dark:bg-white/30 mt-2 md:mt-4" />
        </header>
    );
};

export default Header;

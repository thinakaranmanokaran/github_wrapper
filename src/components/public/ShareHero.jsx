import React from "react";
import YearBalloons from "./YearBalloons";

const DESKTOP_QUERY = "(min-width: 1024px)";

const ShareHero = ({ year, onOpenMenu }) => {
    const handleClick = () => {
        if (window.matchMedia(DESKTOP_QUERY).matches) {
            const input = document.getElementById("header-search-input");
            input?.focus();
            input?.select?.();
            return;
        }

        onOpenMenu?.();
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
                    Want to wrap another profile?{" "}
                    <button
                        type="button"
                        onClick={handleClick}
                        className="font-semibold underline decoration-2 underline-offset-4 cursor-pointer transition-colors hover:text-orange-600 dark:hover:text-orange-400 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-orange-500"
                    >
                        Click here
                    </button>
                </p>
            </div>
        </div>
    );
};

export default ShareHero;

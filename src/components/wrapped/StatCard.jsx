import React from "react";

const StatCard = ({ label, value, image, alt, isNumber, hanging, theme }) => {
    return (
        <div
            className={`border-2 relative w-full h-44 @card-sm:h-48 @card-md:h-52 p-4 rounded-2xl shadow-sm overflow-hidden flex flex-col justify-between items-start ${theme.tile}`}
        >
            <span
                className={`text-lg @card-sm:text-xl font-medium tracking-tight ${theme.mutedText} z-10 pr-20 text-left`}
            >
                {label}
            </span>
            {isNumber ? (
                <span className="text-6xl @card-sm:text-7xl @card-lg:text-8xl font-semibold tracking-tighter font-clash leading-none pb-0.5 z-10 max-w-full truncate">
                    {value}
                </span>
            ) : (
                <span
                    title={String(value)}
                    className="text-2xl @card-sm:text-3xl @card-lg:text-4xl font-medium tracking-tighter z-10 w-full text-left truncate"
                >
                    {value}
                </span>
            )}
            <img
                src={image}
                alt={alt}
                width="80"
                height="80"
                className={`absolute pointer-events-none select-none w-16 h-16 @card-sm:w-20 @card-sm:h-20 object-contain ${
                    hanging ? "top-0 right-2 @card-sm:right-3" : "top-4 right-4"
                }`}
            />
        </div>
    );
};

export default StatCard;

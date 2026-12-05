import React from "react";
import { RiHashtag } from "react-icons/ri";
import { WarmTooltip, WarmTooltipGroup } from "../ui/WarmTooltip";

const BadgesSection = ({ achievements = [], theme }) => {
    if (achievements.length === 0) return null;

    return (
        <div className="mt-10 @card-md:mt-14 w-full">
            <h3 className="text-3xl @card-sm:text-4xl font-medium mb-6 tracking-tighter flex justify-center items-center gap-1">
                <span className={theme.pillAccent}>
                    <RiHashtag />
                </span>
                <span className="selection:bg-orange-400">Badges</span>
            </h3>
            <WarmTooltipGroup openDelay={180} cooldown={350}>
                <div className="flex gap-2.5 flex-wrap justify-center max-w-3xl mx-auto">
                    {achievements.map((badge) => {
                        const label = typeof badge === "string" ? badge : badge.label;
                        const description =
                            typeof badge === "string" ? label : badge.description;

                        return (
                            <WarmTooltip key={label} content={description}>
                                <span
                                    tabIndex={0}
                                    className={`inline-flex items-center px-5 py-2.5 @card-sm:px-6 @card-sm:py-3 ${theme.pillBg} text-sm @card-sm:text-base rounded-full shadow-sm before:content-[''] before:absolute before:inset-0 before:bg-white/25 before:pointer-events-none relative before:-rotate-45 before:-translate-x-full hover:before:translate-x-full transition-all duration-1000 before:transition-all before:duration-1000 overflow-hidden cursor-default focus:outline-none focus-visible:ring-2 focus-visible:ring-orange-500`}
                                >
                                    {label}
                                </span>
                            </WarmTooltip>
                        );
                    })}
                </div>
            </WarmTooltipGroup>
        </div>
    );
};

export default BadgesSection;

import React from "react";
import { LANGUAGE_COLORS } from "../../utils/themes";
import { WarmTooltip, WarmTooltipGroup } from "../ui/WarmTooltip";

const LanguageBreakdown = ({ topLanguageBreakdown = [], theme }) => {
    const primary = topLanguageBreakdown[0];

    return (
        <div
            className={`border-2 rounded-2xl p-4 @card-sm:p-5 shadow-sm flex flex-col justify-between gap-4 ${theme.tile}`}
        >
            <div className="flex flex-wrap items-center justify-between gap-2">
                <h3
                    className={`text-lg @card-sm:text-xl font-medium tracking-tight ${theme.mutedText}`}
                >
                    Top Languages
                </h3>
                <span className={`text-xs @card-sm:text-sm font-medium ${theme.mutedText}`}>
                    {primary
                        ? `${primary.name} leads at ${primary.percentage}%`
                        : "No data"}
                </span>
            </div>

            {topLanguageBreakdown.length > 0 ? (
                <WarmTooltipGroup openDelay={180} cooldown={350}>
                    <div className="flex flex-col gap-4">
                        <div
                            className={`w-full h-3.5 rounded-full flex gap-0.5 p-0.5 ${theme.barTrack}`}
                        >
                            {topLanguageBreakdown.map((lang, idx) => (
                                <WarmTooltip
                                    key={lang.name}
                                    content={`${lang.name} · ${lang.percentage}%`}
                                    className="h-full min-w-[6px]"
                                    style={{ flexGrow: Math.max(lang.percentage, 2) }}
                                >
                                    <div
                                        tabIndex={0}
                                        aria-label={`${lang.name}: ${lang.percentage}%`}
                                        style={{
                                            width: "100%",
                                            backgroundColor:
                                                LANGUAGE_COLORS[idx % LANGUAGE_COLORS.length],
                                        }}
                                        className="h-full rounded-full transition-opacity duration-200 hover:opacity-80 cursor-pointer focus:outline-none"
                                    />
                                </WarmTooltip>
                            ))}
                        </div>

                        <div className="grid grid-cols-2 @card-sm:grid-cols-3 @card-md:grid-cols-5 gap-2.5 text-left">
                            {topLanguageBreakdown.map((lang, idx) => (
                                <WarmTooltip
                                    key={lang.name}
                                    content={`${lang.name} makes up ${lang.percentage}% of repo code`}
                                    className="w-full"
                                >
                                    <div
                                        tabIndex={0}
                                        className="w-full border border-neutral-400/35 rounded-xl px-3 py-2.5 flex items-center justify-between gap-2 transition-colors hover:border-neutral-500/60 focus:outline-none"
                                    >
                                        <div className="flex items-center gap-2 min-w-0">
                                            <span
                                                style={{
                                                    backgroundColor:
                                                        LANGUAGE_COLORS[
                                                            idx % LANGUAGE_COLORS.length
                                                        ],
                                                }}
                                                className="w-2.5 h-2.5 rounded-full shrink-0"
                                            />
                                            <span className="text-xs @card-sm:text-sm font-medium truncate">
                                                {lang.name}
                                            </span>
                                        </div>
                                        <span
                                            className={`text-sm @card-sm:text-base font-semibold font-clash shrink-0 ${theme.mutedText}`}
                                        >
                                            {lang.percentage}%
                                        </span>
                                    </div>
                                </WarmTooltip>
                            ))}
                        </div>
                    </div>
                </WarmTooltipGroup>
            ) : (
                <p className={`text-sm py-4 ${theme.mutedText}`}>
                    No language breakdown available.
                </p>
            )}
        </div>
    );
};

export default LanguageBreakdown;

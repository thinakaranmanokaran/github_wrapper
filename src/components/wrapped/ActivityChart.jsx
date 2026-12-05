import React from "react";
import { MONTH_LABELS } from "../../utils/stats";
import { WarmTooltip, WarmTooltipGroup } from "../ui/WarmTooltip";

const ActivityChart = ({
    monthlyActivity = [],
    mostActiveMonth,
    theme,
    className = "",
}) => {
    const maxCount = Math.max(...monthlyActivity, 1);
    const total = monthlyActivity.reduce((sum, n) => sum + n, 0);
    const peakLabel =
        mostActiveMonth !== null && total > 0
            ? MONTH_LABELS[mostActiveMonth]
            : null;

    return (
        <div
            className={`border-2 rounded-2xl p-4 @card-sm:p-5 shadow-sm flex flex-col justify-between ${theme.tile} ${className}`}
        >
            <div className="flex flex-wrap items-center justify-between gap-2 mb-7">
                <h3
                    className={`text-lg @card-sm:text-xl font-medium tracking-tight ${theme.mutedText}`}
                >
                    Monthly Activity
                </h3>
                <div className="flex items-center gap-2">
                    {peakLabel && (
                        <span className="px-2.5 py-0.5 rounded-full text-xs font-medium border border-neutral-400/40 bg-white/50 text-neutral-800">
                            Peak: {peakLabel}
                        </span>
                    )}
                    <span className={`text-xs @card-sm:text-sm font-medium ${theme.mutedText}`}>
                        {total > 0 ? `${total} contributions` : "No activity"}
                    </span>
                </div>
            </div>

            <WarmTooltipGroup openDelay={180} cooldown={350}>
                <div className="grid grid-cols-12 gap-1.5 @card-sm:gap-2.5 items-end h-32 pt-2">
                    {MONTH_LABELS.map((month, idx) => {
                        const count = monthlyActivity[idx] || 0;
                        const heightPct =
                            count > 0
                                ? Math.max(Math.round((count / maxCount) * 100), 12)
                                : 5;
                        const isPeak = count > 0 && idx === mostActiveMonth;

                        return (
                            <WarmTooltip
                                key={month}
                                content={`${month}: ${count} ${count === 1 ? "contribution" : "contributions"}`}
                                className="w-full h-full flex flex-col items-center justify-end"
                            >
                                <div
                                    tabIndex={0}
                                    aria-label={`${month}: ${count} contributions`}
                                    className="w-full h-full flex flex-col items-center justify-end gap-1.5 cursor-pointer group focus:outline-none"
                                >
                                    <div className="w-full flex-1 flex items-end">
                                        <div
                                            style={{ height: `${heightPct}%` }}
                                            className={`w-full rounded-t-lg transition-all duration-300 group-hover:opacity-85 group-focus-visible:ring-2 group-focus-visible:ring-orange-500 ${
                                                count === 0
                                                    ? theme.barTrack
                                                    : isPeak
                                                      ? theme.barPeak
                                                      : theme.barFill
                                            }`}
                                        />
                                    </div>
                                    <span
                                        className={`text-[10px] @card-sm:text-xs font-medium ${theme.mutedText}`}
                                    >
                                        <span className="@card-sm:hidden">{month.slice(0, 1)}</span>
                                        <span className="hidden @card-sm:inline">{month}</span>
                                    </span>
                                </div>
                            </WarmTooltip>
                        );
                    })}
                </div>
            </WarmTooltipGroup>
        </div>
    );
};

export default ActivityChart;

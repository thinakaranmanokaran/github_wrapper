import React from "react";
import { GoGitPullRequest, GoIssueOpened } from "react-icons/go";
import images from "../../assets/images";
import { CARD_THEMES } from "../../utils/themes";
import { WarmTooltip, WarmTooltipGroup } from "../ui/WarmTooltip";
import ActivityChart from "./ActivityChart";
import BadgesSection from "./BadgesSection";
import CardHeader from "./CardHeader";
import LanguageBreakdown from "./LanguageBreakdown";
import StatCard from "./StatCard";
import ThemeSelector from "./ThemeSelector";

const ProfileCard = ({
    profileRef,
    userData,
    stats,
    achievements,
    year,
    selectedThemeId,
    onSelectTheme,
    isShareView,
    copied,
    shareMenu,
    bgChange,
    onToggleMenu,
    onCloseMenu,
    onCopyLink,
    onDownload,
    onNativeShare,
    isCapture = false,
}) => {
    const theme = CARD_THEMES[selectedThemeId] || CARD_THEMES.classic;

    const statCards = [
        {
            label: "Active Repos",
            value: stats.activeRepos.length,
            image: images.Trophy,
            alt: "Trophy",
            isNumber: true,
        },
        {
            label: "Commits",
            value: stats.totalCommits,
            image: images.Commits,
            alt: "Commits",
            isNumber: true,
        },
        {
            label: "Stars",
            value: stats.starsGained,
            image: images.Star,
            alt: "Stars",
            isNumber: true,
        },
        {
            label: "Top Repo",
            value: stats.mostContributedRepo || "N/A",
            image: images.TopRepo,
            alt: "Top Repo",
            isNumber: false,
            hanging: true,
        },
        {
            label: "Top Language",
            value: stats.topLanguages[0]?.[0] || "N/A",
            image: images.Languages,
            alt: "Top Language",
            isNumber: false,
            hanging: true,
        },
        {
            label: "Consistency",
            value:
                stats.totalCommits > 0 && stats.mostActiveMonth !== null
                    ? new Date(0, stats.mostActiveMonth).toLocaleString("default", {
                          month: "long",
                      })
                    : "N/A",
            image: images.Month,
            alt: "Consistency",
            isNumber: false,
        },
    ];

    return (
        <div
            ref={profileRef}
            className={`@container w-full min-w-0 max-w-5xl ${
                isCapture ? "p-6" : "p-4 sm:p-6"
            } rounded-3xl text-center flex flex-col font-general border-2 shadow-lg transition-colors duration-300 ${theme.container}`}
        >
            <div className="flex flex-wrap items-center justify-between gap-2 @card-sm:gap-3 mb-4 pb-3 border-b border-neutral-400/25">
                {!isCapture && !isShareView && (
                    <ThemeSelector
                        selectedThemeId={selectedThemeId}
                        onSelectTheme={onSelectTheme}
                    />
                )}
                <span
                    className={`ml-auto text-right text-[11px] @card-sm:text-sm font-semibold tracking-wide uppercase ${theme.mutedText}`}
                >
                    GitHub Wrapped · {year}
                </span>
            </div>

            <CardHeader
                userData={userData}
                theme={theme}
                isShareView={isShareView}
                isCapture={isCapture}
                copied={copied}
                shareMenu={shareMenu}
                bgChange={bgChange}
                onToggleMenu={onToggleMenu}
                onCloseMenu={onCloseMenu}
                onCopyLink={onCopyLink}
                onDownload={onDownload}
                onNativeShare={onNativeShare}
            />

            <div className="mt-6 grid grid-cols-1 @card-sm:grid-cols-2 @card-lg:grid-cols-3 gap-4">
                {statCards.map((card) => (
                    <StatCard key={card.label} {...card} theme={theme} />
                ))}
            </div>

            <div className="mt-4 grid grid-cols-1 @card-lg:grid-cols-3 gap-4">
                <ActivityChart
                    monthlyActivity={stats.monthlyActivity}
                    mostActiveMonth={stats.mostActiveMonth}
                    theme={theme}
                    className="@card-lg:col-span-2"
                />

                <div
                    className={`@card-lg:col-span-1 border-2 rounded-2xl p-4 @card-sm:p-5 shadow-sm flex flex-col justify-between ${theme.tile}`}
                >
                    <div className="flex items-center justify-between mb-3">
                        <h3
                            className={`text-lg @card-sm:text-xl font-medium tracking-tight ${theme.mutedText}`}
                        >
                            Collaboration
                        </h3>
                        <span className={`text-xs font-medium ${theme.mutedText}`}>
                            PRs &amp; Issues
                        </span>
                    </div>

                    <WarmTooltipGroup openDelay={180} cooldown={350}>
                        <div className="flex flex-col gap-3 my-auto">
                            <WarmTooltip
                                content={`${stats.prsOpened} opened and ${stats.prsMerged} merged PRs in ${year}`}
                                className="w-full"
                            >
                                <div
                                    tabIndex={0}
                                    className="w-full border border-neutral-400/35 rounded-xl px-3.5 py-3 flex items-center justify-between gap-3 transition-colors hover:border-neutral-500/60 focus:outline-none"
                                >
                                    <div className="flex items-center gap-2.5 text-left min-w-0">
                                        <GoGitPullRequest
                                            className={`text-xl shrink-0 ${theme.pillAccent}`}
                                        />
                                        <div className="min-w-0">
                                            <p className="text-sm font-semibold">Pull Requests</p>
                                            <p className={`text-xs ${theme.mutedText}`}>
                                                {stats.prsMerged} merged
                                            </p>
                                        </div>
                                    </div>
                                    <span className="text-3xl font-semibold font-clash tracking-tighter shrink-0">
                                        {stats.prsOpened}
                                    </span>
                                </div>
                            </WarmTooltip>

                            <WarmTooltip
                                content={`${stats.issuesOpened} opened and ${stats.issuesClosed} closed issues in ${year}`}
                                className="w-full"
                            >
                                <div
                                    tabIndex={0}
                                    className="w-full border border-neutral-400/35 rounded-xl px-3.5 py-3 flex items-center justify-between gap-3 transition-colors hover:border-neutral-500/60 focus:outline-none"
                                >
                                    <div className="flex items-center gap-2.5 text-left min-w-0">
                                        <GoIssueOpened
                                            className={`text-xl shrink-0 ${theme.pillAccent}`}
                                        />
                                        <div className="min-w-0">
                                            <p className="text-sm font-semibold">Issues</p>
                                            <p className={`text-xs ${theme.mutedText}`}>
                                                {stats.issuesClosed} closed
                                            </p>
                                        </div>
                                    </div>
                                    <span className="text-3xl font-semibold font-clash tracking-tighter shrink-0">
                                        {stats.issuesOpened}
                                    </span>
                                </div>
                            </WarmTooltip>
                        </div>
                    </WarmTooltipGroup>
                </div>
            </div>

            <div className="mt-4">
                <LanguageBreakdown
                    topLanguageBreakdown={stats.topLanguageBreakdown}
                    theme={theme}
                />
            </div>

            <BadgesSection achievements={achievements} theme={theme} />
        </div>
    );
};

export default ProfileCard;

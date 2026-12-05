import React from "react";
import { MdOutlineStar, MdPerson } from "react-icons/md";
import { RiVerifiedBadgeFill } from "react-icons/ri";
import images from "../../assets/images";
import { withAvatarSize } from "../../services/github";
import ShareControls from "./ShareControls";

const CardHeader = ({
    userData,
    theme,
    isShareView,
    isCapture,
    copied,
    shareMenu,
    bgChange,
    onToggleMenu,
    onCloseMenu,
    onCopyLink,
    onDownload,
    onNativeShare,
}) => {
    return (
        <div className="flex flex-col @card-md:flex-row @card-md:items-center justify-between gap-4">
            <div className="flex items-center gap-3 @card-sm:gap-4 @card-md:pl-2 min-w-0 flex-1 group">
                <div className="flex items-center shrink-0 h-14 @card-sm:h-16 @card-md:h-20">
                    <img
                        src={images.BigLogo}
                        alt="GitHub Wrapper logo"
                        width="80"
                        height="80"
                        className="w-14 h-14 @card-sm:w-16 @card-sm:h-16 @card-md:w-20 @card-md:h-20 rounded-full bg-white p-1 object-cover shrink-0 shadow-xs"
                    />
                    <img
                        src={withAvatarSize(userData.avatar_url, 160)}
                        alt={`${userData.login} avatar`}
                        width="80"
                        height="80"
                        crossOrigin="anonymous"
                        className="w-14 h-14 @card-sm:w-16 @card-sm:h-16 @card-md:w-20 @card-md:h-20 -ml-5 @card-sm:-ml-6 @card-md:-ml-7 group-hover:ml-1 transition-all duration-300 object-cover rounded-full bg-white p-1 shrink-0 shadow-xs"
                    />
                </div>
                <div className="flex flex-col text-left min-w-0">
                    <div className="flex items-center gap-1.5 min-w-0">
                        <h2 className="text-xl @card-sm:text-2xl @card-md:text-3xl font-bold tracking-tight truncate">
                            {userData.name || userData.login}
                        </h2>
                        {userData.login === "thinakaranmanokaran" && (
                            <span
                                className={`${theme.verifiedColor} text-xl @card-md:text-2xl shrink-0`}
                                title="The one who built this"
                            >
                                <RiVerifiedBadgeFill />
                            </span>
                        )}
                    </div>
                    <p className={`text-sm @card-sm:text-base ${theme.mutedText} truncate`}>
                        @{userData.login}
                    </p>
                </div>
            </div>

            <div
                className={`flex flex-wrap items-center justify-between gap-x-4 gap-y-3 @card-md:flex-nowrap @card-md:justify-end @card-md:gap-6 shrink-0 relative pt-3 border-t ${theme.mobileDivider} @card-md:pt-0 @card-md:border-t-0`}
            >
                <div className="flex items-center gap-2 @card-sm:gap-3 @card-md:gap-4">
                    <div
                        className="flex items-center text-xl @card-sm:text-3xl @card-md:text-4xl font-bold gap-1"
                        title="Followers"
                    >
                        <MdPerson className="text-red-500 shrink-0" />
                        <span>{userData?.followers ?? 0}</span>
                    </div>
                    <div className={`h-6 @card-md:h-8 w-[1px] ${theme.divider}`} />
                    <div
                        className="flex items-center text-xl @card-sm:text-3xl @card-md:text-4xl font-bold gap-1"
                        title="Total repository stars"
                    >
                        <MdOutlineStar className="text-orange-400 shrink-0" />
                        <span>{userData?.total_repo_stars ?? 0}</span>
                    </div>
                </div>

                {!isShareView && !isCapture && (
                    <ShareControls
                        username={userData.login}
                        copied={copied}
                        shareMenu={shareMenu}
                        bgChange={bgChange}
                        theme={theme}
                        onToggleMenu={onToggleMenu}
                        onCloseMenu={onCloseMenu}
                        onCopyLink={onCopyLink}
                        onDownload={onDownload}
                        onNativeShare={onNativeShare}
                    />
                )}
            </div>
        </div>
    );
};

export default CardHeader;

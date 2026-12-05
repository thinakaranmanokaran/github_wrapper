import React from "react";
import {
    MdCheck,
    MdContentCopy,
    MdOutlineFileDownload,
    MdOutlineShare,
} from "react-icons/md";

const ShareControls = ({
    username,
    copied,
    shareMenu,
    bgChange,
    theme,
    onToggleMenu,
    onCloseMenu,
    onCopyLink,
    onDownload,
    onNativeShare,
}) => {
    return (
        <>
            <div className="download-btn ml-auto flex @card-md:hidden items-center gap-1.5 @card-sm:gap-2 text-base @card-sm:text-lg shrink-0">
                <button
                    type="button"
                    onClick={() => onCopyLink(username)}
                    aria-label="Copy share link"
                    title={copied ? "Copied!" : "Copy share link"}
                    className={`shadow-sm p-2 @card-sm:p-2.5 rounded-xl cursor-pointer active:scale-95 transition ${theme.actionBtn}`}
                >
                    {copied ? (
                        <MdCheck className="text-green-600" />
                    ) : (
                        <MdContentCopy />
                    )}
                </button>
                <button
                    type="button"
                    onClick={onDownload}
                    aria-label="Download card as PNG"
                    title="Download PNG"
                    className={`shadow-sm p-2 @card-sm:p-2.5 rounded-xl cursor-pointer active:scale-95 transition ${theme.actionBtn}`}
                >
                    <MdOutlineFileDownload />
                </button>
                <button
                    type="button"
                    onClick={() => onNativeShare(username)}
                    aria-label="Share profile"
                    title="Share"
                    className={`shadow-sm p-2 @card-sm:p-2.5 rounded-xl cursor-pointer active:scale-95 transition ${theme.actionBtn}`}
                >
                    <MdOutlineShare />
                </button>
            </div>

            <div className="download-btn hidden @card-md:block relative">
                <button
                    type="button"
                    onClick={onToggleMenu}
                    aria-expanded={shareMenu}
                    aria-haspopup="menu"
                    className={`${theme.pillBg} px-8 py-3 rounded-full shadow-sm cursor-pointer before:content-[''] before:absolute before:inset-0 before:bg-white/25 before:pointer-events-none relative before:-rotate-45 before:-translate-x-full hover:before:translate-x-full transition-all duration-1000 before:w-40 overflow-hidden before:transition-all before:duration-[1.5s] z-20 ${
                        bgChange ? "outline-8 outline-white" : ""
                    }`}
                >
                    {copied ? "Copied!" : "Share"}
                </button>

                {shareMenu && (
                    <div
                        role="menu"
                        className="bg-white text-neutral-900 absolute right-0 shadow-lg border border-neutral-200 top-16 z-30 rounded-2xl flex flex-col p-2 min-w-44 whitespace-nowrap text-left"
                    >
                        <button
                            type="button"
                            role="menuitem"
                            className="px-4 py-2 text-sm font-medium transition-colors duration-200 cursor-pointer hover:bg-neutral-200 rounded-xl text-left"
                            onClick={() => onCopyLink(username)}
                        >
                            Copy Share Link
                        </button>
                        <button
                            type="button"
                            role="menuitem"
                            onClick={() => {
                                onCloseMenu();
                                onDownload();
                            }}
                            className="px-4 py-2 text-sm font-medium transition-colors duration-200 cursor-pointer hover:bg-neutral-200 rounded-xl text-left"
                        >
                            Download PNG
                        </button>
                        <button
                            type="button"
                            role="menuitem"
                            className="px-4 py-2 text-sm font-medium transition-colors duration-200 cursor-pointer hover:bg-neutral-200 rounded-xl text-left"
                            onClick={() => onNativeShare(username)}
                        >
                            Share
                        </button>
                    </div>
                )}

                {bgChange && (
                    <div
                        onClick={onCloseMenu}
                        aria-hidden="true"
                        className="bg-neutral-500/40 fixed z-10 inset-0"
                    />
                )}
            </div>
        </>
    );
};

export default ShareControls;

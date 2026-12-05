import React from "react";

const CardSkeleton = () => {
    return (
        <div className="w-full max-w-5xl p-4 sm:p-6 rounded-3xl text-center flex flex-col font-general border-2 border-neutral-300 animate-skull shadow-lg bg-gradient-to-b from-neutral-200 to-white">
            <div className="flex items-center justify-between gap-3 mb-4 pb-3 border-b border-neutral-400/25">
                <div className="h-4 w-36 rounded-lg bg-neutral-300" />
                <div className="h-6 w-28 rounded-full bg-neutral-300" />
            </div>

            <div className="flex flex-col md:flex-row md:items-center justify-between gap-4">
                <div className="flex items-center gap-3 sm:gap-4 md:pl-2">
                    <div className="flex items-center shrink-0 h-14 sm:h-16 md:h-20">
                        <div className="w-14 h-14 sm:w-16 sm:h-16 md:w-20 md:h-20 rounded-full bg-neutral-300 p-1 shrink-0" />
                        <div className="w-14 h-14 sm:w-16 sm:h-16 md:w-20 md:h-20 -ml-5 sm:-ml-6 md:-ml-7 rounded-full bg-neutral-200 border-2 border-white p-1 shrink-0" />
                    </div>
                    <div className="flex flex-col justify-center text-left gap-2">
                        <div className="h-5 w-36 md:h-7 md:w-48 rounded-xl bg-neutral-300" />
                        <div className="h-4 w-24 md:h-4 md:w-32 rounded-xl bg-neutral-300" />
                    </div>
                </div>
                <div className="flex items-center justify-between md:justify-end gap-4 pt-3 border-t border-neutral-300/70 md:pt-0 md:border-t-0">
                    <div className="h-8 w-32 rounded-xl bg-neutral-300" />
                    <div className="h-10 w-28 rounded-full bg-neutral-300" />
                </div>
            </div>

            <div className="mt-6 grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4">
                {Array.from({ length: 6 }).map((_, index) => (
                    <div
                        key={index}
                        className="border-2 relative w-full h-44 sm:h-48 md:h-52 border-neutral-300 p-4 rounded-2xl shadow-sm overflow-hidden before:content-[''] before:h-[1000px] before:w-20 before:-translate-y-1/2 before:top-1/2 before:bg-light/80 before:rotate-45 before:-translate-x-[100%] before:absolute before:animate-skullslide"
                    />
                ))}
            </div>

            <div className="mt-4 grid grid-cols-1 lg:grid-cols-3 gap-4">
                <div className="lg:col-span-2 border-2 relative w-full h-56 border-neutral-300 p-4 rounded-2xl shadow-sm overflow-hidden" />
                <div className="lg:col-span-1 border-2 relative w-full h-56 border-neutral-300 p-4 rounded-2xl shadow-sm overflow-hidden" />
            </div>

            <div className="mt-4 border-2 relative w-full h-36 border-neutral-300 p-4 rounded-2xl shadow-sm overflow-hidden" />

            <div className="mt-10 md:mt-14 w-full flex flex-col items-center gap-4">
                <div className="h-8 w-36 rounded-xl bg-neutral-300" />
                <div className="flex gap-2.5 flex-wrap justify-center max-w-3xl mx-auto">
                    {Array.from({ length: 6 }).map((_, index) => (
                        <div
                            key={index}
                            className="h-10 w-36 rounded-full bg-neutral-300"
                        />
                    ))}
                </div>
            </div>
        </div>
    );
};

export default CardSkeleton;

import React from "react";
import { THEME_LIST } from "../../utils/themes";
import { WarmTooltip, WarmTooltipGroup } from "../ui/WarmTooltip";

const ThemeSelector = ({ selectedThemeId, onSelectTheme }) => {
    return (
        <WarmTooltipGroup openDelay={180} cooldown={300}>
            <div
                className="download-btn flex items-center gap-1.5 @card-sm:gap-2"
                role="group"
                aria-label="Select card theme"
            >
                {THEME_LIST.map((item) => {
                    const active = item.id === selectedThemeId;
                    return (
                        <WarmTooltip
                            key={item.id}
                            content={`${item.label} theme`}
                            position="bottom"
                        >
                            <button
                                type="button"
                                onClick={() => onSelectTheme(item.id)}
                                aria-label={`${item.label} theme`}
                                aria-pressed={active}
                                className={`w-5 h-5 @card-sm:w-6 @card-sm:h-6 rounded-full border-2 cursor-pointer transition-transform ${item.swatch} ${
                                    active
                                        ? "scale-115 ring-2 ring-offset-2 ring-neutral-900 dark:ring-white"
                                        : "opacity-80 hover:opacity-100 hover:scale-105"
                                }`}
                            />
                        </WarmTooltip>
                    );
                })}
            </div>
        </WarmTooltipGroup>
    );
};

export default ThemeSelector;

import React, {
    createContext,
    useCallback,
    useContext,
    useEffect,
    useRef,
    useState,
} from "react";

const WarmTooltipContext = createContext(null);

/**
 * Coordinates grouped tooltip "warmth": the first hover waits briefly,
 * then adjacent sibling triggers open instantaneously as the pointer glides.
 */
export const WarmTooltipGroup = ({
    children,
    openDelay = 220,
    cooldown = 350,
}) => {
    const [isWarm, setIsWarm] = useState(false);
    const coolTimerRef = useRef(null);

    useEffect(() => {
        return () => clearTimeout(coolTimerRef.current);
    }, []);

    const markWarm = useCallback(() => {
        clearTimeout(coolTimerRef.current);
        setIsWarm(true);
    }, []);

    const scheduleCool = useCallback(() => {
        clearTimeout(coolTimerRef.current);
        coolTimerRef.current = setTimeout(() => {
            setIsWarm(false);
        }, cooldown);
    }, [cooldown]);

    return (
        <WarmTooltipContext.Provider
            value={{ isWarm, openDelay, markWarm, scheduleCool }}
        >
            {children}
        </WarmTooltipContext.Provider>
    );
};

export const WarmTooltip = ({
    content,
    children,
    className = "",
    style,
    position = "top",
}) => {
    const group = useContext(WarmTooltipContext);
    const [visible, setVisible] = useState(false);
    const openTimerRef = useRef(null);

    useEffect(() => {
        return () => clearTimeout(openTimerRef.current);
    }, []);

    const handleEnter = () => {
        clearTimeout(openTimerRef.current);
        if (!content) return;

        if (!group || group.isWarm) {
            group?.markWarm();
            setVisible(true);
            return;
        }

        openTimerRef.current = setTimeout(() => {
            group.markWarm();
            setVisible(true);
        }, group.openDelay);
    };

    const handleLeave = () => {
        clearTimeout(openTimerRef.current);
        setVisible(false);
        group?.scheduleCool();
    };

    const posClasses =
        position === "bottom"
            ? "top-full mt-2.5"
            : "bottom-full mb-2.5";

    const arrowClasses =
        position === "bottom"
            ? "-top-1 rotate-45"
            : "-bottom-1 rotate-45";

    return (
        <div
            style={style}
            className={`relative inline-flex ${className}`}
            onMouseEnter={handleEnter}
            onMouseLeave={handleLeave}
            onFocus={handleEnter}
            onBlur={handleLeave}
        >
            {children}

            <div
                role="tooltip"
                aria-hidden={!visible}
                className={`download-btn pointer-events-none absolute left-1/2 -translate-x-1/2 ${posClasses} z-50 px-3 py-1.5 rounded-lg bg-neutral-900 text-white border border-neutral-700/80 text-xs font-medium shadow-lg whitespace-nowrap transition-all duration-150 ease-out origin-bottom ${
                    visible
                        ? "opacity-100 translate-y-0 scale-100"
                        : "opacity-0 translate-y-1 scale-95"
                }`}
            >
                {content}
                <span
                    aria-hidden="true"
                    className={`absolute left-1/2 -translate-x-1/2 w-2 h-2 bg-neutral-900 ${arrowClasses}`}
                />
            </div>
        </div>
    );
};

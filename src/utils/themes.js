/**
 * Card visual themes preserving the signature GitHub Wrapper aesthetic
 * while guaranteeing WCAG AA (>= 4.5:1) contrast across all elements.
 */
export const CARD_THEMES = {
    classic: {
        id: "classic",
        label: "Classic",
        swatch: "bg-neutral-300 border-neutral-500",
        swatchRing: "ring-neutral-900 ring-offset-neutral-200",
        container:
            "border-neutral-300 bg-gradient-to-b from-neutral-200 to-white text-neutral-900",
        tile: "border-neutral-300 bg-white/40",
        mutedText: "text-neutral-600",
        divider: "bg-neutral-400",
        mobileDivider: "border-neutral-300/70",
        pillBg: "bg-black text-white shadow-black",
        pillAccent: "text-orange-500",
        barTrack: "bg-neutral-300/70",
        barFill: "bg-neutral-800",
        barPeak: "bg-orange-500",
        verifiedColor: "text-blue-600",
        actionBtn: "bg-white text-neutral-900 hover:bg-neutral-100",
        yearPillActive: "bg-black text-white",
        yearPillInactive: "bg-white/80 text-neutral-700 hover:bg-white",
    },
    midnight: {
        id: "midnight",
        label: "Midnight",
        swatch: "bg-neutral-900 border-neutral-600",
        swatchRing: "ring-white ring-offset-neutral-900",
        container:
            "border-neutral-700 bg-gradient-to-b from-neutral-900 to-neutral-950 text-neutral-100",
        tile: "border-neutral-700 bg-neutral-800/60",
        mutedText: "text-neutral-300",
        divider: "bg-neutral-600",
        mobileDivider: "border-neutral-700",
        pillBg: "bg-white text-neutral-950 shadow-black/50",
        pillAccent: "text-orange-400",
        barTrack: "bg-neutral-700/70",
        barFill: "bg-neutral-300",
        barPeak: "bg-orange-400",
        verifiedColor: "text-sky-400",
        actionBtn: "bg-neutral-800 text-neutral-100 hover:bg-neutral-700",
        yearPillActive: "bg-white text-neutral-950",
        yearPillInactive: "bg-neutral-800 text-neutral-200 hover:bg-neutral-700",
    },
    sunset: {
        id: "sunset",
        label: "Sunset",
        swatch: "bg-amber-200 border-orange-400",
        swatchRing: "ring-neutral-900 ring-offset-orange-100",
        container:
            "border-orange-200 bg-gradient-to-b from-orange-100 via-amber-50 to-white text-neutral-900",
        tile: "border-orange-200/90 bg-white/55",
        mutedText: "text-neutral-700",
        divider: "bg-orange-300",
        mobileDivider: "border-orange-200",
        pillBg: "bg-neutral-900 text-white shadow-orange-950/30",
        pillAccent: "text-orange-600",
        barTrack: "bg-orange-200/70",
        barFill: "bg-neutral-800",
        barPeak: "bg-orange-600",
        verifiedColor: "text-blue-600",
        actionBtn: "bg-white text-neutral-900 hover:bg-orange-50",
        yearPillActive: "bg-neutral-900 text-white",
        yearPillInactive: "bg-white/80 text-neutral-800 hover:bg-white",
    },
    emerald: {
        id: "emerald",
        label: "Emerald",
        swatch: "bg-emerald-200 border-emerald-500",
        swatchRing: "ring-neutral-900 ring-offset-emerald-100",
        container:
            "border-emerald-200 bg-gradient-to-b from-emerald-100 via-teal-50 to-white text-neutral-900",
        tile: "border-emerald-200/90 bg-white/55",
        mutedText: "text-neutral-700",
        divider: "bg-emerald-300",
        mobileDivider: "border-emerald-200",
        pillBg: "bg-neutral-900 text-white shadow-emerald-950/30",
        pillAccent: "text-emerald-700",
        barTrack: "bg-emerald-200/70",
        barFill: "bg-neutral-800",
        barPeak: "bg-emerald-600",
        verifiedColor: "text-blue-600",
        actionBtn: "bg-white text-neutral-900 hover:bg-emerald-50",
        yearPillActive: "bg-neutral-900 text-white",
        yearPillInactive: "bg-white/80 text-neutral-800 hover:bg-white",
    },
};

export const THEME_LIST = Object.values(CARD_THEMES);

export const THEME_QUERY_KEY = "theme";

/** Theme used when the viewer has no explicit preference in the URL. */
export const DEFAULT_THEME_BY_SCHEME = {
    light: "classic",
    dark: "midnight",
};

export const getThemeIdFromValue = (value) => {
    if (value === null || value === undefined) return null;

    const id = String(value).trim().toLowerCase();
    return Object.prototype.hasOwnProperty.call(CARD_THEMES, id) ? id : null;
};

export const getPreferredThemeId = () => {
    if (typeof window === "undefined" || typeof window.matchMedia !== "function") {
        return DEFAULT_THEME_BY_SCHEME.light;
    }

    return window.matchMedia("(prefers-color-scheme: dark)").matches
        ? DEFAULT_THEME_BY_SCHEME.dark
        : DEFAULT_THEME_BY_SCHEME.light;
};

export const LANGUAGE_COLORS = [
    "#171717",
    "#f97316",
    "#2563eb",
    "#059669",
    "#7c3aed",
];

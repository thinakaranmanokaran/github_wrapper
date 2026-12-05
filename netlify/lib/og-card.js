import { MONTH_LABELS } from "../../src/utils/stats.js";
import { LANGUAGE_COLORS } from "../../src/utils/themes.js";
import { getWrappedYear } from "../../src/utils/year.js";

const WIDTH = 1200;
const HEIGHT = 630;

const THEME = {
    pageBg: "#f5f5f5",
    cardBg: "linear-gradient(180deg, #e5e5e5 0%, #ffffff 100%)",
    border: "#d4d4d4",
    text: "#171717",
    muted: "#525252",
    divider: "#a3a3a3",
    tileBg: "rgba(255, 255, 255, 0.45)",
    barTrack: "rgba(212, 212, 212, 0.72)",
    barFill: "#262626",
    barPeak: "#f97316",
    accent: "#f97316",
    person: "#ef4444",
    star: "#fb923c",
    shadow: "0 1px 2px rgba(0, 0, 0, 0.05)",
};

const el = (type, style, ...children) => {
    const flatChildren = children
        .flat(Infinity)
        .filter(
            (child) =>
                child !== null && child !== undefined && child !== false
        );

    return {
        type,
        props: {
            style,
            children:
                flatChildren.length === 1 ? flatChildren[0] : flatChildren,
        },
    };
};

const img = (src, width, height, style = {}) => ({
    type: "img",
    props: {
        src,
        width,
        height,
        style: {
            width: `${width}px`,
            height: `${height}px`,
            objectFit: "contain",
            ...style,
        },
    },
});

const EMOJI_RE = /[\p{Extended_Pictographic}\p{Emoji_Modifier}\uFE0F\u200D]/gu;
const UNSUPPORTED_SCRIPT_RE = /[^\p{Script=Latin}\p{N}\p{P}\p{Z}\p{S}]/gu;

function cleanText(value, maxLength) {
    const characters = Array.from(
        String(value ?? "")
            .replace(/<[^>]*>/g, "")
            .replace(EMOJI_RE, "")
            .replace(UNSUPPORTED_SCRIPT_RE, "")
            .replace(/[\u3000-\u303F\uFF00-\uFFEF]/g, "")
            .replace(/\s*[（(]\s*[)）]\s*/g, " ")
            .replace(/\s+/g, " ")
            .trim()
    );

    if (characters.length <= maxLength) return characters.join("");
    return `${characters.slice(0, maxLength - 1).join("").trimEnd()}…`;
}

function svgIcon(path, color, size) {
    const svg = `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 24 24" width="${size}" height="${size}"><path fill="${color}" d="${path}"/></svg>`;
    return `data:image/svg+xml;charset=utf-8,${encodeURIComponent(svg)}`;
}

const PERSON_PATH =
    "M12 12c2.21 0 4-1.79 4-4s-1.79-4-4-4-4 1.79-4 4 1.79 4 4 4zm0 2c-2.67 0-8 1.34-8 4v2h16v-2c0-2.66-5.33-4-8-4z";
const STAR_PATH =
    "M12 17.27 18.18 21l-1.64-7.03L22 9.24l-7.19-.61L12 2 9.19 8.63 2 9.24l5.46 4.73L5.82 21 12 17.27z";
const VERIFIED_PATH =
    "M10.007 2.10377C8.60544 1.65006 7.08181 2.28116 6.41156 3.59306L5.60578 5.17023C5.51004 5.35763 5.35763 5.51004 5.17023 5.60578L3.59306 6.41156C2.28116 7.08181 1.65006 8.60544 2.10377 10.007L2.64923 11.692C2.71404 11.8922 2.71404 12.1078 2.64923 12.308L2.10377 13.993C1.65006 15.3946 2.28116 16.9182 3.59306 17.5885L5.17023 18.3942C5.35763 18.49 5.51004 18.6424 5.60578 18.8298L6.41156 20.407C7.08181 21.7189 8.60544 22.35 10.007 21.8963L11.692 21.3508C11.8922 21.286 12.1078 21.286 12.308 21.3508L13.993 21.8963C15.3946 22.35 16.9182 21.7189 17.5885 20.407L18.3942 18.8298C18.49 18.6424 18.6424 18.49 18.8298 18.3942L20.407 17.5885C21.7189 16.9182 22.35 15.3946 21.8963 13.993L21.3508 12.308C21.286 12.1078 21.286 11.8922 21.3508 11.692L21.8963 10.007C22.35 8.60544 21.7189 7.08181 20.407 6.41156L18.8298 5.60578C18.6424 5.51004 18.49 5.35763 18.3942 5.17023L17.5885 3.59306C16.9182 2.28116 15.3946 1.65006 13.993 2.10377L12.308 2.64923C12.1078 2.71403 11.8922 2.71404 11.692 2.64923L10.007 2.10377ZM6.75977 11.7573L8.17399 10.343L11.0024 13.1715L16.6593 7.51465L18.0735 8.92886L11.0024 15.9999L6.75977 11.7573Z";

const MONTH_FULL_LABELS = [
    "January",
    "February",
    "March",
    "April",
    "May",
    "June",
    "July",
    "August",
    "September",
    "October",
    "November",
    "December",
];

function statNumberSize(value) {
    const length = String(value).length;
    if (length <= 3) return 66;
    if (length === 4) return 58;
    if (length === 5) return 50;
    if (length === 6) return 44;
    if (length === 7) return 38;
    return 32;
}

function statTextSize(value) {
    const length = cleanText(value, 22).length;
    if (length <= 10) return 30;
    if (length <= 16) return 27;
    if (length <= 20) return 24;
    return 22;
}

function headerCounter(icon, value) {
    return el(
        "div",
        {
            display: "flex",
            alignItems: "center",
        },
        img(icon, 27, 27, {
            objectFit: "contain",
            marginRight: 7,
        }),
        el(
            "div",
            {
                display: "flex",
                fontFamily: "GeneralSans",
                fontWeight: 700,
                fontSize: 34,
                letterSpacing: -1,
                lineHeight: 1,
                color: THEME.text,
            },
            String(value)
        )
    );
}

function statTile({ label, value, icon, isNumber, hanging }) {
    const text = isNumber ? String(value) : cleanText(value, 22);

    return el(
        "div",
        {
            display: "flex",
            flexDirection: "column",
            justifyContent: "space-between",
            alignItems: "flex-start",
            position: "relative",
            overflow: "hidden",
            flex: 1,
            height: "120px",
            padding: "14px 16px",
            boxSizing: "border-box",
            border: `2px solid ${THEME.border}`,
            borderRadius: "16px",
            backgroundColor: THEME.tileBg,
            boxShadow: THEME.shadow,
        },
        el(
            "div",
            {
                display: "flex",
                fontSize: 18,
                fontWeight: 500,
                letterSpacing: -0.2,
                color: THEME.muted,
                paddingRight: 70,
                zIndex: 1,
            },
            label
        ),
        el(
            "div",
            {
                display: "flex",
                fontFamily: isNumber ? "Clash" : "GeneralSans",
                fontWeight: isNumber ? 600 : 500,
                fontSize: isNumber ? statNumberSize(value) : statTextSize(value),
                letterSpacing: isNumber ? -2.4 : -0.5,
                lineHeight: 1,
                color: THEME.text,
                maxWidth: "100%",
                zIndex: 1,
            },
            text
        ),
        img(icon, 64, 64, {
            position: "absolute",
            objectFit: "contain",
            top: hanging ? "-2px" : "12px",
            right: hanging ? "4px" : "14px",
        })
    );
}

function activityBars(monthlyActivity, mostActiveMonth) {
    const maxCount = Math.max(...monthlyActivity, 1);
    const total = monthlyActivity.reduce((sum, count) => sum + count, 0);

    return {
        total,
        element: el(
            "div",
            {
                display: "flex",
                alignItems: "flex-end",
                width: "100%",
                height: "82px",
                gap: "6px",
            },
            MONTH_LABELS.map((month, index) => {
                const count = monthlyActivity[index] || 0;
                const height =
                    count > 0
                        ? Math.max(Math.round((count / maxCount) * 68), 8)
                        : 3;
                const isPeak = count > 0 && index === mostActiveMonth;

                return el(
                    "div",
                    {
                        display: "flex",
                        flexDirection: "column",
                        alignItems: "center",
                        justifyContent: "flex-end",
                        flex: 1,
                        height: "82px",
                    },
                    el(
                        "div",
                        {
                            display: "flex",
                            alignItems: "flex-end",
                            width: "100%",
                            flex: 1,
                        },
                        el("div", {
                            display: "flex",
                            width: "100%",
                            height: `${height}px`,
                            borderTopLeftRadius: "6px",
                            borderTopRightRadius: "6px",
                            backgroundColor:
                                count === 0
                                    ? THEME.barTrack
                                    : isPeak
                                      ? THEME.barPeak
                                      : THEME.barFill,
                        })
                    ),
                    el(
                        "div",
                        {
                            display: "flex",
                            marginTop: 4,
                            fontSize: 9,
                            fontWeight: 500,
                            color: THEME.muted,
                        },
                        month
                    )
                );
            })
        ),
    };
}

function activityTile(stats) {
    const { total, element } = activityBars(
        stats.monthlyActivity,
        stats.mostActiveMonth
    );
    const peakLabel =
        total > 0 && stats.mostActiveMonth !== null
            ? MONTH_LABELS[stats.mostActiveMonth]
            : null;

    return el(
        "div",
        {
            display: "flex",
            flexDirection: "column",
            width: "500px",
            height: "156px",
            padding: "14px 16px",
            boxSizing: "border-box",
            border: `2px solid ${THEME.border}`,
            borderRadius: "16px",
            backgroundColor: THEME.tileBg,
            boxShadow: THEME.shadow,
        },
        el(
            "div",
            {
                display: "flex",
                alignItems: "center",
                justifyContent: "space-between",
                width: "100%",
                marginBottom: 6,
            },
            el(
                "div",
                {
                    display: "flex",
                    fontSize: 18,
                    fontWeight: 500,
                    letterSpacing: -0.2,
                    color: THEME.muted,
                },
                "Monthly Activity"
            ),
            el(
                "div",
                {
                    display: "flex",
                    alignItems: "center",
                },
                peakLabel
                    ? el(
                          "div",
                          {
                              display: "flex",
                              padding: "2px 9px",
                              marginRight: 8,
                              borderRadius: "999px",
                              border: "1px solid rgba(163,163,163,0.4)",
                              backgroundColor: "rgba(255,255,255,0.55)",
                              fontSize: 10,
                              fontWeight: 500,
                              color: "#262626",
                          },
                          `Peak: ${peakLabel}`
                      )
                    : null,
                el(
                    "div",
                    {
                        display: "flex",
                        fontSize: 11,
                        fontWeight: 500,
                        color: THEME.muted,
                    },
                    total > 0 ? `${total} contributions` : "No activity"
                )
            )
        ),
        element
    );
}

function languageTile(stats) {
    const breakdown = stats.topLanguageBreakdown || [];
    const primary = breakdown[0];

    return el(
        "div",
        {
            display: "flex",
            flexDirection: "column",
            width: "320px",
            height: "156px",
            padding: "14px 16px",
            boxSizing: "border-box",
            border: `2px solid ${THEME.border}`,
            borderRadius: "16px",
            backgroundColor: THEME.tileBg,
            boxShadow: THEME.shadow,
        },
        el(
            "div",
            {
                display: "flex",
                alignItems: "baseline",
                justifyContent: "space-between",
                width: "100%",
            },
            el(
                "div",
                {
                    display: "flex",
                    fontSize: 18,
                    fontWeight: 500,
                    letterSpacing: -0.2,
                    color: THEME.muted,
                },
                "Top Languages"
            ),
            el(
                "div",
                {
                    display: "flex",
                    fontSize: 9.5,
                    fontWeight: 500,
                    color: THEME.muted,
                },
                primary
                    ? `${cleanText(primary.name, 12)} leads at ${primary.percentage}%`
                    : "No data"
            )
        ),
        el(
            "div",
            {
                display: "flex",
                width: "100%",
                height: "12px",
                padding: "2px",
                boxSizing: "border-box",
                marginTop: 7,
                marginBottom: 8,
                borderRadius: "999px",
                backgroundColor: THEME.barTrack,
                gap: "2px",
            },
            breakdown.length > 0
                ? breakdown.map((language, index) =>
                      el("div", {
                          display: "flex",
                          height: "100%",
                          flexGrow: Math.max(language.percentage, 2),
                          borderRadius: "999px",
                          backgroundColor:
                              LANGUAGE_COLORS[index % LANGUAGE_COLORS.length],
                      })
                  )
                : el("div", {
                      display: "flex",
                      height: "100%",
                      width: "100%",
                      borderRadius: "999px",
                      backgroundColor: THEME.barTrack,
                  })
        ),
        el(
            "div",
            {
                display: "flex",
                flexWrap: "wrap",
                width: "100%",
                columnGap: "8px",
                rowGap: "4px",
            },
            breakdown.map((language, index) =>
                el(
                    "div",
                    {
                        display: "flex",
                        alignItems: "center",
                        width: "138px",
                        height: "20px",
                        padding: "2px 6px",
                        boxSizing: "border-box",
                        border: "1px solid rgba(163, 163, 163, 0.35)",
                        borderRadius: "8px",
                    },
                    el("div", {
                        display: "flex",
                        width: "7px",
                        height: "7px",
                        borderRadius: "4px",
                        marginRight: 5,
                        backgroundColor:
                            LANGUAGE_COLORS[index % LANGUAGE_COLORS.length],
                    }),
                    el(
                        "div",
                        {
                            display: "flex",
                            fontSize: 10,
                            fontWeight: 500,
                            color: THEME.text,
                            marginRight: 4,
                        },
                        cleanText(language.name, 12)
                    ),
                    el(
                        "div",
                        {
                            display: "flex",
                            marginLeft: "auto",
                            fontFamily: "Clash",
                            fontWeight: 600,
                            fontSize: 10,
                            color: THEME.muted,
                        },
                        `${language.percentage}%`
                    )
                )
            )
        )
    );
}

function badgesTile(achievements) {
    const badges = achievements.slice(0, 3);

    return el(
        "div",
        {
            display: "flex",
            flexDirection: "column",
            alignItems: "center",
            flex: 1,
            height: "156px",
            padding: "14px 16px",
            boxSizing: "border-box",
            border: `2px solid ${THEME.border}`,
            borderRadius: "16px",
            backgroundColor: THEME.tileBg,
            boxShadow: THEME.shadow,
        },
        el(
            "div",
            {
                display: "flex",
                alignItems: "center",
                fontSize: 17,
                fontWeight: 500,
                letterSpacing: -0.2,
                color: THEME.text,
                marginBottom: 8,
            },
            el(
                "div",
                {
                    display: "flex",
                    color: THEME.accent,
                    marginRight: 4,
                    fontSize: 18,
                    fontWeight: 700,
                },
                "#"
            ),
            "Badges"
        ),
        el(
            "div",
            {
                display: "flex",
                flexDirection: "column",
                alignItems: "center",
                width: "100%",
                gap: "5px",
            },
            badges.map((badge) =>
                el(
                    "div",
                    {
                        display: "flex",
                        padding: "6px 12px",
                        borderRadius: "999px",
                        backgroundColor: "#171717",
                        color: "#ffffff",
                        fontSize: 11,
                        fontWeight: 500,
                        letterSpacing: 0.1,
                    },
                    cleanText(
                        typeof badge === "string" ? badge : badge.label,
                        22
                    )
                )
            )
        )
    );
}

function avatarElement(avatarDataUrl, userData) {
    if (avatarDataUrl) {
        return img(avatarDataUrl, 64, 64, {
            borderRadius: "32px",
            objectFit: "cover",
        });
    }

    const initial =
        cleanText(userData.name || userData.login, 1).toUpperCase() || "G";

    return el(
        "div",
        {
            display: "flex",
            alignItems: "center",
            justifyContent: "center",
            width: "64px",
            height: "64px",
            borderRadius: "32px",
            backgroundColor: THEME.accent,
            color: "#ffffff",
            fontFamily: "Clash",
            fontWeight: 700,
            fontSize: 28,
        },
        initial
    );
}

function logoAvatarGroup(userData, avatarDataUrl, assets) {
    const ring = {
        display: "flex",
        alignItems: "center",
        justifyContent: "center",
        width: "74px",
        height: "74px",
        borderRadius: "37px",
        backgroundColor: "#ffffff",
        boxShadow: THEME.shadow,
        boxSizing: "border-box",
        padding: "4px",
    };

    return el(
        "div",
        {
            display: "flex",
            alignItems: "center",
            flexShrink: 0,
        },
        el(
            "div",
            ring,
            img(assets.logo, 64, 64, {
                borderRadius: "32px",
                objectFit: "cover",
            })
        ),
        el(
            "div",
            { ...ring, marginLeft: "-22px" },
            avatarElement(avatarDataUrl, userData)
        )
    );
}

function header(userData, stats, avatarDataUrl, assets) {
    const login = userData.login;
    const name = cleanText(userData.name || login, 30) || login;

    return el(
        "div",
        {
            display: "flex",
            alignItems: "center",
            justifyContent: "space-between",
            width: "100%",
            height: "74px",
            flexShrink: 0,
        },
        el(
            "div",
            {
                display: "flex",
                alignItems: "center",
                flex: 1,
            },
            logoAvatarGroup(userData, avatarDataUrl, assets),
            el(
                "div",
                {
                    display: "flex",
                    flexDirection: "column",
                    justifyContent: "center",
                    marginLeft: 12,
                },
                el(
                    "div",
                    {
                        display: "flex",
                        alignItems: "center",
                    },
                    el(
                        "div",
                        {
                            display: "flex",
                            fontFamily: "GeneralSans",
                            fontWeight: 700,
                            fontSize: 29,
                            letterSpacing: -0.7,
                            lineHeight: 1.1,
                            color: THEME.text,
                        },
                        name
                    ),
                    login === "thinakaranmanokaran"
                        ? img(svgIcon(VERIFIED_PATH, "#2563eb", 20), 20, 20, {
                              marginLeft: 6,
                          })
                        : null
                ),
                el(
                    "div",
                    {
                        display: "flex",
                        marginTop: 3,
                        fontSize: 16,
                        fontWeight: 500,
                        color: THEME.muted,
                    },
                    `@${login}`
                )
            )
        ),
        el(
            "div",
            {
                display: "flex",
                alignItems: "center",
                flexShrink: 0,
            },
            headerCounter(
                svgIcon(PERSON_PATH, THEME.person, 27),
                userData.followers ?? 0
            ),
            el("div", {
                display: "flex",
                width: "1px",
                height: "30px",
                margin: "0 14px",
                backgroundColor: THEME.divider,
            }),
            headerCounter(
                svgIcon(STAR_PATH, THEME.star, 27),
                userData.total_repo_stars ?? stats.totalRepoStars ?? 0
            )
        )
    );
}

export function buildCard({
    userData,
    stats,
    achievements,
    avatarDataUrl,
    assets,
}) {
    const year = stats.year || getWrappedYear();
    const topLanguage = stats.topLanguages[0]?.[0] || "N/A";
    const consistency =
        stats.totalCommits > 0 && stats.mostActiveMonth !== null
            ? MONTH_FULL_LABELS[stats.mostActiveMonth]
            : "N/A";

    return el(
        "div",
        {
            display: "flex",
            width: `${WIDTH}px`,
            height: `${HEIGHT}px`,
            backgroundColor: THEME.pageBg,
            fontFamily: "GeneralSans",
            color: THEME.text,
        },
        el(
            "div",
            {
                display: "flex",
                flexDirection: "column",
                width: "1160px",
                height: "590px",
                margin: "20px",
                padding: "22px 26px",
                boxSizing: "border-box",
                border: `2px solid ${THEME.border}`,
                borderRadius: "24px",
                backgroundImage: THEME.cardBg,
                boxShadow: "0 4px 6px rgba(0, 0, 0, 0.04)",
                justifyContent: "space-between",
            },
            el(
                "div",
                {
                    display: "flex",
                    justifyContent: "flex-end",
                    alignItems: "center",
                    width: "100%",
                    height: "30px",
                    paddingBottom: "10px",
                    boxSizing: "border-box",
                    borderBottom: "1px solid rgba(163, 163, 163, 0.25)",
                    flexShrink: 0,
                },
                el(
                    "div",
                    {
                        display: "flex",
                        fontSize: 11,
                        fontWeight: 600,
                        letterSpacing: 1.7,
                        color: THEME.muted,
                    },
                    `GITHUB WRAPPED · ${year}`
                )
            ),
            header(userData, stats, avatarDataUrl, assets),
            el(
                "div",
                {
                    display: "flex",
                    flexDirection: "column",
                    width: "100%",
                    height: "252px",
                    gap: "12px",
                    flexShrink: 0,
                },
                el(
                    "div",
                    {
                        display: "flex",
                        width: "100%",
                        gap: "12px",
                        flex: 1,
                    },
                    statTile({
                        label: "Active Repos",
                        value: stats.activeRepos.length,
                        icon: assets.trophy,
                        isNumber: true,
                    }),
                    statTile({
                        label: "Commits",
                        value: stats.totalCommits,
                        icon: assets.projects,
                        isNumber: true,
                    }),
                    statTile({
                        label: "Stars",
                        value: stats.starsGained,
                        icon: assets.fire,
                        isNumber: true,
                    })
                ),
                el(
                    "div",
                    {
                        display: "flex",
                        width: "100%",
                        gap: "12px",
                        flex: 1,
                    },
                    statTile({
                        label: "Top Repo",
                        value: stats.mostContributedRepo || "N/A",
                        icon: assets.no1,
                        isNumber: false,
                        hanging: true,
                    }),
                    statTile({
                        label: "Top Language",
                        value: topLanguage,
                        icon: assets.medal,
                        isNumber: false,
                        hanging: true,
                    }),
                    statTile({
                        label: "Consistency",
                        value: consistency,
                        icon: assets.ball,
                        isNumber: false,
                    })
                )
            ),
            el(
                "div",
                {
                    display: "flex",
                    width: "100%",
                    height: "156px",
                    gap: "12px",
                    flexShrink: 0,
                },
                activityTile(stats),
                languageTile(stats),
                badgesTile(achievements)
            )
        )
    );
}

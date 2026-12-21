/* eslint-disable */
// Scan Grid Button — Originkit

"use client";

import * as React from "react";
import {
    useCallback,
    useEffect,
    useLayoutEffect,
    useMemo,
    useRef,
    useState,
} from "react";
import {
    motion,
    useAnimate,
    stagger as motionStagger,
    type Transition,
} from "framer-motion";
import styles from "./ScanButton.module.css";
import { resolveColor } from "@/lib/design-tokens";

const radiusFromPercent = (w: number, h: number, pct: number) =>
    (Math.min(w, h) / 2) * (Math.max(0, Math.min(100, pct)) / 100);

const useIsoLayoutEffect =
    typeof window !== "undefined" ? useLayoutEffect : useEffect;

const TRANSPARENT_SPLIT = "0px 0px 0px transparent, 0px 0px 0px transparent";

const SECONDS_AT_SPEED_1 = 10;

const DEFAULT_TRANSITION: Transition = {
    type: "tween",
    ease: "easeInOut",
    duration: 0.3,
};

export type IconConfig = {
    type?: "symbol" | "image";
    symbol?: string;
    image?: string | { src?: string; srcSet?: string; alt?: string };
    color?: string;
    hoverColor?: string;
    size?: number;
    padding?: number;
    rounded?: number;
    side?: "left" | "right";
};

type ScanConfig = {
    color?: string;
    speed?: number;
};

type Colors = {
    fill?: string;
    textColor?: string;
    hoverFill?: string;
    hoverTextColor?: string;
};

// Semantic tokens only; resolved to concrete colors at runtime for the
// Framer Motion tweens (see resolveColor in lib/design-tokens).
const TOKEN = {
    fill: "var(--color-bg-surface)",
    hoverFill: "var(--color-bg-elevated)",
    textColor: "var(--color-text-primary)",
    hoverTextColor: "var(--color-text-primary)",
    iconColor: "var(--color-text-primary)",
    iconHoverColor: "var(--color-accent-soft)",
    scan: "var(--color-accent-text)",
    border: "color-mix(in srgb, var(--color-text-primary) 30%, transparent)",
    glitchA: "color-mix(in srgb, var(--color-danger) 75%, transparent)",
    glitchB: "color-mix(in srgb, var(--color-info) 75%, transparent)",
};

const DEFAULT_ICON: IconConfig = {
    side: "left",
    size: 42,
    type: "symbol",
    color: TOKEN.iconColor,
    image: "",
    symbol: "\u2192",
    padding: 0,
    rounded: 0,
    hoverColor: TOKEN.iconHoverColor,
};

const DEFAULT_SCAN: ScanConfig = {
    color: TOKEN.scan,
    speed: 50,
};

const borderWidthOf = (b: any): number => {
    const num = (v: any) => {
        const n = parseFloat(String(v ?? ""));
        return Number.isFinite(n) && n > 0 ? n : 0;
    };
    return Math.max(
        num(b?.borderWidth),
        num(b?.borderTopWidth),
        num(b?.borderRightWidth),
        num(b?.borderBottomWidth),
        num(b?.borderLeftWidth)
    );
};

type Props = {
    label?: string;
    font?: Record<string, any>;
    showText?: boolean;
    padding?: string;
    rounded?: number;
    colors?: Colors;
    addIcon?: boolean;
    icon?: IconConfig;
    gap?: number;
    border?: any;
    glitchIntensity?: number;
    scan?: ScanConfig;
    link?: string;
    transition?: Transition;
    newTab?: boolean;
    style?: React.CSSProperties;
    onClick?: React.MouseEventHandler<HTMLElement>;
};

const SCAN_BAND = 65;
const SCAN_FROM = "-100%";
const SCAN_TO = `${(100 / SCAN_BAND) * 100}%`;

const IDLE_BRACKET = 8;
const HOVER_BRACKET = 65;

const armFor = (pct: number, w: number, h: number) =>
    ((pct / 100) * Math.min(w, h)) / 2;

const getCornerPaths = (w: number, h: number, r: number, arm: number) => {
    const clampedR = Math.min(r, w / 2, h / 2);
    const strokeOffset = 0.75;
    const R = Math.max(0.01, clampedR - strokeOffset);
    const R_orig = clampedR;

    const availH = Math.max(0, h / 2 - R_orig);
    const availW = Math.max(0, w / 2 - R_orig);
    const armH = Math.min(arm, availH);
    const armW = Math.min(arm, availW);

    const tl = `M ${strokeOffset} ${R_orig + armH} L ${strokeOffset} ${R_orig} A ${R} ${R} 0 0 1 ${R_orig} ${strokeOffset} L ${R_orig + armW} ${strokeOffset}`;

    const tr = `M ${w - R_orig - armW} ${strokeOffset} L ${w - R_orig} ${strokeOffset} A ${R} ${R} 0 0 1 ${w - strokeOffset} ${R_orig} L ${w - strokeOffset} ${R_orig + armH}`;

    const br = `M ${w - strokeOffset} ${h - R_orig - armH} L ${w - strokeOffset} ${h - R_orig} A ${R} ${R} 0 0 1 ${w - R_orig} ${h - strokeOffset} L ${w - R_orig - armW} ${h - strokeOffset}`;

    const bl = `M ${R_orig + armW} ${h - strokeOffset} L ${R_orig} ${h - strokeOffset} A ${R} ${R} 0 0 1 ${strokeOffset} ${h - R_orig} L ${strokeOffset} ${h - R_orig - armH}`;

    return { tl, tr, br, bl };
};

export default function ScanGridButton(props: Props) {
    const {
        label = "SCAN GRID",
        font = {
            fontFamily: "var(--font-body)",
            fontWeight: 500,
            fontSize: 40,
            lineHeight: "1.5em",
            letterSpacing: "0px",
            textAlign: "left",
        },
        showText = true,
        padding = "40px 64px",
        rounded = 0,
        colors = {
            fill: TOKEN.fill,
            hoverFill: TOKEN.hoverFill,
            textColor: TOKEN.textColor,
            hoverTextColor: TOKEN.hoverTextColor,
        },
        addIcon = false,
        icon = DEFAULT_ICON,
        gap = 12,
        border = {
            borderWidth: 1,
            borderStyle: "solid",
            borderColor: TOKEN.border,
        },
        glitchIntensity = 0,
        scan = DEFAULT_SCAN,
        link = "",
        transition = DEFAULT_TRANSITION,
        newTab = false,
        style,
        onClick,
    } = props;

    const rawFill = colors?.fill ?? TOKEN.fill;
    const rawTextColor = colors?.textColor ?? TOKEN.textColor;
    const rawHoverFill = colors?.hoverFill ?? TOKEN.hoverFill;
    const rawHoverTextColor = colors?.hoverTextColor ?? TOKEN.hoverTextColor;
    const { color: scanColor = TOKEN.scan, speed: speedPctProp } = scan;
    const {
        type: iconKind = "symbol",
        symbol: iconSymbol = "\u2192",
        image,
        color: iconColorProp = TOKEN.iconColor,
        hoverColor: iconHoverColorProp = TOKEN.iconHoverColor,
        side: iconSide = "left",
        size: iconSize = 24,
        padding: iconPaddingProp = 0,
        rounded: iconRounded = 0,
    } = icon;

    // resolveColor reads computed styles — only safe on the client.
    // Initial state uses the raw token string (safe for SSR), then resolves
    // to concrete colors after mount to avoid hydration mismatches.
    const [fill, setFill] = useState(rawFill);
    const [textColor, setTextColor] = useState(rawTextColor);
    const [hoverFill, setHoverFill] = useState(rawHoverFill);
    const [hoverTextColor, setHoverTextColor] = useState(rawHoverTextColor);
    const [resolvedScan, setResolvedScan] = useState(scanColor);
    const [glitchA, setGlitchA] = useState(TOKEN.glitchA);
    const [glitchB, setGlitchB] = useState(TOKEN.glitchB);
    const [iconColor, setIconColor] = useState(iconColorProp);
    const [iconHoverColor, setIconHoverColor] = useState(iconHoverColorProp);

    useEffect(() => {
        setFill(resolveColor(rawFill));
        setTextColor(resolveColor(rawTextColor));
        setHoverFill(resolveColor(rawHoverFill));
        setHoverTextColor(resolveColor(rawHoverTextColor));
        setResolvedScan(resolveColor(scanColor));
        setGlitchA(resolveColor(TOKEN.glitchA));
        setGlitchB(resolveColor(TOKEN.glitchB));
        setIconColor(resolveColor(iconColorProp));
        setIconHoverColor(resolveColor(iconHoverColorProp));
    }, [
        rawFill,
        rawTextColor,
        rawHoverFill,
        rawHoverTextColor,
        scanColor,
        iconColorProp,
        iconHoverColorProp,
    ]);

    const speedPct = speedPctProp ?? 50;
    const speed = 5 * (Math.max(0, Math.min(100, Math.round(speedPct))) / 50);

    const [scope, animate] = useAnimate();

    const [radiusBox, setRadiusBox] = useState({ w: 0, h: 0 });
    useIsoLayoutEffect(() => {
        const el = scope.current as HTMLElement | null;
        if (!el) return;
        const read = () =>
            setRadiusBox((prev) =>
                prev.w === el.offsetWidth && prev.h === el.offsetHeight
                    ? prev
                    : { w: el.offsetWidth, h: el.offsetHeight }
            );
        read();
        const ro = new ResizeObserver(read);
        ro.observe(el);
        return () => ro.disconnect();
    }, [scope]);
    const radiusPx = radiusFromPercent(radiusBox.w, radiusBox.h, rounded);
    const iconRef = useRef<HTMLSpanElement>(null);
    const [dim, setDim] = useState({ w: 160, h: 48 });

    useLayoutEffect(() => {
        if (!scope.current) return;
        const updateDim = () => {
            if (scope.current) {
                const w = scope.current.clientWidth;
                const h = scope.current.clientHeight;
                if (w > 0 && h > 0) {
                    setDim({ w, h });
                }
            }
        };
        updateDim();
        const ro = new ResizeObserver(updateDim);
        ro.observe(scope.current);
        return () => ro.disconnect();
    }, [scope]);

    const scanLoopRef = useRef<{ stop: () => void } | null>(null);
    const hovered = useRef(false);

    const bw = borderWidthOf(border);
    const bracketRadius = Math.max(0, radiusPx - bw);

    const initialPaths = useMemo(
        () =>
            getCornerPaths(
                dim.w,
                dim.h,
                bracketRadius,
                armFor(IDLE_BRACKET, dim.w, dim.h)
            ),
        [dim.w, dim.h, bracketRadius]
    );

    const iconSrc =
        typeof image === "string" ? image : image && image.src ? image.src : "";
    const iconMode = iconKind === "image" && iconSrc ? "image" : "symbol";
    const iconPx = Math.max(1, Math.round(iconSize));
    const iconPadPx = Math.max(0, Math.round(iconPaddingProp));
    const iconRadius = radiusFromPercent(iconPx, iconPx, iconRounded);
    const gapPx = Math.max(0, Math.round(gap));
    const hasIcon = addIcon;

    const resetToIdle = useCallback(() => {
        if (!scope.current) return;
        scanLoopRef.current?.stop();
        scanLoopRef.current = null;
        animate(
            scope.current,
            { backgroundColor: fill, color: textColor },
            { duration: 0 }
        );
        if (iconRef.current)
            animate(iconRef.current, { color: iconColor }, { duration: 0 });

        const idlePaths = getCornerPaths(
            dim.w,
            dim.h,
            bracketRadius,
            armFor(IDLE_BRACKET, dim.w, dim.h)
        );
        const filter = `drop-shadow(0px 0px 0px ${resolvedScan})`;
        animate(".bracket-tl", { d: idlePaths.tl, filter }, { duration: 0 });
        animate(".bracket-tr", { d: idlePaths.tr, filter }, { duration: 0 });
        animate(".bracket-br", { d: idlePaths.br, filter }, { duration: 0 });
        animate(".bracket-bl", { d: idlePaths.bl, filter }, { duration: 0 });

        animate(".scanline", { y: SCAN_FROM, opacity: 0 }, { duration: 0 });
        if (showText)
            animate(
                ".char",
                { x: 0, textShadow: TRANSPARENT_SPLIT },
                { duration: 0 }
            );
    }, [
        animate,
        scope,
        fill,
        textColor,
        iconColor,
        resolvedScan,
        dim.w,
        dim.h,
        bracketRadius,
        showText,
    ]);

    const runHover = useCallback(() => {
        if (!scope.current) return;
        hovered.current = true;
        animate(
            scope.current,
            { backgroundColor: hoverFill, color: hoverTextColor } as any,
            transition as any
        );
        if (iconRef.current)
            animate(
                iconRef.current,
                { color: iconHoverColor } as any,
                transition as any
            );

        const hoverPaths = getCornerPaths(
            dim.w,
            dim.h,
            bracketRadius,
            armFor(HOVER_BRACKET, dim.w, dim.h)
        );
        const filter = `drop-shadow(0px 0px 4px ${resolvedScan})`;
        animate(".bracket-tl", { d: hoverPaths.tl, filter } as any, transition as any);
        animate(".bracket-tr", { d: hoverPaths.tr, filter } as any, transition as any);
        animate(".bracket-br", { d: hoverPaths.br, filter } as any, transition as any);
        animate(".bracket-bl", { d: hoverPaths.bl, filter } as any, transition as any);

        scanLoopRef.current?.stop();
        animate(".scanline", { opacity: 1 }, { duration: 0.15 });
        scanLoopRef.current = animate(
            ".scanline",
            { y: [SCAN_FROM, SCAN_TO] },
            {
                duration: SECONDS_AT_SPEED_1 / Math.max(1, speed),
                ease: "linear",
                repeat: Infinity,
            }
        );
        const g = glitchIntensity;
        if (showText)
            animate(
                ".char",
                {
                    x: [0, -g, g, -g, 0],
                    textShadow: [
                        TRANSPARENT_SPLIT,
                        `${g}px 0px 0px ${glitchA}, ${-g}px 0px 0px ${glitchB}`,
                        `${-g}px 0px 0px ${glitchA}, ${g}px 0px 0px ${glitchB}`,
                        `${g}px 0px 0px ${glitchA}, ${-g}px 0px 0px ${glitchB}`,
                        TRANSPARENT_SPLIT,
                    ],
                },
                { duration: 0.32, ease: "easeOut", delay: motionStagger(0.03) }
            );
    }, [
        animate,
        scope,
        hoverFill,
        hoverTextColor,
        iconHoverColor,
        resolvedScan,
        glitchA,
        glitchB,
        glitchIntensity,
        speed,
        transition,
        dim.w,
        dim.h,
        bracketRadius,
        showText,
    ]);

    const runLeave = useCallback(() => {
        if (!scope.current) return;
        hovered.current = false;
        animate(
            scope.current,
            { backgroundColor: fill, color: textColor } as any,
            transition as any
        );
        if (iconRef.current)
            animate(
                iconRef.current,
                { color: iconColor } as any,
                transition as any
            );

        const idlePaths2 = getCornerPaths(
            dim.w,
            dim.h,
            bracketRadius,
            armFor(IDLE_BRACKET, dim.w, dim.h)
        );
        const filter = `drop-shadow(0px 0px 0px ${resolvedScan})`;
        animate(".bracket-tl", { d: idlePaths2.tl, filter } as any, transition as any);
        animate(".bracket-tr", { d: idlePaths2.tr, filter } as any, transition as any);
        animate(".bracket-br", { d: idlePaths2.br, filter } as any, transition as any);
        animate(".bracket-bl", { d: idlePaths2.bl, filter } as any, transition as any);

        const loop = scanLoopRef.current;
        const fade = animate(".scanline", { opacity: 0 }, { duration: 0.2 });
        fade.then(() => loop?.stop());
        if (showText)
            animate(
                ".char",
                { x: 0, textShadow: TRANSPARENT_SPLIT } as any,
                transition as any
            );
    }, [
        animate,
        scope,
        fill,
        textColor,
        iconColor,
        resolvedScan,
        transition,
        dim.w,
        dim.h,
        bracketRadius,
        showText,
    ]);

    useEffect(() => {
        if (hovered.current) runHover();
        else resetToIdle();
    }, [resetToIdle, runHover]);

    useEffect(() => () => scanLoopRef.current?.stop(), []);

    const fontStyles = (font ?? {}) as React.CSSProperties;
    const chars = useMemo(() => (label ?? "").split(""), [label]);

    const isLink = typeof link === "string" && link.length > 0;
    const Tag = (isLink ? motion.a : motion.button) as any;
    const linkProps = isLink
        ? {
              href: link,
              target: newTab ? "_blank" : undefined,
              rel: newTab ? "noopener noreferrer" : undefined,
          }
        : { type: "button" };

    return (
        <Tag
            ref={scope}
            {...linkProps}
            aria-label={label}
            className={styles.button}
            style={{
                gap: hasIcon && showText ? gapPx : 0,
                flexDirection: iconSide === "right" ? "row-reverse" : "row",
                padding,
                ...(border ?? {}),
                borderRadius: radiusPx,
                background: fill,
                color: textColor,
                ...fontStyles,
                ...style,
            }}
            onMouseEnter={runHover}
            onMouseLeave={runLeave}
            onClick={onClick}
        >
            <svg
                aria-hidden="true"
                className={styles.bracketSvg}
                viewBox={`0 0 ${dim.w} ${dim.h}`}
                preserveAspectRatio="none"
            >
                <motion.path
                    className={`bracket-tl ${styles.bracket}`}
                    d={initialPaths.tl}
                    strokeWidth={1.5}
                    strokeLinecap="round"
                    strokeLinejoin="round"
                    fill="none"
                />
                <motion.path
                    className={`bracket-tr ${styles.bracket}`}
                    d={initialPaths.tr}
                    strokeWidth={1.5}
                    strokeLinecap="round"
                    strokeLinejoin="round"
                    fill="none"
                />
                <motion.path
                    className={`bracket-br ${styles.bracket}`}
                    d={initialPaths.br}
                    strokeWidth={1.5}
                    strokeLinecap="round"
                    strokeLinejoin="round"
                    fill="none"
                />
                <motion.path
                    className={`bracket-bl ${styles.bracket}`}
                    d={initialPaths.bl}
                    strokeWidth={1.5}
                    strokeLinecap="round"
                    strokeLinejoin="round"
                    fill="none"
                />
            </svg>

            <div className={`scanline ${styles.scanline}`} aria-hidden="true">
                <div className={styles.scanGradient} />
                <div className={styles.scanEdge} />
            </div>

            {hasIcon &&
                (iconMode === "image" ? (
                    <img
                        src={iconSrc}
                        alt=""
                        aria-hidden
                        draggable={false}
                        className={styles.iconImage}
                        style={{
                            width: iconPx,
                            height: iconPx,
                            margin: iconPadPx,
                            objectFit: iconRadius > 0 ? "cover" : "contain",
                            borderRadius: Math.min(iconRadius, iconPx / 2),
                        }}
                    />
                ) : (
                    <span
                        ref={iconRef}
                        aria-hidden
                        className={styles.icon}
                        style={{
                            fontSize: iconPx,
                            margin: iconPadPx,
                            color: iconColor,
                        }}
                    >
                        {iconSymbol}
                    </span>
                ))}

            {showText && (
                <span aria-hidden="true" className={styles.label}>
                    {chars.map((char, i) => (
                        <motion.span key={i} className={`char ${styles.charSpan}`}>
                            {char === " " ? " " : char}
                        </motion.span>
                    ))}
                </span>
            )}
        </Tag>
    );
}
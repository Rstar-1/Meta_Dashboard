import React from "react";

const THEMES = {
    light: { bg: "#e2e8f0", card: "#ffffff", grad: "linear-gradient(90deg, #e2e8f0 25%, #f1f5f9 50%, #e2e8f0 75%)" },
    dark: { bg: "#1e293b", card: "#0f172a", grad: "linear-gradient(90deg, #1e293b 25%, #334155 50%, #1e293b 75%)" },
    adaptive: { bg: "rgba(0,0,0,0.08)", card: "rgba(255,255,255,0.05)", grad: "linear-gradient(90deg, rgba(0,0,0,0.08) 25%, rgba(0,0,0,0.15) 50%, rgba(0,0,0,0.08) 75%)" },
    translucent: { bg: "rgba(255,255,255,0.2)", card: "rgba(255,255,255,0.05)", grad: "linear-gradient(90deg, rgba(255,255,255,0.2) 25%, rgba(255,255,255,0.4) 50%, rgba(255,255,255,0.2) 75%)" },
};

const ANIMATIONS = {
    shimmer: "sk-shimmer 1.5s infinite linear",
    pulse: "sk-pulse 1.5s infinite ease-in-out",
    none: "none",
};

const LINE_WIDTHS = ["100%", "92%", "96%", "65%"];
const SkeletonContext = React.createContext({ theme: "light", animation: "shimmer" });

const BaseSkeleton = React.memo(({ width = "100%", height = "16px", borderRadius = "4px", style = {}, className = "", theme, animation, ...props }) => {
    const ctx = React.useContext(SkeletonContext);
    const activeTheme = theme || ctx.theme;
    const activeAnim = animation || ctx.animation;
    const palette = THEMES[activeTheme] || THEMES.light;

    const baseStyle = React.useMemo(() => ({
        display: "inline-block",
        position: "relative",
        overflow: "hidden",
        verticalAlign: "middle",
        width,
        height,
        borderRadius,
        backgroundColor: activeAnim === "shimmer" ? "transparent" : palette.bg,
        backgroundImage: activeAnim === "shimmer" ? palette.grad : "none",
        backgroundSize: activeAnim === "shimmer" ? "200% 100%" : "auto",
        animation: ANIMATIONS[activeAnim] || "none",
        ...style,
    }), [width, height, borderRadius, activeAnim, palette, style]);

    return <div className={`skeleton-element ${className}`} style={baseStyle} {...props} />;
});
BaseSkeleton.displayName = "BaseSkeleton";

const SkeletonCard = React.memo(({ theme, width, height, imageHeight, className = "", style = {} }) => (
    <div
        className={`rounded-5 p-12 border-ec ${className}`}
        style={{ background: (THEMES[theme] || THEMES.light).card, width: width || "100%", height: "auto", boxSizing: "border-box", ...style }}
    >
        <BaseSkeleton height={imageHeight || height || "180px"} borderRadius="6px" />
        <div className="mt-12 flex flex-column gap-8">
            <BaseSkeleton width="35%" height="12px" />
            <BaseSkeleton width="85%" height="18px" />
            <div className="flex flex-column gap-4 mt-4">
                <BaseSkeleton width="100%" height="12px" />
                <BaseSkeleton width="65%" height="12px" />
            </div>
            <div className="flex justify-between items-center mt-10">
                <BaseSkeleton width="30%" height="16px" />
                <BaseSkeleton width="70px" height="28px" borderRadius="4px" />
            </div>
        </div>
    </div>
));
SkeletonCard.displayName = "SkeletonCard";

const Skeleton = React.memo(({
    variant = "text",
    width,
    height,
    borderRadius,
    count,
    className = "",
    theme = "light",
    animation = "shimmer",
    style = {},
    imageHeight,
    ...props
}) => {
    const contextValue = React.useMemo(() => ({ theme, animation }), [theme, animation]);

    let content;
    switch (variant) {
        case "array-text":
        case "array_text":
        case "arrayText":
        case "table": {
            const lineCount = count !== undefined ? Number(count) : 4;
            content = (
                <div className={`flex flex-column gap-8 ${className}`} style={style}>
                    {Array.from({ length: lineCount }, (_, idx) => (
                        <BaseSkeleton
                            key={idx}
                            width={width || LINE_WIDTHS[idx % 4]}
                            height={height || "14px"}
                            borderRadius={borderRadius || "4px"}
                            style={{ margin: 0 }}
                        />
                    ))}
                </div>
            );
            break;
        }
        case "image":
        case "rect":
        case "banner":
            content = <BaseSkeleton width={width || "100%"} height={height || "200px"} borderRadius={borderRadius || "8px"} className={className} style={style} {...props} />;
            break;
        case "circle":
            content = <BaseSkeleton width={width || "40px"} height={height || width || "40px"} borderRadius="50%" className={className} style={style} {...props} />;
            break;
        case "card":
            content = <SkeletonCard theme={theme} width={width} height={height} imageHeight={imageHeight} className={className} style={style} />;
            break;
        case "array-card":
        case "array_card":
        case "arrayCard":
        case "card-grid": {
            const cardCount = count !== undefined ? Number(count) : 4;
            const gridClass = className.includes("grid-") ? className : `grid-cols-4 md-grid-cols-2 sm-grid-cols-1 gap-16 ${className}`;
            content = (
                <div className={gridClass} style={style}>
                    {Array.from({ length: cardCount }, (_, idx) => (
                        <SkeletonCard key={idx} theme={theme} imageHeight={imageHeight} />
                    ))}
                </div>
            );
            break;
        }
        default:
            content = (
                <BaseSkeleton
                    width={width || "100%"}
                    height={height || "16px"}
                    borderRadius={borderRadius || "4px"}
                    className={className}
                    style={variant === "text" ? { margin: "4px 0", ...style } : style}
                    {...props}
                />
            );
    }

    return <SkeletonContext.Provider value={contextValue}>{content}</SkeletonContext.Provider>;
});
Skeleton.displayName = "Skeleton";

export default Skeleton;

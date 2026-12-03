import React, { useEffect } from "react";
import Button from "./Button";

const SIZE_WIDTHS = {
    sm: "360px",
    md: "440px",
    lg: "580px",
};

const Modal = React.memo(({
    isOpen = false,
    onClose,
    title = "",
    size = "md",
    placement = "right",
    type = "modal",
    footer,
    children,
}) => {
    useEffect(() => {
        if (!isOpen) return undefined;
        const handleKeyDown = (e) => {
            if (e.key === "Escape") onClose?.();
        };
        window.addEventListener("keydown", handleKeyDown);
        return () => window.removeEventListener("keydown", handleKeyDown);
    }, [isOpen, onClose]);

    if (!isOpen) return null;

    const isSidebar = type === "sidebar";
    const width = SIZE_WIDTHS[size] || SIZE_WIDTHS.md;
    const panelAnimation = isSidebar
        ? placement === "left"
            ? "animate-sidebar-left"
            : "animate-sidebar-right"
        : "animate-modal-scale";

    return (
        <div
            className="fixed top-0 left-0 right-0 bottom-0 z-999 flex animate-backdrop"
            style={{
                backgroundColor: "rgba(15, 22, 35, 0.45)",
                justifyContent: isSidebar
                    ? placement === "left"
                        ? "flex-start"
                        : "flex-end"
                    : "center",
                alignItems: isSidebar ? "stretch" : "center",
                padding: isSidebar ? 0 : "16px",
            }}
            onClick={onClose}
        >
            <div
                className={`bg-white flex flex-column overflow-hidden ${panelAnimation}`}
                style={{
                    width: isSidebar ? `min(100vw, ${width})` : `min(100%, ${width})`,
                    height: isSidebar ? "100%" : "auto",
                    maxHeight: isSidebar ? "100%" : "90vh",
                    borderRadius: isSidebar ? 0 : "10px",
                    boxShadow: "0 12px 40px rgba(0, 0, 0, 0.18)",
                }}
                onClick={(e) => e.stopPropagation()}
            >
                <div className="flex items-center justify-between p-12 bordb">
                    <h4 className="para-text font-600 text-dark" style={{ margin: 0 }}>
                        {title}
                    </h4>
                    <Button
                        version="icon"
                        bg="forth"
                        color="gray"
                        icon="Close"
                        iconWidth="13"
                        iconHeight="13"
                        onClick={onClose}
                        aria-label="Close modal"
                    />
                </div>

                <div className="p-14 overflow-auto" style={{ flex: 1 }}>
                    {children}
                </div>

                {footer !== null && footer !== undefined && (
                    <div className="p-12 bordh bg-forth">{footer}</div>
                )}
            </div>
        </div>
    );
});

Modal.displayName = "Modal";

export default Modal;

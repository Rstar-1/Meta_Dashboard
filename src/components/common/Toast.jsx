const TOAST_STYLES = {
    success: { border: "var(--success)", color: "var(--successtext)" },
    warning: { border: "var(--warning)", color: "var(--warningtext)" },
    error: { border: "var(--danger)", color: "var(--danger)" },
    info: { border: "var(--info)", color: "var(--info)" },
};

const getToastContainer = () => {
    if (typeof document === "undefined") return null;
    let container = document.getElementById("app-toast-container");
    if (!container) {
        container = document.createElement("div");
        container.id = "app-toast-container";
        Object.assign(container.style, {
            position: "fixed",
            top: "16px",
            right: "16px",
            zIndex: "9999",
            display: "flex",
            flexDirection: "column",
            gap: "8px",
            pointerEvents: "none",
            maxWidth: "340px",
        });
        document.body.appendChild(container);
    }
    return container;
};

export const showToast = (message, type = "info", duration = 3000) => {
    const container = getToastContainer();
    if (!container || !message) return;

    const palette = TOAST_STYLES[type] || TOAST_STYLES.info;
    const toast = document.createElement("div");
    toast.className = "toast-in bg-white rounded-5 shadow-md";
    Object.assign(toast.style, {
        pointerEvents: "auto",
        padding: "10px 14px",
        borderLeft: `4px solid ${palette.border}`,
        borderTop: "1px solid var(--tertiary)",
        borderRight: "1px solid var(--tertiary)",
        borderBottom: "1px solid var(--tertiary)",
        color: "var(--dark)",
        fontSize: "13px",
        fontWeight: "500",
    });
    toast.textContent = String(message);
    container.appendChild(toast);

    window.setTimeout(() => {
        toast.remove();
    }, duration);
};

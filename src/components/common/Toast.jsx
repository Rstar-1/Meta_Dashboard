import React from "react";

import Icon from "./Icon";
import Button from "./Button";

const TYPES = {
    success: { color: "var(--success)", title: "Success", icon: "Check" },
    error: { color: "var(--danger)", title: "Error", icon: "Close" },
    info: { color: "var(--info)", title: "Info", icon: "i" },
    warning: { color: "var(--warning)", title: "Warning", icon: "!" },
};

const PRESETS = {
    add: { type: "success", title: "Added", message: "Added successfully." },
    edit: { type: "success", title: "Updated", message: "Updated successfully." },
    trash: {
        type: "success",
        title: "Trash",
        message: "Moved to trash.",
        keywords: ["moved to trash", "permanently deleted"],
    },
    view: { type: "info", title: "View", message: "Viewing item details." },
    info: { type: "info", title: "Info", message: "Here is the information." },
};

const resolveToast = (action, type = "success", title, message = "") => {
    const presetKey = PRESETS[action] ? action : PRESETS[type] ? type : PRESETS[message] ? message : null;
    const preset = presetKey ? PRESETS[presetKey] : null;
    const baseType = preset?.type || type;
    const msg = presetKey === message ? preset.message : (message || preset?.message || "");
    const lowerMsg = typeof msg === "string" ? msg.toLowerCase() : "";

    const isDeleteSuccess =
        ["danger", "error"].includes(baseType) &&
        PRESETS.trash.keywords.some((kw) => lowerMsg.includes(kw));

    const config = isDeleteSuccess
        ? TYPES.success
        : TYPES[baseType] || (baseType === "danger" ? TYPES.error : TYPES.success);

    return {
        config,
        title: title || preset?.title || config.title,
        message: msg,
    };
};

export const Toast = React.memo(({
    id, action, type = "success", title, message, onClose, className = "", style = {},
}) => {
    const resolved = React.useMemo(
        () => resolveToast(action, type, title, message),
        [action, type, title, message]
    );
    const { config } = resolved;

    const handleClose = React.useCallback((e) => {
        e?.stopPropagation();
        onClose?.(id);
    }, [onClose, id]);

    return (
        <div
            className={`toast-in bg-white rounded-5 relative b-shadow mb-8 ${className}`}
            style={{ minWidth: 300, maxWidth: 300, borderLeft: `6px solid ${config.color}`, ...style }}
        >
            <div className="flex items-center p-14" style={{ gap: 20 }}>
                <div className="w-10">
                    <div className="rounded-5 icon-lg" style={{ background: config.color }}>
                        {["Check", "Close"].includes(config.icon) ? (
                            <Icon name={config.icon} width={20} height={20} stroke="#fff" strokeWidth="2" />
                        ) : (
                            <p className="font-500 text-white headpara-text">{config.icon}</p>
                        )}
                    </div>
                </div>

                <div className="w-90">
                    <h4 className="font-600 headmini-text text-dark line-clamp1 uppercase">
                        {resolved.title}
                    </h4>
                    {resolved.message && <p className="text-gray mini-text line-clamp1">{resolved.message}</p>}
                </div>

                {onClose && (
                    <Button
                        version="icon"
                        bg="transparent"
                        icon="Close"
                        iconWidth="15"
                        iconHeight="15"
                        iconStrokeWidth="2"
                        color="danger"
                        onClick={handleClose}
                        title="Close"
                        className="absolute top-0 right-0 m-2"
                    />
                )}
            </div>
        </div>
    );
});
Toast.displayName = "Toast";

export const ToastContainer = React.memo(() => {
    const [toasts, setToasts] = React.useState([]);
    const timersRef = React.useRef(new Map());

    const removeToast = React.useCallback((id) => {
        clearTimeout(timersRef.current.get(id));
        timersRef.current.delete(id);
        setToasts((prev) => prev.filter((toast) => toast.id !== id));
    }, []);

    React.useEffect(() => {
        const timers = timersRef.current;
        const handleToast = ({ detail }) => {
            if (!detail) return;

            const id = Date.now() + Math.random();

            setToasts((prev) => [...prev, { ...detail, id }]);

            timers.set(
                id,
                setTimeout(() => removeToast(id), detail.duration ?? 3200)
            );
        };

        window.addEventListener("toast", handleToast);

        return () => {
            window.removeEventListener("toast", handleToast);
            timers.forEach(clearTimeout);
            timers.clear();
        };
    }, [removeToast]);

    return (
        <div className="fixed z-999" style={{ right: 24, bottom: 24, maxWidth: "calc(100vw - 32px)" }}>
            {toasts.map((toast) => (
                <Toast key={toast.id} {...toast} onClose={removeToast} />
            ))}
        </div>
    );
});
ToastContainer.displayName = "ToastContainer";

export default Toast;

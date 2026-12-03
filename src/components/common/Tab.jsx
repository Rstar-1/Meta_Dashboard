import React from "react";
import Icon from "./Icon";

const Tab = React.memo(({
    tabs = [],
    activeTab,
    onChange,
    version = "v1",
    className = "",
}) => {
    const isSegmented = version === "v3";

    return (
        <div
            className={`flex items-center gap-6 ${
                isSegmented ? "bg-tertiary p-4 rounded-5" : "bordb pb-6"
            } ${className}`}
        >
            {tabs.map((tab) => {
                const isActive = tab.value === activeTab;
                const label = tab.name || tab.label || tab.value;

                return (
                    <button
                        key={tab.value}
                        type="button"
                        onClick={() => onChange?.(tab.value)}
                        className={`flex items-center justify-center gap-6 py-8 px-12 rounded-5 cursor-pointer small-text border-0 ${
                            isSegmented ? "w-full" : ""
                        } ${
                            isActive
                                ? "bg-white text-primary font-600 shadow-sm"
                                : "bg-transparent text-gray font-500"
                        }`}
                        style={{
                            borderBottom:
                                !isSegmented && isActive
                                    ? "2px solid var(--primary)"
                                    : "none",
                            transition: "all 0.15s ease",
                        }}
                    >
                        {tab.icon && (
                            <Icon
                                name={tab.icon}
                                width="13"
                                height="13"
                                stroke={isActive ? "var(--primary)" : "var(--gray)"}
                            />
                        )}
                        <span>{label}</span>
                    </button>
                );
            })}
        </div>
    );
});

Tab.displayName = "Tab";

export default Tab;

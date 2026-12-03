import React from "react";
import Icon from "../common/Icon";

const Fields = React.memo(({
    type = "input",
    placeholder = "",
    value = "",
    onChange,
    options = [],
    icon = "",
    iconPosition = "right",
    outline = true,
    disabled = false,
    className = "",
    style = {},
    ...props
}) => {
    const handleChange = React.useCallback(
        (e) => onChange?.(e.target.value),
        [onChange]
    );

    const handleToggle = React.useCallback(() => {
        if (!disabled) onChange?.(!value);
    }, [disabled, onChange, value]);

    if (type === "switch") {
        const checked = Boolean(value);
        return (
            <button
                type="button"
                role="switch"
                aria-checked={checked}
                disabled={disabled}
                onClick={handleToggle}
                className={`border-0 flex items-center ${disabled ? "" : "cursor-pointer"} ${className}`}
                style={{
                    width: "38px",
                    height: "22px",
                    padding: "2px",
                    borderRadius: "999px",
                    backgroundColor: checked ? "var(--primary)" : "var(--tertiary)",
                    justifyContent: checked ? "flex-end" : "flex-start",
                    transition: "background-color 0.2s ease",
                    opacity: disabled ? 0.6 : 1,
                    ...style,
                }}
                {...props}
            >
                <span
                    style={{
                        width: "18px",
                        height: "18px",
                        borderRadius: "50%",
                        backgroundColor: "var(--white)",
                        boxShadow: "0 1px 3px rgba(0, 0, 0, 0.2)",
                        display: "block",
                    }}
                />
            </button>
        );
    }

    if (type === "select") {
        return (
            <div
                className={`flex items-center w-full rounded-5 px-10 ${
                    outline ? "border-tertiary" : ""
                } ${className}`}
                style={{
                    height: "40px",
                    backgroundColor: "var(--white)",
                    ...style,
                }}
            >
                <select
                    value={value}
                    onChange={handleChange}
                    disabled={disabled}
                    className="fields-inner-input w-full border-0 bg-transparent text-dark small-text cursor-pointer"
                    style={{ outline: "none", height: "100%" }}
                    {...props}
                >
                    {placeholder && <option value="">{placeholder}</option>}
                    {options.map((opt) => {
                        const optValue = typeof opt === "object" ? opt.value : opt;
                        const optLabel = typeof opt === "object" ? opt.label : opt;
                        return (
                            <option key={optValue} value={optValue}>
                                {optLabel}
                            </option>
                        );
                    })}
                </select>
            </div>
        );
    }

    const inputType = type === "input" ? "text" : type;

    return (
        <div
            className={`flex items-center w-full rounded-5 px-10 ${
                outline ? "border-tertiary" : ""
            } ${className}`}
            style={{
                height: "40px",
                backgroundColor: "var(--white)",
                ...style,
            }}
        >
            {icon && iconPosition === "left" && (
                <Icon name={icon} width="15" height="15" className="text-gray mr-8 flex-shrink-0" />
            )}
            <input
                type={inputType}
                value={value}
                onChange={handleChange}
                placeholder={placeholder}
                disabled={disabled}
                className="fields-inner-input w-full border-0 bg-transparent text-dark small-text"
                style={{ outline: "none", height: "100%" }}
                {...props}
            />
            {icon && iconPosition === "right" && (
                <Icon name={icon} width="15" height="15" className="text-gray ml-8 flex-shrink-0" />
            )}
        </div>
    );
});

Fields.displayName = "Fields";

export default Fields;

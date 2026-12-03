import React, { useState, useCallback } from "react";
import Button from "../common/Button";
import Fields from "./Fields";

const buildInitialValues = (fields = []) => {
    const initial = {};
    fields.forEach((field) => {
        initial[field.name] = field.value ?? "";
    });
    return initial;
};

const FormBuilder = React.memo(({
    fields = [],
    onSubmit,
    submitText = "Submit",
    buttonVersion = "v2",
    buttonBg = "primary",
    col = "1",
    children,
}) => {
    const [values, setValues] = useState(() => buildInitialValues(fields));
    const [errors, setErrors] = useState({});

    const handleFieldChange = useCallback((field, val) => {
        setValues((prev) => ({ ...prev, [field.name]: val }));
        setErrors((prev) => {
            if (!prev[field.name]) return prev;
            const next = { ...prev };
            delete next[field.name];
            return next;
        });
        field.onChange?.(val);
    }, []);

    const handleSubmit = useCallback(
        (e) => {
            e.preventDefault();
            const merged = {};
            const nextErrors = {};

            fields.forEach((field) => {
                const currentVal =
                    field.value !== undefined && values[field.name] === undefined
                        ? field.value
                        : values[field.name] ?? field.value ?? "";
                merged[field.name] = currentVal;

                if (field.validation?.required && !String(currentVal).trim()) {
                    nextErrors[field.name] = `${field.label || field.name} is required`;
                }
            });

            if (Object.keys(nextErrors).length > 0) {
                setErrors(nextErrors);
                return;
            }

            onSubmit?.(merged);
        },
        [fields, values, onSubmit]
    );

    const gridColsClass = `grid-cols-${col || 1}`;

    return (
        <form onSubmit={handleSubmit} className="flex flex-column gap-12">
            <div className={`${gridColsClass} gap-10`}>
                {fields.map((field) => {
                    const currentVal =
                        values[field.name] !== undefined
                            ? values[field.name]
                            : field.value ?? "";

                    return (
                        <div key={field.name} className="flex flex-column gap-4">
                            {field.label && (
                                <label className="small-text font-600 text-dark">
                                    {field.label}
                                </label>
                            )}
                            <Fields
                                type={field.type || "input"}
                                placeholder={field.placeholder || ""}
                                options={field.options || []}
                                value={currentVal}
                                onChange={(val) => handleFieldChange(field, val)}
                            />
                            {errors[field.name] && (
                                <span className="mini-text text-danger">
                                    {errors[field.name]}
                                </span>
                            )}
                        </div>
                    );
                })}
            </div>

            {children}

            <Button
                type="submit"
                version={buttonVersion}
                bg={buttonBg}
                text={submitText}
                className="w-full"
            />
        </form>
    );
});

FormBuilder.displayName = "FormBuilder";

export default FormBuilder;

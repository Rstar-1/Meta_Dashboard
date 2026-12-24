import React from "react";

import Fields from "./Fields";
import Button from "../common/Button";
import { isEquivalent, toFormData, validateFieldValue } from "./fieldsStyles";

const TYPE_DEFAULTS = {
  "range-datepicker": { fromDate: "", toDate: "" },
  multiselect: [],
  quantity: 1,
  rating: 0,
  checkbox: false,
  radio: false,
  switch: false,
  dragfile: [],
  "bulk-inputs": [{ name: "", value: "" }],
  "bulk-input": [{ name: "", value: "" }],
};

const FormBuilder = React.memo(
  ({
    fields = [],
    values,
    onChange,
    onSubmit,
    submitType = "formdata",
    col = "1",
    smcol = "1",
    submitText = "Save Changes",
    buttonVersion = "v2",
    buttonBg = "primary",
    buttonClassName = "",
    showButton = true,
    showSubmitButton = true,
    fieldClassName = "",
    version = 1,
    fieldVersion,
    onBack,
    backText = "Back",
    isSubmitting = false,
    buttonColor = "white",
    buttonStyle,
    children,
  }) => {
    const activeVersion = fieldVersion || version;

    const initialValues = React.useMemo(
      () =>
        fields.reduce((acc, f) => {
          acc[f.name] = f.value ?? f.defaultValue ?? TYPE_DEFAULTS[f.type] ?? "";
          return acc;
        }, {}),
      [fields],
    );

    const fieldMap = React.useMemo(
      () => Object.fromEntries(fields.map((f) => [f.name, f])),
      [fields],
    );

    const [form, setForm] = React.useState(initialValues);
    const [errors, setErrors] = React.useState({});
    const formRef = React.useRef(form);

    React.useEffect(() => {
      formRef.current = form;
    }, [form]);

    React.useEffect(() => {
      const overrides = {};
      fields.forEach((f) => {
        if (f.value !== undefined) overrides[f.name] = f.value;
      });
      if (values && typeof values === "object") {
        Object.entries(values).forEach(([k, v]) => {
          if (v !== undefined && overrides[k] === undefined) overrides[k] = v;
        });
      }

      setForm((prev) => {
        let changed = false;
        const next = { ...prev };
        fields.forEach((f) => {
          if (next[f.name] === undefined) {
            next[f.name] = f.value ?? f.defaultValue ?? TYPE_DEFAULTS[f.type] ?? "";
            changed = true;
          }
        });
        Object.entries(overrides).forEach(([k, v]) => {
          if (!isEquivalent(v, prev[k])) {
            next[k] = v;
            changed = true;
          }
        });
        return changed ? next : prev;
      });
    }, [fields, values]);

    const handleChange = React.useCallback(
      (name, value) => {
        const updated = { ...formRef.current, [name]: value };
        formRef.current = updated;
        setForm(updated);
        onChange?.(name, value, updated);

        const field = fieldMap[name];
        if (field) {
          field.onChange?.(value, updated);
          setErrors((prev) => ({ ...prev, [name]: validateFieldValue(field, value, true) }));
        }
      },
      [fieldMap, onChange],
    );

    const handleSubmit = React.useCallback(
      (e) => {
        e?.preventDefault?.();
        const currentData = { ...formRef.current, ...(values && typeof values === "object" ? values : {}) };
        fields.forEach((f) => {
          if (f.value !== undefined) currentData[f.name] = f.value;
          else if (currentData[f.name] === undefined) currentData[f.name] = f.defaultValue ?? TYPE_DEFAULTS[f.type] ?? "";
        });

        const newErrors = {};
        fields.forEach((f) => {
          const err = validateFieldValue(f, currentData[f.name], true);
          if (err) newErrors[f.name] = err;
        });

        if (Object.keys(newErrors).length) {
          setErrors(newErrors);
          return;
        }
        onSubmit?.(submitType === "json" ? currentData : toFormData(currentData));
      },
      [fields, values, submitType, onSubmit],
    );

    return (
      <form onSubmit={handleSubmit} className="w-full">
        <div className={`grid-cols-${col} sm-grid-cols-${smcol} gap-12 items-start`}>
          {fields.map((field) => (
            <Fields
              key={field.name}
              version={field.version || activeVersion}
              {...field}
              value={field.value !== undefined ? field.value : values?.[field.name] !== undefined ? values[field.name] : form[field.name]}
              error={errors[field.name]}
              onChange={(value) => handleChange(field.name, value)}
              className={field.className || fieldClassName}
            />
          ))}
        </div>

        {children}

        {showButton && showSubmitButton && (
          <div className={buttonClassName || "flex justify-center mt-20"}>
            {onBack && (
              <Button
                type="button"
                version={buttonVersion}
                bg="forth"
                color="dark"
                text={backText}
                icon="ChevronLeft"
                iconPosition="left"
                iconWidth="14"
                iconHeight="14"
                className="rounded-5 mr-12"
                style={{ color: "var(--dark)" }}
                onClick={onBack}
                disabled={isSubmitting}
              />
            )}
            <Button
              type="submit"
              version={buttonVersion}
              bg={buttonBg}
              color={buttonColor}
              style={buttonStyle}
              disabled={isSubmitting}
            >
              {submitText}
            </Button>
          </div>
        )}
      </form>
    );
  },
);

FormBuilder.displayName = "FormBuilder";

export default FormBuilder;

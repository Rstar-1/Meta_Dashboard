import React from "react";
import Button from "../../../components/common/Button";
import Icon from "../../../components/common/Icon";
import { Image } from "../../../components/common/Image";
import Fields from "../../../components/forms/Fields";
import FormBuilder from "../../../components/forms/FormBuilder";
import { uploadCmsImageApi } from "../../../api/endpoints/cmsApi";
import { toSnakeKey } from "../../../feature/cmsSlice";
import { resolveImagePath, showToast } from "../../../utils";

const TYPE_META = {
  text: { label: "Text", bg: "#f1f5f9", color: "#334155" },
  image: { label: "Image", bg: "#eff6ff", color: "#2563eb" },
  video: { label: "Video", bg: "#fef3c7", color: "#d97706" },
  array: { label: "Array", bg: "#f3e8ff", color: "#7c3aed" },
};

const CHOICES = [
  { key: "text", label: "Text", icon: "File", desc: "A single text value: title, paragraph, button label" },
  { key: "image", label: "Image", icon: "Image", desc: "One uploaded image" },
  { key: "video", label: "Video", icon: "Video", desc: "One uploaded video" },
  { key: "array", label: "Array", icon: "List", desc: "A list of paired text and image items" },
];

const readVal = (v, fb = "") => (typeof v === "string" ? v : v?.target?.value ?? v?.value ?? fb);
const isFileLike = (v) => (typeof File !== "undefined" && v instanceof File) || (typeof Blob !== "undefined" && v instanceof Blob);

const toPair = (it) =>
  "text" in (it || {}) || "img" in (it || {}) || "video" in (it || {})
    ? { text: it?.text || "", img: it?.img || "", video: it?.video || "" }
    : it?.type === "video"
      ? { text: "", img: "", video: it?.value || "" }
      : it?.type === "image"
        ? { text: "", img: it?.value || "", video: "" }
        : { text: it?.value || "", img: "", video: "" };

const pairToEntries = (pair) => {
  const out = [];
  if (pair.text) out.push({ type: "text", value: pair.text });
  if (pair.img) out.push({ type: "image", value: pair.img });
  if (pair.video) out.push({ type: "video", value: pair.video });
  return out.length ? out : [{ type: "text", value: "" }];
};

const entriesToPairs = (entries = []) => {
  const pairs = [];
  let curr = null;
  let seen = new Set();
  for (const entry of entries) {
    const slot = entry.type === "image" ? "img" : entry.type === "video" ? "video" : "text";
    if (!curr || seen.has(slot)) {
      curr = { text: "", img: "", video: "" };
      pairs.push(curr);
      seen = new Set();
    }
    curr[slot] = entry.value || "";
    seen.add(slot);
  }
  const clean = (pairs.length ? pairs : [{ text: "", img: "", video: "" }]).map((p) => ({
    text: p.text || "",
    img: p.img || "",
    ...(p.video ? { video: p.video } : {}),
  }));
  return clean;
};

const normalizeArrayItems = (raw) =>
  (Array.isArray(raw) ? raw : []).map((it) => {
    const pairs = Array.isArray(it?.fields) && it.fields.length ? it.fields.map(toPair) : [toPair(it)];
    return { fields: pairs.flatMap(pairToEntries) };
  });

const serializeArrayItems = (items) =>
  items.map((item) => {
    const fields = entriesToPairs(item.fields || []);
    const first = fields[0] || { text: "", img: "" };
    return fields.length > 1 ? { ...first, fields } : first;
  });

const ACTIVE_UPLOADS = new Set();

const uploadPickedFile = (val, onResolved) => {
  const first = Array.isArray(val) ? val[0] : val;
  if (!first) return onResolved("");
  if (!isFileLike(first)) return onResolved(String(first));
  const isVideo = first.type?.startsWith("video/");
  const task = uploadCmsImageApi(first)
    .then((url) => {
      onResolved(url || "");
      showToast(`${isVideo ? "Video" : "Image"} uploaded`, "success");
    })
    .catch((err) => {
      showToast(err?.message || `Failed to upload ${isVideo ? "video" : "image"}`, "error");
    })
    .finally(() => {
      ACTIVE_UPLOADS.delete(task);
    });
  ACTIVE_UPLOADS.add(task);
  return task;
};

const ArrayItemRow = React.memo(({ item, index, total, onAddField, onRemoveField, onMove, onRemove, onChangeField }) => {
  const [showPicker, setShowPicker] = React.useState(false);

  return (
    <div className="bg-white grid-cols-1 gap-8">
      <div className="flex items-center justify-end gap-8">
        <Button icon="Plus" version="icon" bg="light-primary" color="primary" onClick={() => setShowPicker((p) => !p)} title="Add text, image, or video" />
        <Button icon="ChevronUp" version="icon" bg="forth" color="dark" disabled={index === 0} onClick={() => onMove(index, -1)} title="Move up" />
        <Button icon="ChevronDown" version="icon" bg="forth" color="dark" disabled={index === total - 1} onClick={() => onMove(index, 1)} title="Move down" />
        <Button icon="Close" version="icon" bg="light-danger" color="danger" onClick={() => onRemove(index)} title="Remove item" />
      </div>

      {showPicker && (
        <div className="flex items-center justify-end gap-8 p-8 bg-forth rounded-5">
          <Button text="+ Text" version="v0" variant="outline" border="#cbd5e1" color="dark" onClick={() => { onAddField(index, "text"); setShowPicker(false); }} />
          <Button text="+ Image" version="v0" variant="outline" border="#cbd5e1" color="dark" onClick={() => { onAddField(index, "image"); setShowPicker(false); }} />
          <Button text="+ Video" version="v0" variant="outline" border="#cbd5e1" color="dark" onClick={() => { onAddField(index, "video"); setShowPicker(false); }} />
        </div>
      )}

      {(item.fields || []).map((entry, fIdx) => (
        <div key={fIdx} className="grid-cols-1 gap-6 p-8 border-ec rounded-5">
          {item.fields.length > 1 && (
            <div className="flex items-center justify-between p-12 bg-forth rounded-5">
              <p className="small-text font-600 text-gray">Field {fIdx + 1}</p>
              <p className="small-text font-400 text-danger cursor-pointer" onClick={() => onRemoveField(index, fIdx)}>Delete</p>
            </div>
          )}
          {entry.type === "image" || entry.type === "video" ? (
            <Fields
              type="dragfile"
              label={entry.type === "video" ? "Video" : "Image"}
              accept={entry.type === "video" ? "video/*" : "image/*"}
              multiple={false}
              value={entry.value ? [entry.value] : []}
              onChange={(val) => uploadPickedFile(val, (url) => onChangeField(index, fIdx, url))}
            />
          ) : (
            <Fields type="text" label="Text" placeholder="Enter text" value={entry.value} onChange={(val) => onChangeField(index, fIdx, readVal(val))} />
          )}
        </div>
      ))}
    </div>
  );
});
ArrayItemRow.displayName = "ArrayItemRow";

const ContentBlockForm = React.memo(({ pageName, editingField, saving, onSave, onReset }) => {
  const [step, setStep] = React.useState(editingField ? editingField.type : "choose");
  const [name, setName] = React.useState(editingField?.name || "");
  const [value, setValue] = React.useState(editingField?.value || "");
  const [items, setItems] = React.useState(() => normalizeArrayItems(editingField?.items));
  const latestRef = React.useRef({ name, value, items });

  React.useEffect(() => {
    latestRef.current = { name, value, items };
  }, [name, value, items]);

  const chooseType = React.useCallback((nextType) => {
    setStep(nextType);
    if (nextType === "array") {
      setItems((prev) => (prev.length ? prev : [{ fields: [{ type: "text", value: "" }] }]));
    }
  }, []);

  const moveItem = React.useCallback((idx, dir) => {
    setItems((prev) => {
      const target = idx + dir;
      if (target < 0 || target >= prev.length) return prev;
      const next = [...prev];
      [next[idx], next[target]] = [next[target], next[idx]];
      return next;
    });
  }, []);

  const removeItem = React.useCallback((idx) => setItems((prev) => prev.filter((_, i) => i !== idx)), []);

  const addFieldToItem = React.useCallback((idx, fieldType = "text") => {
    setItems((prev) => prev.map((it, i) => (i === idx ? { ...it, fields: [...(it.fields || []), { type: fieldType, value: "" }] } : it)));
  }, []);

  const removeFieldFromItem = React.useCallback((idx, fIdx) => {
    setItems((prev) => prev.map((it, i) => (i === idx ? { ...it, fields: it.fields.filter((_, j) => j !== fIdx) } : it)));
  }, []);

  const setResolvedValue = React.useCallback((nextVal) => {
    latestRef.current = { ...latestRef.current, value: nextVal };
    setValue(nextVal);
  }, []);

  const changeItemField = React.useCallback((idx, fIdx, val) => {
    const updateList = (prev) =>
      prev.map((it, i) =>
        i === idx ? { ...it, fields: it.fields.map((p, j) => (j === fIdx ? { ...p, value: val } : p)) } : it,
      );
    latestRef.current = { ...latestRef.current, items: updateList(latestRef.current.items) };
    setItems(updateList);
  }, []);

  const handleAddItem = React.useCallback(() => {
    setItems((prev) => {
      const tpl = prev[prev.length - 1]?.fields?.length ? prev[prev.length - 1].fields : [{ type: "text", value: "" }];
      return [...prev, { fields: tpl.map((f) => ({ type: f.type, value: "" })) }];
    });
  }, []);

  const handleBack = React.useCallback(() => setStep("choose"), []);

  const blockFields = React.useMemo(() => {
    const list = [
      {
        name: "name",
        label: "Field name",
        type: "text",
        required: true,
        placeholder: step === "array" ? "e.g. Array 1 - Highlights" : "e.g. Hero title",
      },
    ];
    if (step === "text") {
      list.push({ name: "value", label: "Text", type: "textarea", placeholder: `Write ${pageName} text value...` });
    } else if (step === "image") {
      list.push({ name: "value", label: "Image", type: "dragfile", accept: "image/*", multiple: false });
    } else if (step === "video") {
      list.push({ name: "value", label: "Video", type: "dragfile", accept: "video/*", multiple: false });
    }
    return list;
  }, [step, pageName]);

  const formValues = React.useMemo(
    () => ({ name, value: step === "image" || step === "video" ? (value ? [value] : []) : value }),
    [name, value, step],
  );

  const handleFormChange = React.useCallback((fieldName, val) => {
    if (fieldName === "name") return setName(readVal(val));
    if (fieldName === "value") {
      if (step === "image" || step === "video") uploadPickedFile(val, setResolvedValue);
      else setValue(readVal(val));
    }
  }, [step, setResolvedValue]);

  const handleFormSubmit = React.useCallback(async (data) => {
    if (ACTIVE_UPLOADS.size > 0) {
      await Promise.allSettled([...ACTIVE_UPLOADS]);
    }
    const cur = latestRef.current;
    const cleanName = String(data?.name ?? cur.name).trim();
    if (!cleanName) return showToast("Field name is required", "error");
    onSave(
      {
        id: editingField?.id || `fld-${Date.now()}`,
        name: cleanName,
        key: editingField?.key || toSnakeKey(cleanName),
        type: step,
        value: step === "array" ? "" : cur.value,
        items: step === "array" ? serializeArrayItems(cur.items) : [],
      },
      Boolean(editingField),
    );
    onReset();
  }, [editingField, step, onSave, onReset]);

  if (step === "choose") {
    return (
      <div className="grid-cols-1 gap-10">
        {CHOICES.map((ch) => (
          <div key={ch.key} onClick={() => chooseType(ch.key)} className="flex items-center gap-12 cursor-pointer p-10 bg-white rounded-5">
            <div className="rounded-5 icon-lg bg-primary flex items-center justify-center">
              <Icon name={ch.icon} width="16" height="16" stroke="var(--white)" />
            </div>
            <div>
              <p className="small-text font-600 text-dark">{ch.label}</p>
              <p className="mini-text text-gray">{ch.desc}</p>
            </div>
          </div>
        ))}
      </div>
    );
  }

  return (
    <FormBuilder
      fields={blockFields}
      values={formValues}
      onChange={handleFormChange}
      onSubmit={handleFormSubmit}
      submitType="json"
      onBack={!editingField ? handleBack : undefined}
      backText="Back"
      submitText={editingField ? "Save changes" : "Add to page"}
      buttonClassName="flex items-center justify-end pt-15"
      isSubmitting={saving}
    >
      {step === "array" && (
        <div className="grid-cols-1 gap-12 mt-10 p-12 bg-white rounded-5">
          {items.map((item, idx) => (
            <ArrayItemRow
              key={idx}
              item={item}
              index={idx}
              total={items.length}
              onAddField={addFieldToItem}
              onRemoveField={removeFieldFromItem}
              onMove={moveItem}
              onRemove={removeItem}
              onChangeField={changeItemField}
            />
          ))}
          <div className="flex justify-end">
            <Button text="Add Fields" version="v2" variant='outline' bg='gray' color='white' onClick={handleAddItem} />
          </div>
        </div>
      )}
    </FormBuilder>
  );
});
ContentBlockForm.displayName = "ContentBlockForm";

const ContentBlockCard = React.memo(({ field, index, total, onMove, onEdit, onDelete }) => {
  const meta = TYPE_META[field.type] || TYPE_META.text;
  const groups = React.useMemo(
    () => (Array.isArray(field.items) ? field.items : []).map((it) => (Array.isArray(it?.fields) && it.fields.length ? it.fields.map(toPair) : [toPair(it)])),
    [field.items],
  );

  return (
    <div className="rounded-5 overflow-hidden">
      <div className="flex items-center justify-between gap-8 bg-tertiary p-10">
        <div className="flex items-center gap-8">
          <h3 className="headmini-text font-500 text-dark">{field.name}</h3>
          <p className="mini-text font-500" style={{ color: meta.color }}>
            {meta.label}
          </p>
        </div>
        <div className="flex items-center gap-6">
          <Button icon="ChevronUp" version="icon" bg="white" color="gray" disabled={index === 0} onClick={() => onMove(index, -1)} title="Move up" />
          <Button icon="ChevronDown" version="icon" bg="white" color="gray" disabled={index === total - 1} onClick={() => onMove(index, 1)} title="Move down" />
          <Button icon="Edit" version="icon" bg="light-primary" color="primary" onClick={() => onEdit(field)} title="Edit block" />
          <Button icon="Trash" version="icon" bg="light-danger" color="danger" onClick={() => onDelete(index)} />
        </div>
      </div>

      <div className="p-12 bg-white">
        {field.type === "text" && <p className="small-text text-gray">{field.value || "—"}</p>}

        {field.type === "image" && (
          <div className="rounded-5 w-full h-250">
            {field.value ? (
              <Image src={field.value} alt={field.name} className='flex w-full h-full object-cover' />
            ) : (
              <span className="mini-text font-600 text-gray">{field.name}</span>
            )}
          </div>
        )}

        {field.type === "video" && (
          <div className="rounded-5 w-full h-250 overflow-hidden bg-forth flex items-center justify-center">
            {field.value ? (
              <video src={resolveImagePath(field.value)} controls playsInline className="w-full h-full object-cover rounded-5" />
            ) : (
              <span className="mini-text font-600 text-gray">{field.name}</span>
            )}
          </div>
        )}

        {field.type === "array" && (
          <div className="grid-cols-2 gap-6">
            {groups.map((grp, gIdx) => (
              <div key={gIdx} className="bg-forth p-10 grid-cols-1 gap-8">
                {grp.map((p, pIdx) => (
                  <div key={pIdx} className="grid-cols-1 gap-4">
                    {p.img && <Image src={p.img} alt={p.text || field.name} className='w-full h-200 object-cover flex rounded-5' />}
                    {p.video && <video src={resolveImagePath(p.video)} controls playsInline className='w-full h-200 object-cover flex rounded-5' />}
                    {(p.text || (!p.img && !p.video)) && (
                      <p className="font-400 mini-text text-gray bg-white p-10 rounded-5">{p.text || "Empty"}</p>
                    )}
                  </div>
                ))}
              </div>
            ))}
          </div>
        )}
      </div>
    </div>
  );
});
ContentBlockCard.displayName = "ContentBlockCard";

const CmsContentEditor = React.memo(({
  page,
  saving = false,
  modalState = { open: true, field: null, key: 0 },
  onCloseModal,
  onOpenEdit,
  onSaveFields,
}) => {
  const fields = React.useMemo(() => (Array.isArray(page?.fields) ? page.fields : []), [page]);
  const editingField = modalState?.field || null;

  const moveBlock = React.useCallback((idx, dir) => {
    const target = idx + dir;
    if (target < 0 || target >= fields.length) return;
    const next = [...fields];
    [next[idx], next[target]] = [next[target], next[idx]];
    onSaveFields(next);
  }, [fields, onSaveFields]);

  const deleteBlock = React.useCallback((idx) => {
    onSaveFields(fields.filter((_, i) => i !== idx));
  }, [fields, onSaveFields]);

  const handleSaveBlock = React.useCallback((block, isEdit) => {
    onSaveFields(isEdit ? fields.map((f) => (f.id === block.id ? block : f)) : [...fields, block]);
  }, [fields, onSaveFields]);

  return (
    <div className="flex md-flex-column items-start w-full gap-12">
      <div className="w-65 md-w-full">
        {fields.length === 0 ? (
          <div className="bg-white rounded-5 h-500 flex justify-center items-center">
            <p className="small-text text-gray font-500">No content blocks on this page yet. Choose a content type on the right to start.</p>
          </div>
        ) : (
          <div className="grid-cols-1 gap-10">
            {fields.map((field, idx) => (
              <ContentBlockCard
                key={field.id || idx}
                field={field}
                index={idx}
                total={fields.length}
                onMove={moveBlock}
                onEdit={onOpenEdit}
                onDelete={deleteBlock}
              />
            ))}
          </div>
        )}
      </div>

      <div className="w-35 md-w-full">
        <ContentBlockForm
          key={editingField?.id || `new-${modalState?.key || 0}`}
          pageName={page?.pageName || "Page"}
          editingField={editingField}
          saving={saving}
          onSave={handleSaveBlock}
          onReset={onCloseModal}
        />
      </div>
    </div>
  );
});
CmsContentEditor.displayName = "CmsContentEditor";

export default CmsContentEditor;

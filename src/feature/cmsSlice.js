import { createEntitySlice } from "./sliceHelper.js";
import {
  cmsApi,
  getCmsPagesApi,
  getCmsPageByIdApi,
  createCmsPageApi,
  updateCmsPageApi,
  deleteCmsPageApi,
  bulkDeleteCmsPagesApi,
} from "../api/endpoints/cmsApi.js";

export { cmsApi };

export const toSnakeKey = (name = "", idx = 0) =>
  String(name)
    .trim()
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, "_")
    .replace(/^_+|_+$/g, "") || `field_${idx + 1}`;

export const buildCmsApiResponse = (fields = []) => {
  const out = {};
  (Array.isArray(fields) ? fields : []).forEach((f, idx) => {
    const key = f.key || toSnakeKey(f.name, idx);
    if (f.type === "array") {
      const normalized = (Array.isArray(f.items) ? f.items : []).map((it) => {
        if (Array.isArray(it?.fields) && it.fields.length > 0) {
          return it.fields.map((p) => ({
            text: p?.text || "",
            img: p?.img || "",
            ...(p?.video ? { video: p.video } : {}),
          }));
        }
        return [
          {
            text: it?.text ?? (it?.type !== "image" && it?.type !== "video" ? it?.value || "" : ""),
            img: it?.img ?? (it?.type === "image" ? it?.value || "" : ""),
            ...(it?.video || (it?.type === "video" && it?.value) ? { video: it?.video || it?.value } : {}),
          },
        ];
      });
      const isGrouped = normalized.some((grp) => grp.length > 1);
      out[key] = isGrouped ? normalized : normalized.map((grp) => grp[0]);
    } else if (f.type === "image") {
      out[key] = f.value || "[image]";
    } else if (f.type === "video") {
      out[key] = f.value || "[video]";
    } else {
      out[key] = f.value || "";
    }
  });
  return out;
};

export const normalizeCmsPage = (p) => {
  if (!p || typeof p !== "object") return p;
  const id = p.id || (p._id?.$oid ? p._id.$oid : p._id) || "";
  const createdby = p.createdby || p.createdBy || null;
  const fields = Array.isArray(p.fields) ? p.fields : [];
  let textCount = 0;
  let imageCount = 0;
  let videoCount = 0;
  let arrayCount = 0;
  fields.forEach((f) => {
    if (f?.type === "text") textCount += 1;
    else if (f?.type === "image") imageCount += 1;
    else if (f?.type === "video") videoCount += 1;
    else if (f?.type === "array") arrayCount += 1;
  });

  const rawVendorBy = p.vendorBy || p.VendorBy || null;
  const sameSelfVendor =
    createdby &&
    rawVendorBy &&
    String(createdby._id || createdby.id || createdby) === String(rawVendorBy._id || rawVendorBy.id || rawVendorBy);
  const vendorBy = sameSelfVendor ? null : rawVendorBy;

  return {
    ...p,
    _id: p._id?.$oid ? p._id.$oid : p._id || id,
    id: String(id),
    pageName: p.pageName || p.name || "",
    name: p.pageName || p.name || "",
    slug: p.slug || "/",
    fields,
    textCount: p.textCount ?? textCount,
    imageCount: p.imageCount ?? imageCount,
    videoCount: p.videoCount ?? videoCount,
    arrayCount: p.arrayCount ?? arrayCount,
    apiResponse: p.apiResponse || buildCmsApiResponse(fields),
    isActive: p.isActive !== undefined ? Boolean(p.isActive) : true,
    isDeleted: Boolean(p.isDeleted),
    createdby,
    createdBy: createdby,
    vendorBy,
    createdAt: p.createdAt?.$date || p.createdAt || new Date().toISOString(),
    updatedAt: p.updatedAt?.$date || p.updatedAt || new Date().toISOString(),
  };
};

const cmsEntity = createEntitySlice({
  name: "cmsPages",
  itemKey: "pages",
  singular: "cmsPage",
  plural: "cmsPages",
  api: {
    getAll: getCmsPagesApi,
    getById: getCmsPageByIdApi,
    create: createCmsPageApi,
    update: updateCmsPageApi,
    delete: deleteCmsPageApi,
    bulkDelete: bulkDeleteCmsPagesApi,
  },
  normalizer: normalizeCmsPage,
});

export const cmsSlice = cmsEntity.slice;
export const cmsReducer = cmsEntity.reducer;
export const useCmsPages = cmsEntity.useHook;
export default cmsReducer;

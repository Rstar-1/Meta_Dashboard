import { io } from "socket.io-client";
import { apiSlice } from "./apiSlice.js";
import { store } from "../app/server/store.js";

const SOCKET_URL = import.meta.env.VITE_API_URL || "http://localhost:5000";

const ENTITY_TAGS = {
  Product: ["Product", "ProductCategory"],
  ProductCategory: ["ProductCategory"],
  Blog: ["Blog", "BlogCategory"],
  BlogCategory: ["BlogCategory"],
  Lead: ["Lead"],
  Schedule: ["Schedule"],
  Notification: ["Notification"],
  SEO: ["SEO"],
  Location: ["Location"],
  User: ["User"],
  Role: ["Role"],
  Project: ["Project"],
  SocialPost: ["Social"],
  Company: ["Company"],
  Employee: ["Employee"],
  AccountCompany: ["AccountCompany"],
  AccountTransaction: ["AccountTransaction", "AccountCompany"],
  AccountInvoice: ["AccountInvoice", "AccountCompany", "AccountTransaction"],
  CmsPage: ["CmsPage"],
  Review: ["Review", "Product"],
};

let socketInstance = null;
let connectedToken = "";

const getToken = () => {
  if (typeof window === "undefined") return "";
  const raw = window.localStorage.getItem("token") || "";
  return raw && raw !== "null" && raw !== "undefined" ? raw : "";
};

export const disconnectRealtimeSocket = () => {
  if (socketInstance) {
    socketInstance.disconnect();
    socketInstance = null;
  }
  connectedToken = "";
};

export const connectRealtimeSocket = () => {
  const token = getToken();
  if (!token) {
    disconnectRealtimeSocket();
    return null;
  }
  if (socketInstance && connectedToken === token) return socketInstance;
  if (socketInstance) disconnectRealtimeSocket();

  connectedToken = token;
  socketInstance = io(SOCKET_URL, {
    path: "/socket.io",
    auth: { token },
    transports: ["websocket", "polling"],
    reconnection: true,
    reconnectionDelay: 2000,
  });

  socketInstance.on("realtime:update", (payload = {}) => {
    const tags = new Set(ENTITY_TAGS[payload.entityType] || []);
    if (payload?.data?.hasNotification) tags.add("Notification");
    if (tags.size > 0) {
      store.dispatch(apiSlice.util.invalidateTags(Array.from(tags)));
    }
    if (typeof window !== "undefined") {
      window.dispatchEvent(new CustomEvent("realtime-entity-updated", { detail: payload }));
    }
  });

  return socketInstance;
};

import React from "react";
import { useLocation, useNavigate } from "react-router-dom";

import { DEFAULT_PAGE } from "../../utils/sidebar";
import {
  getAccountId,
  getSavedAccounts,
  resolveImagePath,
  showToast,
  signOutAllAccounts,
  signOutCurrentAccount,
  switchAccountSession,
  upsertSavedAccount,
  useCurrentUser,
} from "../../utils";
import { apiSlice } from "../../api/apiSlice";
import { setAuthUser, useAuth } from "../../feature/authSlice";
import {
  useClearAllNotificationsMutation,
  useGetNotificationsQuery,
  useMarkNotificationReadMutation,
  useRespondNotificationActionMutation,
} from "../../api/endpoints/notificationApi";
import Container from "../common/Container";
import Button from "../common/Button";
import Icon from "../common/Icon";
import Image from "../common/Image";
import Dropdown from "../common/Dropdown";

const AVATAR_TONES = [
  ["#dbeafe", "#1d4ed8"],
  ["#f3e8ff", "#7e22ce"],
  ["#fef3c7", "#b45309"],
  ["#dcfce7", "#15803d"],
  ["#e2e8f0", "#334155"],
];

const getInitials = (name = "S") => {
  const parts = String(name).trim().split(/\s+/).filter(Boolean);
  return parts.length > 1
    ? `${parts[0][0]}${parts[1][0]}`.toUpperCase()
    : String(name).slice(0, 2).toUpperCase() || "S";
};

const formatRelativeTime = (dateVal) => {
  if (!dateVal) return "just now";
  const sec = Math.max(0, Math.floor((Date.now() - new Date(dateVal).getTime()) / 1000));
  if (sec < 60) return "just now";
  if (sec < 3600) return `${Math.floor(sec / 60)} mins ago`;
  if (sec < 86400) return `${Math.floor(sec / 3600)} hours ago`;
  return `${Math.floor(sec / 86400)} days ago`;
};

const titleFromPath = (path) =>
  path.split("/").filter(Boolean).pop()?.replace(/-/g, " ").replace(/\b\w/g, (c) => c.toUpperCase()) || "Dashboard";

const getNotifId = (n) => n?.id || n?._id;
const onRowEnter = (e) => { e.currentTarget.style.backgroundColor = "#f8fafc"; };
const onRowLeave = (e) => { e.currentTarget.style.backgroundColor = "transparent"; };

const NotificationItem = React.memo(({ item, index, isLast, isAdmin, busyId, onRead, onAction }) => {
  const [bg, fg] = AVATAR_TONES[index % AVATAR_TONES.length];
  const avatarSrc = resolveImagePath(item.actorAvatar || "");
  const id = getNotifId(item);
  const showPendingActions = isAdmin && item.requiresAction && item.actionStatus === "pending";
  const resolvedBadge = item.actionStatus === "accepted" || item.actionStatus === "declined";

  return (
    <div
      onClick={() => item.unread && onRead(id)}
      style={{ borderBottom: isLast ? "none" : "1px solid #f1f5f9", transition: "background-color 0.15s ease" }}
      className="flex items-start gap-12 cursor-pointer p-10"
      onMouseEnter={onRowEnter}
      onMouseLeave={onRowLeave}
    >
      <div style={{ backgroundColor: bg, color: fg }} className="icon-lg rounded-5 overflow-hidden">
        {avatarSrc ? <Image src={avatarSrc} alt={item.actorName || "User"} className="w-full h-full object-cover" /> : getInitials(item.actorName)}
      </div>
      <div className="w-80">
        <h6 className="headmini-text line-clamp1 text-dark font-500">
          {item.actorName || "System"} {item.actionText} {item.targetName}
        </h6>
        <p className="mini-text text-gray font-400">
          {formatRelativeTime(item.createdAt)}
          {item.context ? ` \u2022 ${item.context}` : ""}
        </p>
        {showPendingActions && (
          <div className="flex items-center gap-8 mt-6" onClick={(e) => e.stopPropagation()}>
            <Button text="Accept" version="v0" bg="success" color="white" className="px-10 py-4 mini-text" disabled={busyId === id} onClick={() => onAction(id, "accept")} />
            <Button text="Decline" version="v0" bg="danger" variant="outline" border="danger" color="danger" className="px-10 py-4 mini-text" disabled={busyId === id} onClick={() => onAction(id, "decline")} />
          </div>
        )}
        {!showPendingActions && resolvedBadge && (
          <span className="inline-block mt-4 mini-text font-600 capitalize" style={{ color: item.actionStatus === "accepted" ? "#15803d" : "#b91c1c" }}>
            {item.actionStatus}
          </span>
        )}
      </div>
      <span className="dot rounded-full mt-3" style={{ backgroundColor: item.unread ? "var(--success)" : "transparent" }} />
    </div>
  );
});

const Header = () => {
  const { pathname } = useLocation();
  const navigate = useNavigate();
  const { user, isAdmin } = useCurrentUser();
  const { dispatch } = useAuth();

  const userKey = String(getAccountId(user));
  const [failedSrc, setFailedSrc] = React.useState(null);
  const [openMenu, setOpenMenu] = React.useState(null);
  const [busyId, setBusyId] = React.useState(null);
  const [dismissedState, setDismissedState] = React.useState({ userKey: "", ids: [] });
  const dismissedIds = React.useMemo(
    () => (dismissedState.userKey === userKey ? dismissedState.ids : []),
    [dismissedState, userKey],
  );
  const [savedTick, setSavedTick] = React.useState(0);
  const notifTriggerRef = React.useRef(null);
  const profileTriggerRef = React.useRef(null);

  const hasToken = Boolean(user && typeof localStorage !== "undefined" && localStorage.getItem("token"));
  const { data: notifRes, refetch: refetchNotifications } = useGetNotificationsQuery(
    { limit: 20, unreadOnly: true },
    { skip: !hasToken, pollingInterval: 60000, refetchOnFocus: true, refetchOnReconnect: true, refetchOnMountOrArgChange: true },
  );
  const [markNotificationRead] = useMarkNotificationReadMutation();
  const [clearAllNotifications] = useClearAllNotificationsMutation();
  const [respondNotificationAction] = useRespondNotificationActionMutation();

  const notifData = notifRes?.data || notifRes || {};
  const rawNotifs = React.useMemo(
    () => (Array.isArray(notifData.notifications) ? notifData.notifications : []),
    [notifData.notifications],
  );
  const unreadNotifs = React.useMemo(
    () => rawNotifs.filter((n) => n.unread !== false && !dismissedIds.includes(getNotifId(n))),
    [rawNotifs, dismissedIds],
  );
  const notifications = React.useMemo(() => unreadNotifs.slice(0, 5), [unreadNotifs]);
  const pendingDismissCount = React.useMemo(
    () => rawNotifs.filter((n) => n.unread !== false && dismissedIds.includes(getNotifId(n))).length,
    [rawNotifs, dismissedIds],
  );
  const unreadCount = Math.max(0, Number(notifData.unreadCount ?? unreadNotifs.length) - pendingDismissCount);
  const hasNotifications = notifications.length > 0;

  React.useEffect(() => {
    if (!hasToken) return undefined;
    refetchNotifications();
    let timer = null;
    const onMutated = () => {
      refetchNotifications();
      if (timer) window.clearTimeout(timer);
      timer = window.setTimeout(() => refetchNotifications(), 750);
    };
    const onRealtime = (e) => {
      if (e?.detail?.entityType === "Notification" || e?.detail?.data?.hasNotification) {
        refetchNotifications();
      }
    };
    window.addEventListener("api-mutation-completed", onMutated);
    window.addEventListener("realtime-entity-updated", onRealtime);
    return () => {
      if (timer) window.clearTimeout(timer);
      window.removeEventListener("api-mutation-completed", onMutated);
      window.removeEventListener("realtime-entity-updated", onRealtime);
    };
  }, [hasToken, user?._id, user?.id, refetchNotifications]);

  React.useEffect(() => {
    if (hasToken && openMenu === "notifications") refetchNotifications();
  }, [hasToken, openMenu, refetchNotifications]);

  const profile = React.useMemo(() => {
    const name = (user?.fullname || user?.name || "Admin User").trim();
    const rawHandle =
      user?.username ||
      (user?.email && String(user.email).includes("@") ? String(user.email).split("@")[0] : "") ||
      user?.rolename ||
      user?.role ||
      "";
    return {
      name,
      initials: getInitials(name),
      subtext: user?.mobile || user?.email || "9876543210",
      handle: rawHandle ? `@${String(rawHandle).replace(/^@/, "").toLowerCase()}` : "",
      image: resolveImagePath(user?.image || user?.avatar || user?.profileImage || ""),
      website: user?.website || "",
    };
  }, [user]);

  const showAvatarImg = Boolean(profile.image) && failedSrc !== profile.image;

  const { pageTitle, pageDescription } = React.useMemo(() => {
    const matched = DEFAULT_PAGE.find((p) => p.path === pathname);
    return { pageTitle: matched?.title || titleFromPath(pathname), pageDescription: matched?.description || "" };
  }, [pathname]);

  React.useEffect(() => {
    if (hasToken && user) upsertSavedAccount(user);
    const onSync = () => setSavedTick((t) => t + 1);
    window.addEventListener("auth-user-changed", onSync);
    window.addEventListener("storage", onSync);
    return () => {
      window.removeEventListener("auth-user-changed", onSync);
      window.removeEventListener("storage", onSync);
    };
  }, [hasToken, user]);

  React.useEffect(() => { document.title = pageTitle; }, [pageTitle]);

  const closeMenu = React.useCallback(() => setOpenMenu(null), []);
  const toggleMenu = React.useCallback((menu) => setOpenMenu((prev) => (prev === menu ? null : menu)), []);

  const addDismissedIds = React.useCallback((nextIds) => {
    const list = (Array.isArray(nextIds) ? nextIds : [nextIds]).filter(Boolean);
    if (!list.length) return;
    setDismissedState((prev) => ({
      userKey,
      ids: Array.from(new Set([...(prev.userKey === userKey ? prev.ids : []), ...list])),
    }));
  }, [userKey]);

  const removeDismissedIds = React.useCallback((dropIds) => {
    const dropSet = new Set(Array.isArray(dropIds) ? dropIds : [dropIds]);
    setDismissedState((prev) => ({
      userKey,
      ids: (prev.userKey === userKey ? prev.ids : []).filter((x) => !dropSet.has(x)),
    }));
  }, [userKey]);

  const markRead = React.useCallback((id) => {
    if (!id) return;
    addDismissedIds(id);
    markNotificationRead(id).catch(() => removeDismissedIds(id));
  }, [addDismissedIds, removeDismissedIds, markNotificationRead]);

  const clearAll = React.useCallback(() => {
    const ids = rawNotifs.map(getNotifId).filter(Boolean);
    addDismissedIds(ids);
    clearAllNotifications().catch(() => removeDismissedIds(ids));
  }, [addDismissedIds, removeDismissedIds, clearAllNotifications, rawNotifs]);

  const handleNotifAction = React.useCallback(async (id, action) => {
    setBusyId(id);
    try {
      await respondNotificationAction({ id, action }).unwrap();
      addDismissedIds(id);
      window.dispatchEvent(new CustomEvent("notification-action-completed"));
      showToast(`Request ${action === "accept" ? "accepted" : "declined"}`, "success");
    } catch (err) {
      showToast(err?.data?.message || "Action failed", "error");
    } finally {
      setBusyId(null);
    }
  }, [addDismissedIds, respondNotificationAction]);

  const handleGoToStore = React.useCallback(() => {
    const site = String(profile.website || "").trim();
    if (site) {
      const targetUrl = /^https?:\/\//i.test(site) ? site : `https://${site}`;
      window.open(targetUrl, "_blank", "noopener,noreferrer");
      return;
    }
    navigate("/management/vendor");
  }, [profile.website, navigate]);

  const handleLogout = React.useCallback(() => {
    const { switchedTo } = signOutCurrentAccount();
    dispatch(apiSlice.util.resetApiState());
    dispatch(setAuthUser(switchedTo));
    setSavedTick((t) => t + 1);
    if (switchedTo) {
      showToast(`Signed out. Switched to ${switchedTo.fullname || switchedTo.name || "next account"}.`, "info");
      navigate("/dashboard");
    } else {
      showToast("You have been logged out.", "info");
      navigate("/login");
    }
  }, [dispatch, navigate]);

  const handleSignOutAll = React.useCallback(() => {
    signOutAllAccounts();
    dispatch(apiSlice.util.resetApiState());
    dispatch(setAuthUser(null));
    setSavedTick((t) => t + 1);
    showToast("Signed out of all accounts.", "info");
    navigate("/login");
  }, [dispatch, navigate]);

  const handleSelectAccount = React.useCallback(
    (account) => {
      if (!account || account.active) return;
      const nextUser = switchAccountSession(account.id);
      if (!nextUser) {
        showToast("Please sign in again to switch to this account.", "info");
        navigate("/login");
        return;
      }
      dispatch(apiSlice.util.resetApiState());
      dispatch(setAuthUser(nextUser));
      setSavedTick((t) => t + 1);
      showToast(`Switched to ${account.name}`, "success");
      navigate("/dashboard");
    },
    [dispatch, navigate],
  );

  const profileMenuItems = React.useMemo(
    () => [
      { label: "My profile", subtext: profile.handle, icon: "Users", onClick: () => navigate("/settings/profile") },
      { label: "Go to store", icon: "Bag", onClick: handleGoToStore },
      { label: "Account settings", icon: "Settings", onClick: () => navigate("/settings/profile") },
      { label: "Sign out", icon: "Logout", onClick: handleLogout },
    ],
    [profile.handle, navigate, handleGoToStore, handleLogout],
  );

  const accountSwitcherList = React.useMemo(() => {
    void savedTick;
    const saved = getSavedAccounts();
    const hasCurrentInSaved = Boolean(userKey && saved.some((acc) => String(acc.id) === userKey));
    const currentFallback = user
      ? [
          {
            id: userKey || "current",
            name: profile.name,
            subtext: user?.email || user?.mobile || profile.subtext,
            image: user?.image || user?.avatar || user?.profileImage || "",
            verified: Boolean(user?.isOtpVerified ?? user?.verified),
          },
        ]
      : [];
    const entries = hasCurrentInSaved ? saved : [...currentFallback, ...saved];
    return entries.map((acc) => {
      const name = acc.fullname || acc.name || "User";
      const isCurrent = Boolean(userKey && String(acc.id) === userKey) || (!userKey && entries.length === 1);
      return {
        id: acc.id,
        name,
        initials: getInitials(name),
        subtext: acc.email || acc.mobile || acc.subtext || "",
        image: resolveImagePath(acc.image || acc.avatar || ""),
        verified: Boolean(acc.verified),
        active: isCurrent,
      };
    });
  }, [savedTick, user, userKey, profile.name, profile.subtext]);

  const isDashboard = pathname === "/dashboard";

  return (
    <Container version="v0" Component="header" className="w-full bg-white sticky top-0 z-888 bordb">
      <div className="flex items-center justify-between px-12 py-8">
        <div className="flex items-center gap-8">
          <Button
            version="icon"
            icon={isDashboard ? "Box" : "ChevronLeft"}
            bg="primary"
            variant='outline'
            className="p-10"
            {...(!isDashboard && { onClick: () => navigate(-1) })}
          />
          <div>
            <h2 className="mid-text text-secondary font-500">{pageTitle}</h2>
            {pageDescription && <p className="mini-text text-gray text-muted font-400">{pageDescription}</p>}
          </div>
        </div>

        <div className="flex items-center gap-12">
          <div className="relative">
            <span ref={notifTriggerRef} className="inline-flex relative">
              <Button icon="Bell" version="icon" bg="transparent" color="gray" border="gray" onClick={() => toggleMenu("notifications")} aria-label="Notifications" className="p-11" />
              {unreadCount > 0 && (
                <p className="flex items-center justify-center bg-primary rounded-20 absolute text-white" style={{ top: "-17px", right: "-8px", width: "20px", height: "20px", fontSize: "9px" }}>
                  {unreadCount}
                </p>
              )}
            </span>

            <Dropdown isOpen={openMenu === "notifications"} onClose={closeMenu} triggerRef={notifTriggerRef} align="right" minWidth="360px" style={{ maxWidth: "calc(100vw - 24px)", borderRadius: "5px" }}>
              <div className="flex items-center justify-between p-10 bordb">
                <h5 className="mid-text text-dark font-500">Notifications</h5>
                <p
                  onClick={hasNotifications ? clearAll : undefined}
                  style={{ color: hasNotifications ? "var(--info)" : "var(--gray)", cursor: hasNotifications ? "pointer" : "default" }}
                  className="mini-text font-400 capitalize"
                >
                  Clear all
                </p>
              </div>
              <div style={{ maxHeight: "360px", overflowY: "auto" }}>
                {hasNotifications ? (
                  notifications.map((n, index) => (
                    <NotificationItem
                      key={getNotifId(n) || index}
                      item={n}
                      index={index}
                      isLast={index === notifications.length - 1}
                      isAdmin={isAdmin}
                      busyId={busyId}
                      onRead={markRead}
                      onAction={handleNotifAction}
                    />
                  ))
                ) : (
                  <p className="mini-text text-gray text-center p-20">No notifications yet</p>
                )}
              </div>
            </Dropdown>
          </div>

          <div className="relative bg-forth p-5 rounded-5">
            <div ref={profileTriggerRef} onClick={() => toggleMenu("profile")} className="flex items-center gap-10 cursor-pointer">
              <div className="icon-lg rounded-5 overflow-hidden">
                {showAvatarImg ? <Image src={profile.image} alt={profile.name || "User"} className="w-full h-full object-cover" onError={() => setFailedSrc(profile.image)} /> : profile.initials}
              </div>
              <div>
                <h5 className="headmini-text font-500 text-dark">{profile.name}</h5>
                <p className="mini-text text-gray font-400">{profile.subtext}</p>
              </div>
              <Icon name="ChevronDown" width="14" height="14" stroke="var(--dark)" style={{ transform: openMenu === "profile" ? "rotate(180deg)" : "rotate(0deg)", transition: "transform 0.2s ease" }} />
            </div>
            <Dropdown
              isOpen={openMenu === "profile"}
              onClose={closeMenu}
              triggerRef={profileTriggerRef}
              align="right"
              minWidth="280px"
              style={{ maxWidth: "calc(100vw - 24px)" }}
              items={profileMenuItems}
              accounts={accountSwitcherList}
              switchLabel="Switch Account"
              onSelectAccount={handleSelectAccount}
              footerAction={{ label: "Sign out of all accounts", icon: "Logout", onClick: handleSignOutAll }}
            />
          </div>
        </div>
      </div>
    </Container>
  );
};

export default React.memo(Header);

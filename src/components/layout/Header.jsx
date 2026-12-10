import React from "react";
import { useLocation, useNavigate } from "react-router-dom";

import { DEFAULT_PAGE, getSidebarPages } from "../../utils/apiData";
import { resolveImagePath, setCurrentUser, showToast, useCurrentUser } from "../../utils";
import { useAuth } from "../../feature/authSlice";
import { useGetUserProfileQuery } from "../../feature/userSlice";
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
  return parts.length > 1 ? `${parts[0][0]}${parts[1][0]}`.toUpperCase() : String(name).slice(0, 2).toUpperCase() || "S";
};

const formatRelativeTime = (dateVal) => {
  if (!dateVal) return "just now";
  const diffSec = Math.max(0, Math.floor((Date.now() - new Date(dateVal).getTime()) / 1000));
  if (diffSec < 60) return "just now";
  if (diffSec < 3600) return `${Math.floor(diffSec / 60)} mins ago`;
  if (diffSec < 86400) return `${Math.floor(diffSec / 3600)} hours ago`;
  return `${Math.floor(diffSec / 86400)} days ago`;
};

const Header = () => {
  const { pathname } = useLocation();
  const navigate = useNavigate();
  const { user: authUser, isAuthenticated, logout } = useAuth();
  const { user: syncedUser } = useCurrentUser();
  const [failedSrc, setFailedSrc] = React.useState(null);

  const hasToken = Boolean(
    isAuthenticated ||
    (typeof window !== "undefined" && localStorage.getItem("token") && localStorage.getItem("token") !== "null"),
  );
  const { data: profileRes } = useGetUserProfileQuery(undefined, { skip: !hasToken });

  const remoteProfile = React.useMemo(() => {
    const raw = profileRes?.data !== undefined ? profileRes.data : profileRes;
    const obj = raw?.user && typeof raw.user === "object" ? raw.user : raw;
    return obj && typeof obj === "object" && (obj._id || obj.id || obj.email || obj.fullname) ? obj : null;
  }, [profileRes]);

  React.useEffect(() => {
    if (!remoteProfile) return;
    const rImg = remoteProfile.image || remoteProfile.avatar || remoteProfile.profileImage || "";
    const curImg = syncedUser?.image || syncedUser?.avatar || syncedUser?.profileImage || "";
    if (rImg && !curImg && !syncedUser?._avatarCleared) {
      setCurrentUser({ image: rImg, avatar: rImg });
    }
  }, [remoteProfile, syncedUser]);

  const activeUser = React.useMemo(() => {
    if (!authUser && !syncedUser && !remoteProfile) return null;
    const base = { ...(remoteProfile || {}), ...(authUser || {}), ...(syncedUser || {}) };
    const cleared = Boolean(syncedUser?._avatarCleared && !syncedUser?.image);
    const resolvedImg = cleared
      ? ""
      : syncedUser?.image ||
      syncedUser?.avatar ||
      syncedUser?.profileImage ||
      authUser?.image ||
      authUser?.avatar ||
      authUser?.profileImage ||
      remoteProfile?.image ||
      remoteProfile?.avatar ||
      remoteProfile?.profileImage ||
      "";
    return { ...base, image: resolvedImg };
  }, [authUser, syncedUser, remoteProfile]);

  const activeProfile = React.useMemo(() => {
    const name = (activeUser?.fullname || activeUser?.name || "").trim();
    const subtext = activeUser?.mobile || activeUser?.email || "";
    const image = resolveImagePath(
      activeUser?.image || activeUser?.avatar || activeUser?.profileImage || "",
    );
    const parts = name ? name.split(/\s+/) : [];
    const initials =
      parts.length > 1
        ? `${parts[0][0]}${parts[1][0]}`.toUpperCase()
        : name.slice(0, 2).toUpperCase();
    return { name, subtext, image, initials };
  }, [activeUser]);

  const showAvatarImg = Boolean(activeProfile.image) && failedSrc !== activeProfile.image;

  const [isDarkMode, setIsDarkMode] = React.useState(
    () => document.body.classList.contains("dark-mode"),
  );
  const [openMenu, setOpenMenu] = React.useState(null);
  const [actionBusyId, setActionBusyId] = React.useState(null);
  const notifTriggerRef = React.useRef(null);

  const { data: notifRes, isUninitialized: isNotifUninitialized, refetch: refetchNotifications } = useGetNotificationsQuery(
    { limit: 5, uid: activeUser?.id || activeUser?._id || "" },
    {
      skip: !hasToken,
      pollingInterval: 5000,
      refetchOnMountOrArgChange: true,
      refetchOnFocus: true,
      refetchOnReconnect: true,
    },
  );
  const [markRead] = useMarkNotificationReadMutation();
  const [clearAllNotifications] = useClearAllNotificationsMutation();
  const [respondNotificationAction] = useRespondNotificationActionMutation();

  React.useEffect(() => {
    if (!hasToken) return undefined;
    let timerId;
    const onMutation = () => {
      clearTimeout(timerId);
      timerId = setTimeout(() => {
        if (!isNotifUninitialized) refetchNotifications();
      }, 250);
    };
    window.addEventListener("api-mutation-completed", onMutation);
    return () => {
      clearTimeout(timerId);
      window.removeEventListener("api-mutation-completed", onMutation);
    };
  }, [hasToken, isNotifUninitialized, refetchNotifications]);

  const notifications = React.useMemo(() => {
    const raw = notifRes?.data !== undefined ? notifRes.data : notifRes;
    const list = Array.isArray(raw?.notifications) ? raw.notifications : [];
    return list.slice(0, 5);
  }, [notifRes]);

  const unreadCount = React.useMemo(() => {
    const raw = notifRes?.data !== undefined ? notifRes.data : notifRes;
    return typeof raw?.unreadCount === "number"
      ? raw.unreadCount
      : notifications.filter((item) => item.unread).length;
  }, [notifRes, notifications]);

  const { pageTitle, pageDescription } = React.useMemo(() => {
    const pages = getSidebarPages(
      activeUser?.role ||
      activeUser?.rolename ||
      activeUser?.roleId?.rolename ||
      activeUser?.roleId?.name ||
      "vendor",
    );
    const matched =
      pages.find((page) => page.path === pathname) ||
      DEFAULT_PAGE.find((page) => page.path === pathname);
    return {
      pageTitle:
        matched?.title ||
        pathname
          .split("/")
          .filter(Boolean)
          .pop()
          ?.replace(/-/g, " ")
          .replace(/\b\w/g, (char) => char.toUpperCase()) ||
        "Dashboard",
      pageDescription: matched?.description || "",
    };
  }, [pathname, activeUser]);

  React.useEffect(() => {
    document.body.classList.toggle("dark-mode", isDarkMode);
  }, [isDarkMode]);

  React.useEffect(() => {
    document.title = pageTitle;
  }, [pageTitle]);

  const closeMenu = React.useCallback(() => setOpenMenu(null), []);
  const toggleMenu = React.useCallback(
    (menu) => {
      setOpenMenu((prev) => {
        const next = prev === menu ? null : menu;
        if (next === "notifications" && hasToken) refetchNotifications();
        return next;
      });
    },
    [hasToken, refetchNotifications],
  );

  const toggleDarkMode = React.useCallback(() => {
    setIsDarkMode((prev) => !prev);
  }, []);

  const clearAll = React.useCallback(async () => {
    if (!notifications.length && !unreadCount) return;
    try {
      await clearAllNotifications().unwrap();
    } catch {
      /* ignore */
    }
  }, [notifications.length, unreadCount, clearAllNotifications]);

  const markNotificationRead = React.useCallback(
    async (item) => {
      if (!item?.unread) return;
      try {
        await markRead(item.id || item._id).unwrap();
      } catch {
        /* ignore */
      }
    },
    [markRead],
  );

  const handleNotificationAction = React.useCallback(
    async (e, item, action) => {
      e.stopPropagation();
      const targetId = item.id || item._id;
      setActionBusyId(targetId);
      try {
        await respondNotificationAction({ id: targetId, action }).unwrap();
        window.dispatchEvent(new CustomEvent("notification-action-completed", { detail: { item, action } }));
        showToast(
          action === "accept" ? `Approved ${item.targetName || item.entityType}` : `Declined ${item.targetName || item.entityType}`,
          action === "accept" ? "success" : "info",
        );
      } catch (err) {
        showToast(err?.data?.message || err?.message || "Failed to update status", "danger");
      } finally {
        setActionBusyId(null);
      }
    },
    [respondNotificationAction],
  );

  const profileMenuItems = React.useMemo(
    () => [
      {
        label: "Profile",
        icon: <Icon name="Users" width="14" height="14" />,
        onClick: () => navigate("/settings/profile"),
      },
      {
        label: "Help",
        icon: <Icon name="Help" width="14" height="14" />,
        onClick: () => showToast({ title: "Help", message: "Dashboard support & shortcuts.", type: "info" }),
      },
      {
        label: isDarkMode ? "Light Mode" : "Dark Mode",
        icon: <Icon name={isDarkMode ? "Sun" : "Moon"} width="14" height="14" />,
        onClick: toggleDarkMode,
      },
      { divider: true },
      {
        label: "Logout",
        icon: <Icon name="Logout" width="14" height="14" />,
        danger: true,
        onClick: async () => {
          await logout();
          showToast({ title: "Signed out", message: "You have been logged out.", type: "info" });
          navigate("/login");
        },
      },
    ],
    [isDarkMode, toggleDarkMode, logout, navigate],
  );

  // Notifications render directly inside <Dropdown /> below without tabs.

  return (
    <Container version='v0' Component='header' className="w-full bg-white sticky top-0 z-888 bordb">
      <div className="flex items-center justify-between px-12 py-8">
        <div className="flex items-center gap-12">
          {pathname !== "/dashboard" ? (
            <Button
              version="icon"
              icon="ChevronLeft"
              onClick={() => navigate(-1)}
              variant="outline"
              bg="primary"
              className='p-10'
            />
          ) : (
            <Button
              version="icon"
              icon="Box"
              bg="primary"
              className='p-10'
            />
          )}
          <div>
            <h2 className="mid-text text-secondary font-500">{pageTitle}</h2>
            {pageDescription && (
              <p className="mini-text text-gray text-muted font-400">{pageDescription}</p>
            )}
          </div>
        </div>

        <div className="flex items-center gap-12">
          <div className="relative">
            <span ref={notifTriggerRef} className="inline-flex relative">
              <Button
                icon="Bell"
                version='icon'
                bg='transparent'
                color='gray'
                border='gray'
                onClick={() => toggleMenu("notifications")}
                aria-label="Notifications"
                className='p-11'
              />
              {unreadCount > 0 && (
                <p
                  className="flex items-center justify-center bg-primary rounded-20 absolute text-white"
                  style={{ top: '-17px', right: '-8px', width: '20px', height: '20px', fontSize: '9px' }}
                >
                  {unreadCount}
                </p>
              )}
            </span>
            <Dropdown
              isOpen={openMenu === "notifications"}
              onClose={closeMenu}
              triggerRef={notifTriggerRef}
              align="right"
              minWidth="360px"
              style={{ maxWidth: "calc(100vw - 24px)", borderRadius: '5px' }}
            >
              <div
                className="flex items-center justify-between p-10 bordb"
              >
                <h5
                  className="mid-text text-dark font-500">Notifications</h5>
                <p
                  onClick={clearAll}
                  style={{
                    color: notifications.length || unreadCount ? "var(--info)" : "var(--gray)",
                    cursor: notifications.length || unreadCount ? "pointer" : "default",
                  }}
                  className="mini-text font-400 capitalize"
                >
                  Clear all
                </p>
              </div>
              <div style={{ maxHeight: "360px", overflowY: "auto" }}>
                {notifications.length === 0 ? (
                  <p className="mini-text text-gray text-center p-20">No notifications yet</p>
                ) : (
                  notifications.map((n, index) => {
                    const nId = n.id || n._id;
                    const [bg, fg] = AVATAR_TONES[index % AVATAR_TONES.length];
                    const avatarSrc = resolveImagePath(n.actorAvatar || "");
                    const isBusy = actionBusyId === nId;
                    const isPendingAction = Boolean(n.requiresAction && n.actionStatus === "pending");

                    return (
                      <div
                        key={nId || index}
                        onClick={() => markNotificationRead(n)}
                        style={{
                          borderBottom: index === notifications.length - 1 ? "none" : "1px solid #f1f5f9",
                          transition: "background-color 0.15s ease",
                        }}
                        className="flex items-start gap-12 cursor-pointer p-10"
                        onMouseEnter={(e) => {
                          e.currentTarget.style.backgroundColor = "#f8fafc";
                        }}
                        onMouseLeave={(e) => {
                          e.currentTarget.style.backgroundColor = "transparent";
                        }}
                      >
                        <div
                          style={{ backgroundColor: bg, color: fg }}
                          className="icon-lg rounded-5 overflow-hidden"
                        >
                          {avatarSrc ? (
                            <Image src={avatarSrc} alt={n.actorName || "User"} className="w-full h-full object-cover" />
                          ) : (
                            getInitials(n.actorName)
                          )}
                        </div>
                        <div className="w-80">
                          <h6 className="headmini-text line-clamp1 text-dark font-500">
                            {n.actorName || "System"} {n.actionText} {n.targetName}
                          </h6>
                          <p className="mini-text text-gray font-400">
                            {formatRelativeTime(n.createdAt)}{n.context ? ` \u2022 ${n.context}` : ""}
                          </p>
                          {isPendingAction && (
                            <div className="flex items-center gap-4 mt-4">
                              <Button
                                text="Accept"
                                version="v0"
                                bg="primary"
                                color="white"
                                disabled={isBusy}
                                onClick={(e) => handleNotificationAction(e, n, "accept")}
                              />
                              <Button
                                text="Decline"
                                version="v0"
                                variant="outline"
                                bg="danger"
                                color="white"
                                disabled={isBusy}
                                onClick={(e) => handleNotificationAction(e, n, "decline")}
                              />
                            </div>
                          )}
                          {!isPendingAction && (n.actionStatus === "accepted" || n.actionStatus === "declined") && (
                            <p className={`mini-text font-600 mt-4 ${n.actionStatus === "accepted" ? "text-success" : "text-danger"}`}>
                              {n.actionStatus === "accepted" ? "Accepted" : "Declined"}
                            </p>
                          )}
                        </div>
                        <span
                          className="dot rounded-full mt-3"
                          style={{ backgroundColor: n.unread ? "#7c3aed" : "transparent" }}
                        />
                      </div>
                    );
                  })
                )}
              </div>
            </Dropdown>
          </div>

          <div className="relative bg-forth p-5 rounded-5">
            <div
              onClick={() => toggleMenu("profile")}
              className="flex items-center gap-10 cursor-pointer"
            >
              <div
                className="icon-lg rounded-5 overflow-hidden"
              >
                {showAvatarImg ? (
                  <Image
                    src={activeProfile.image}
                    alt={activeProfile.name || "User"}
                    className="w-full h-full object-cover"
                    onError={() => setFailedSrc(activeProfile.image)}
                  />
                ) : (
                  activeProfile.initials || <Icon name="Users" width="16" height="16" stroke="#4338ca" />
                )}
              </div>
              {(activeProfile.name || activeProfile.subtext) && (
                <div className="">
                  {activeProfile.name && (
                    <h5 className="headmini-text font-500 text-dark">
                      {activeProfile.name}
                    </h5>
                  )}
                  {activeProfile.subtext && (
                    <p className="mini-text text-gray font-400">
                      {activeProfile.subtext}
                    </p>
                  )}
                </div>
              )}
              <Icon
                name="ChevronDown"
                width="14"
                height="14"
                stroke="var(--dark)"
                style={{
                  transform: openMenu === "profile" ? "rotate(180deg)" : "rotate(0deg)",
                  transition: "transform 0.2s ease",
                }}
              />
            </div>
            <Dropdown
              isOpen={openMenu === "profile"}
              onClose={closeMenu}
              align="right"
              minWidth="200px"
              items={profileMenuItems}
            />
          </div>
        </div>
      </div>
    </Container>
  );
};

export default React.memo(Header);

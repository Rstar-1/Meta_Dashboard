import React from "react";
import { useLocation, useNavigate } from "react-router-dom";

import { DEFAULT_PAGE, getSidebarPages } from "../../utils/apiData";
import { resolveImagePath, setCurrentUser, showToast, useCurrentUser } from "../../utils";
import { useAuth } from "../../feature/authSlice";
import { useGetUserProfileQuery } from "../../feature/userSlice";
import Container from "../common/Container";
import Button from "../common/Button";
import Icon from "../common/Icon";
import Image from "../common/Image";
import Dropdown from "../common/Dropdown";

const INITIAL_NOTIFICATIONS = [
  { id: "n1", title: "New build deployed", time: "2m ago", unread: true },
  { id: "n2", title: "Project files updated", time: "1h ago", unread: true },
];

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
  const [notifications, setNotifications] = React.useState(INITIAL_NOTIFICATIONS);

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

  const unreadCount = React.useMemo(
    () => notifications.filter((item) => item.unread).length,
    [notifications],
  );

  const closeMenu = React.useCallback(() => setOpenMenu(null), []);
  const toggleMenu = React.useCallback(
    (menu) => setOpenMenu((prev) => (prev === menu ? null : menu)),
    [],
  );

  const toggleDarkMode = React.useCallback(() => {
    setIsDarkMode((prev) => !prev);
  }, []);

  const markAllRead = React.useCallback(() => {
    setNotifications((prev) => prev.map((n) => ({ ...n, unread: false })));
  }, []);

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

  const notificationItems = React.useMemo(
    () => [
      ...notifications.map((n) => ({
        label: n.title,
        badge: n.time,
        icon: (
          <span
            className="rounded-full"
            style={{ width: 7, height: 7, display: "inline-block", backgroundColor: n.unread ? "var(--danger, #ef4444)" : "#cbd5e1" }}
          />
        ),
        onClick: () =>
          setNotifications((prev) => prev.map((item) => (item.id === n.id ? { ...item, unread: false } : item))),
      })),
      ...(unreadCount > 0
        ? [
          { divider: true },
          {
            label: "Mark all as read",
            icon: <Icon name="Check" width="14" height="14" />,
            onClick: markAllRead,
          },
        ]
        : []),
    ],
    [notifications, unreadCount, markAllRead],
  );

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
                className="flex items-center justify-center bg-warning rounded-20 mini-text absolute text-white"
                style={{ top: '-8px', right: '-8px', width: '20px', height: '20px' }}
              >
                {unreadCount}
              </p>
            )}
            <Dropdown
              isOpen={openMenu === "notifications"}
              onClose={closeMenu}
              align="right"
              minWidth="240px"
              items={notificationItems}
            />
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

import React from "react";
import { useLocation, useNavigate } from "react-router-dom";

import { DEFAULT_PAGE } from "../../utils/apiData";
import { showToast } from "../../utils";
import Button from "../common/Button";
import Icon from "../common/Icon";
import Dropdown from "../common/Dropdown";

const USER_PROFILE = {
  name: "Be Confidency",
  email: "helloconfidenc@gmail.com",
  initials: "Be",
};

const INITIAL_NOTIFICATIONS = [
  { id: "n1", title: "New build deployed", time: "2m ago", unread: true },
  { id: "n2", title: "Project files updated", time: "1h ago", unread: true },
];

const Header = () => {
  const { pathname } = useLocation();
  const navigate = useNavigate();

  const [isDarkMode, setIsDarkMode] = React.useState(
    () => document.body.classList.contains("dark-mode"),
  );
  const [openMenu, setOpenMenu] = React.useState(null);
  const [notifications, setNotifications] = React.useState(INITIAL_NOTIFICATIONS);

  const pageTitle = React.useMemo(() => {
    const matched = DEFAULT_PAGE.find((page) => page.path === pathname);
    return (
      matched?.title ||
      pathname
        .split("/")
        .filter(Boolean)
        .pop()
        ?.replace(/-/g, " ")
        .replace(/\b\w/g, (char) => char.toUpperCase()) ||
      "Dashboard"
    );
  }, [pathname]);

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
        onClick: () => showToast({ title: "Signed out", message: "You have been logged out.", type: "info" }),
      },
    ],
    [isDarkMode, toggleDarkMode],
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
    <header className="w-full bg-white sticky top-0 z-888 bordb">
      <div className="flex items-center justify-between p-12">
        <div className="flex items-center gap-12">
          {pathname !== "/dashboard" && (
            <Button
              version="icon"
              icon="ChevronLeft"
              onClick={() => navigate(-1)}
              variant="outline"
              bg="primary"
            />
          )}
          <h2 className="mid-text text-secondary font-500">{pageTitle}</h2>
        </div>

        <div className="flex items-center gap-12">
          <div className="relative">
            <button
              type="button"
              onClick={() => toggleMenu("notifications")}
              aria-label="Notifications"
              className="relative flex items-center justify-center bg-white cursor-pointer"
              style={{
                width: "36px",
                height: "36px",
                borderRadius: "8px",
                border: "1px solid #e2e8f0",
              }}
            >
              <Icon name="Bell" width="16" height="16" stroke="var(--dark)" strokeWidth="2" />
              {unreadCount > 0 && (
                <span
                  className="flex items-center justify-center text-white font-600 rounded-full"
                  style={{
                    position: "absolute",
                    top: "4px",
                    right: "4px",
                    minWidth: "15px",
                    height: "15px",
                    padding: "0 3px",
                    fontSize: "10px",
                    lineHeight: 1,
                    backgroundColor: "#ef4444",
                  }}
                >
                  {unreadCount}
                </span>
              )}
            </button>
            <Dropdown
              isOpen={openMenu === "notifications"}
              onClose={closeMenu}
              align="right"
              minWidth="240px"
              items={notificationItems}
            />
          </div>

          <div className="relative">
            <div
              onClick={() => toggleMenu("profile")}
              className="flex items-center gap-10 cursor-pointer"
              style={{ userSelect: "none" }}
            >
              <div
                className="flex items-center justify-center font-600 small-text"
                style={{
                  width: "36px",
                  height: "36px",
                  borderRadius: "8px",
                  backgroundColor: "#eeeeef",
                  color: "#4338ca",
                  flexShrink: 0,
                }}
              >
                {USER_PROFILE.initials}
              </div>
              <div className="flex flex-column text-left">
                <p className="small-text font-600 text-dark" style={{ lineHeight: "1.25" }}>
                  {USER_PROFILE.name}
                </p>
                <p className="mini-text text-gray" style={{ lineHeight: "1.25" }}>
                  {USER_PROFILE.email}
                </p>
              </div>
              <Icon
                name="ChevronDown"
                width="14"
                height="14"
                stroke="var(--dark)"
                style={{
                  marginLeft: "4px",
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
    </header>
  );
};

export default React.memo(Header);

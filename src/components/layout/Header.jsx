import React from "react";
import { useLocation, useNavigate } from "react-router-dom";

import { DEFAULT_PAGE } from "../../utils/apiData";
import Button from "../common/Button";

const Header = () => {
    const { pathname } = useLocation();
    const navigate = useNavigate();

    const [isDarkMode, setIsDarkMode] = React.useState(
        () => document.body.classList.contains("dark-mode")
    );

    const pageTitle = React.useMemo(() => {
        const matched = DEFAULT_PAGE.find((page) => page.path === pathname);
        if (matched?.title) return matched.title;

        return (
            pathname
                .split("/")
                .filter(Boolean)
                .pop()
                ?.replace(/-/g, " ")
                .replace(/\b\w/g, (char) => char.toUpperCase()) || "Dashboard"
        );
    }, [pathname]);

    React.useEffect(() => {
        document.body.classList.toggle("dark-mode", isDarkMode);
    }, [isDarkMode]);

    React.useEffect(() => {
        document.title = pageTitle;
    }, [pageTitle]);

    const toggleDarkMode = React.useCallback(() => {
        setIsDarkMode((prev) => !prev);
    }, []);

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

                <div className="flex items-center gap-6">
                    <Button
                        version="icon"
                        icon="Help"
                        iconWidth="14"
                        iconHeight="14"
                        iconStrokeWidth="2"
                        bg="white"
                        color="gray"
                        border="tertiary"
                        aria-label="Help"
                    />

                    <Button
                        version="icon"
                        icon={isDarkMode ? "Sun" : "Moon"}
                        iconWidth="14"
                        iconHeight="14"
                        iconStrokeWidth="2"
                        bg={isDarkMode ? "dark" : "white"}
                        color={isDarkMode ? "white" : "gray"}
                        border="tertiary"
                        onClick={toggleDarkMode}
                        title={`Switch to ${isDarkMode ? "Light" : "Dark"} Mode`}
                        aria-label="Toggle dark mode"
                    />

                    <Button
                        version="icon"
                        icon='Logout'
                        iconWidth="14"
                        iconHeight="14"
                        iconStrokeWidth="2"
                        bg="white"
                        color="gray"
                        border="tertiary"
                    />
                </div>
            </div>
        </header>
    );
};

export default React.memo(Header);

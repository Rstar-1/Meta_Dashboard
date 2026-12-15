import React from "react";
import { Outlet, useLocation } from "react-router-dom";
import Sidebar from "./Sidebar";
import Header from "./Header";
import { connectRealtimeSocket, disconnectRealtimeSocket } from "../../api/realtimeSocket";

const Layout = () => {
    const [isCollapsed, setIsCollapsed] = React.useState(true);
    const location = useLocation();

    React.useEffect(() => {
        connectRealtimeSocket();
        return () => disconnectRealtimeSocket();
    }, []);

    return (
        <div className="w-full flex overflow-hidden" style={{ height: "100vh" }}>
            {/* Smooth Collapsible Sidebar Container */}
            <aside
                className="bordr bg-white h-100 overflow-hidden relative"
                style={{
                    width: isCollapsed ? "72px" : "270px",
                    minWidth: isCollapsed ? "72px" : "270px",
                    maxWidth: isCollapsed ? "72px" : "270px",
                    height: "100vh",
                    transition: "width 0.3s cubic-bezier(0.4, 0, 0.2, 1), min-width 0.3s cubic-bezier(0.4, 0, 0.2, 1), max-width 0.3s cubic-bezier(0.4, 0, 0.2, 1)",
                    willChange: "width",
                    zIndex: 20,
                }}
            >
                <Sidebar isCollapsed={isCollapsed} setIsCollapsed={setIsCollapsed} />
            </aside>

            {/* Main Page Area */}
            <div
                className="w-full h-100 flex flex-column overflow-hidden"
                style={{
                    minWidth: 0,
                    transition: "all 0.3s cubic-bezier(0.4, 0, 0.2, 1)",
                }}
            >
                <Header />
                <main key={location.key} className="overflow-auto bg-forth" style={{ flex: 1, minHeight: 0 }}>
                    <React.Suspense fallback={null}>
                        <Outlet />
                    </React.Suspense>
                </main>
            </div>
        </div>
    );
};

export default Layout;

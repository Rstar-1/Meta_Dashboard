import React from "react";
import { Routes, Route, Navigate } from "react-router-dom";
import Layout from "../components/layout/Layout";
import Loader from "../components/common/generic/Loader";

const Dashboard = React.lazy(() => import("../pages/dashboard/Dashboard"));
const Components = React.lazy(() => import("../pages/management/Components"));
const Architecture = React.lazy(() => import("../pages/architecture/Architecture"));

const AppRoutes = () => {
  const [loaderDone, setLoaderDone] = React.useState(false);

  const handleLoaderComplete = React.useCallback(() => {
    setLoaderDone(true);
  }, []);

  return (
    <>
      <React.Suspense fallback={null}>
        <Routes>
          <Route path="/" element={<Layout />}>
            <Route index element={<Navigate to="/dashboard" replace />} />
            <Route path="dashboard" element={<Dashboard />} />
            <Route path="components" element={<Components />} />
            <Route path="arc" element={<Architecture />} />
          </Route>
          <Route path="*" element={<Navigate to="/dashboard" replace />} />
        </Routes>
      </React.Suspense>
      {!loaderDone && <Loader onComplete={handleLoaderComplete} />}
    </>
  );
};

export default React.memo(AppRoutes);

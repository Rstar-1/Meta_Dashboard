import { Suspense, lazy, useCallback, useEffect, useState } from "react";
import { Routes, Route, Navigate } from "react-router-dom";
import Loader from "../components/common/generic/Loader";

const loadDashboard = () => import("../pages/dashboard/Dashboard");
const Dashboard = lazy(loadDashboard);

function AppRoutes() {
  const [loaderDone, setLoaderDone] = useState(false);

  useEffect(() => {
    loadDashboard();
  }, []);

  const handleLoaderComplete = useCallback(() => {
    setLoaderDone(true);
  }, []);

  if (!loaderDone) {
    return <Loader onComplete={handleLoaderComplete} />;
  }

  return (
    <Suspense fallback={null}>
      <Routes>
        <Route path="/" element={<Navigate to="/dashboard" replace />} />
        <Route path="/dashboard" element={<Dashboard />} />
        <Route path="*" element={<Navigate to="/dashboard" replace />} />
      </Routes>
    </Suspense>
  );
}

export default AppRoutes;

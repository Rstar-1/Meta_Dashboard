import React from "react";
import { Routes, Route, Navigate } from "react-router-dom";
import Layout from "../components/layout/Layout";
import Loader from "../components/common/generic/Loader";

const Dashboard = React.lazy(() => import("../pages/dashboard/Dashboard"));
const Components = React.lazy(() => import("../pages/components/Components"));
const Location = React.lazy(() => import("../pages/generic/Location"));
const Scheduler = React.lazy(() => import("../pages/generic/Scheduler"));
const Vendor = React.lazy(() => import("../pages/vendor/Vendor"));
const Manager = React.lazy(() => import("../pages/manager/Manager"));
const HR = React.lazy(() => import("../pages/hr/HR"));
const Accountant = React.lazy(() => import("../pages/accountant/Accountant"));
const Builder = React.lazy(() => import("../pages/builder/Builder"));
const Project = React.lazy(() => import("../pages/project/Project"));
const Roles = React.lazy(() => import("../pages/settings/Roles"));
const Users = React.lazy(() => import("../pages/settings/Users"));
const Login = React.lazy(() => import("../pages/auth/Login"));
const Register = React.lazy(() => import("../pages/auth/Register"));
const ForgotPassword = React.lazy(() => import("../pages/auth/ForgotPassword"));
const Profile = React.lazy(() => import("../pages/auth/Profile"));

const AppRoutes = () => {
  const [loaderDone, setLoaderDone] = React.useState(false);

  const handleLoaderComplete = React.useCallback(() => {
    setLoaderDone(true);
  }, []);

  return (
    <>
      <React.Suspense fallback={null}>
        <Routes>
          <Route path="/login" element={<Login />} />
          <Route path="/register" element={<Register />} />
          <Route path="/forgot-password" element={<ForgotPassword />} />

          <Route path="/" element={<Layout />}>
            <Route index element={<Navigate to="/dashboard" replace />} />
            <Route path="dashboard" element={<Dashboard />} />
            <Route path="components" element={<Components />} />
            <Route path="location" element={<Location />} />
            <Route path="scheduler" element={<Scheduler />} />
            <Route path="management/vendor" element={<Vendor />} />
            <Route path="overview/vendor" element={<Vendor />} />
            <Route path="overview/product" element={<Vendor />} />
            <Route path="overview/blog" element={<Vendor />} />
            <Route path="overview/product-category" element={<Vendor />} />
            <Route path="overview/blog-category" element={<Vendor />} />
            <Route path="overview/seo" element={<Vendor />} />
            <Route path="overview/leads" element={<Vendor />} />
            <Route path="overview/cms" element={<Vendor />} />
            <Route path="management/manager" element={<Manager />} />
            <Route path="overview/manager" element={<Manager />} />
            <Route path="management/hr" element={<HR />} />
            <Route path="overview/hr" element={<HR />} />
            <Route path="management/accountant" element={<Accountant />} />
            <Route path="overview/accountant" element={<Accountant />} />
            <Route path="management/builder" element={<Builder />} />
            <Route path="management/projects" element={<Project />} />
            <Route path="profile" element={<Navigate to="/settings/profile" replace />} />
            <Route path="settings/profile" element={<Profile />} />
            <Route path="settings/roles" element={<Roles />} />
            <Route path="settings/users" element={<Users />} />
          </Route>

          <Route path="*" element={<Navigate to="/dashboard" replace />} />
        </Routes>
      </React.Suspense>
      {!loaderDone && <Loader onComplete={handleLoaderComplete} />}
    </>
  );
};

export default React.memo(AppRoutes);

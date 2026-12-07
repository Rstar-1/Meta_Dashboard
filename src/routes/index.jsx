import React from "react";
import { Routes, Route, Navigate } from "react-router-dom";
import Layout from "../components/layout/Layout";
import Loader from "../components/common/generic/Loader";

const Dashboard = React.lazy(() => import("../pages/dashboard/Dashboard"));
const Components = React.lazy(() => import("../pages/management/Components"));
const Architecture = React.lazy(() => import("../pages/architecture/Architecture"));
const Projects = React.lazy(() => import("../pages/overview/projects/Projects"));
const Login = React.lazy(() => import("../pages/auth/Login"));
const Register = React.lazy(() => import("../pages/auth/Register"));
const ForgotPassword = React.lazy(() => import("../pages/auth/ForgotPassword"));
const Profile = React.lazy(() => import("../pages/auth/Profile"));
const Role = React.lazy(() => import("../pages/settings/Role"));
const User = React.lazy(() => import("../pages/settings/User"));
const Hostinger = React.lazy(() => import("../pages/builder/hostinger/Hostinger"));
const Github = React.lazy(() => import("../pages/builder/github/Github"));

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
            <Route path="arc" element={<Architecture />} />
            <Route path="projects" element={<Projects />} />
            <Route path="hostinger" element={<Hostinger />} />
            <Route path="github" element={<Github />} />
            <Route path="profile" element={<Profile />} />
            <Route path="settings/profile" element={<Profile />} />
            <Route path="users" element={<User />} />
            <Route path="settings/users" element={<User />} />
            <Route path="roles" element={<Role />} />
            <Route path="settings/roles" element={<Role />} />
          </Route>

          <Route path="*" element={<Navigate to="/dashboard" replace />} />
        </Routes>
      </React.Suspense>
      {!loaderDone && <Loader onComplete={handleLoaderComplete} />}
    </>
  );
};

export default React.memo(AppRoutes);

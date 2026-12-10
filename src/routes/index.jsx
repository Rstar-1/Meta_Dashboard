import React from "react";
import { Routes, Route, Navigate } from "react-router-dom";
import Layout from "../components/layout/Layout";
import Loader from "../components/common/generic/Loader";

const Dashboard = React.lazy(() => import("../pages/dashboard/Dashboard"));
const Scheduler = React.lazy(() => import("../pages/scheduler/Scheduler"));
const Components = React.lazy(() => import("../pages/management/Components"));
const Projects = React.lazy(() => import("../pages/overview/projects/Projects"));
const Management = React.lazy(() => import("../pages/overview/management/Management"));
const Location = React.lazy(() => import("../pages/overview/location/Location"));
const Login = React.lazy(() => import("../pages/auth/Login"));
const Register = React.lazy(() => import("../pages/auth/Register"));
const ForgotPassword = React.lazy(() => import("../pages/auth/ForgotPassword"));
const Profile = React.lazy(() => import("../pages/auth/Profile"));
const Role = React.lazy(() => import("../pages/settings/Role"));
const User = React.lazy(() => import("../pages/settings/User"));
const Hostinger = React.lazy(() => import("../pages/builder/hostinger/Hostinger"));
const Github = React.lazy(() => import("../pages/builder/github/Github"));
const Social = React.lazy(() => import("../pages/builder/social/Social"));
const Vendor = React.lazy(() => import("../pages/vendor/Vendor"));
const Manager = React.lazy(() => import("../pages/manager/Manager"));
const Hr = React.lazy(() => import("../pages/hr/Hr"));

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
            <Route path="scheduler" element={<Scheduler />} />
            <Route path="components" element={<Components />} />
            <Route path="projects" element={<Projects />} />
            <Route path="management" element={<Management />} />
            <Route path="leads" element={<Vendor section="Leads" />} />
            <Route path="product-category" element={<Vendor section="Product Category" />} />
            <Route path="blog-category" element={<Vendor section="Blog Category" />} />
            <Route path="products" element={<Vendor section="Products" />} />
            <Route path="blogs" element={<Vendor section="Blogs" />} />
            <Route path="seo" element={<Vendor section="Seo" />} />
            <Route path="location" element={<Location />} />
            <Route path="hr-management" element={<Hr />} />
            <Route path="company" element={<Hr section="Company" />} />
            <Route path="employes" element={<Hr section="Employees" />} />
            <Route path="hostinger" element={<Hostinger />} />
            <Route path="github" element={<Github />} />
            <Route path="social" element={<Social />} />
            <Route path="facebook" element={<Manager platform="facebook" />} />
            <Route path="instagram" element={<Manager platform="instagram" />} />
            <Route path="youtube" element={<Manager platform="youtube" />} />
            <Route path="profile" element={<Navigate to="/settings/profile" replace />} />
            <Route path="settings/profile" element={<Profile />} />
            <Route path="settings/users" element={<User />} />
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

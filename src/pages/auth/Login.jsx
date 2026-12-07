import React, { useCallback, useMemo } from "react";
import { Link, useNavigate } from "react-router-dom";

import AuthLayout from "../../components/layout/sections/AuthLayout";
import FormBuilder from "../../components/forms/FormBuilder";
import { useAuth } from "../../feature/authSlice";
import { showToast } from "../../utils";

const LOGIN_FIELDS = [
  {
    name: "mobile",
    label: "Mobile Number",
    type: "tel",
    icon: "Phone",
    iconPosition: "left",
    placeholder: "Enter 10-digit mobile number",
    validation: { required: true, mobile: true },
  },
  {
    name: "password",
    label: "Password",
    type: "password",
    icon: "Lock",
    iconPosition: "left",
    placeholder: "Password",
    validation: { required: true, minLength: 6 },
  },
];

const Login = () => {
  const navigate = useNavigate();
  const { login, loading } = useAuth();

  const handleSubmit = useCallback(
    async (data) => {
      try {
        await login({
          mobile: (data.mobile || "").trim(),
          password: data.password || "",
        }).unwrap();
        showToast("Logged in successfully!", "success");
        navigate("/dashboard");
      } catch (err) {
        showToast(typeof err === "string" ? err : err?.message || "Invalid credentials", "danger");
      }
    },
    [login, navigate],
  );

  const subtitle = useMemo(
    () => (
      <>
        Don&apos;t have an account?{" "}
        <Link to="/register" className="text-dark font-600" style={{ textDecoration: "underline" }}>
          Create a new account now.
        </Link>
        <br />
        It&apos;s FREE! Takes less than a minute.
      </>
    ),
    [],
  );

  const footer = useMemo(
    () => (
      <p className="text-center font-400 small-text text-gray capitalize">
        Forget password{" "}
        <Link to="/forgot-password" className="text-dark">
          Click here
        </Link>
      </p>
    ),
    [],
  );

  return (
    <AuthLayout
      title="Welcome Back!"
      subtitle={subtitle}
      footer={footer}
    >
      <FormBuilder
        fields={LOGIN_FIELDS}
        version="v1"
        submitType="json"
        submitText={loading ? "Signing in..." : "Login Now"}
        buttonVersion="v3"
        buttonBg="#11181b"
        isSubmitting={loading}
        onSubmit={handleSubmit}
      />
    </AuthLayout>
  );
};

export default React.memo(Login);

import React, { useCallback, useMemo } from "react";
import { Link, useNavigate } from "react-router-dom";

import AuthLayout from "../../components/layout/sections/AuthLayout";
import FormBuilder from "../../components/forms/FormBuilder";
import Button from "../../components/common/Button";
import { useAuth } from "../../feature/authSlice";
import { showToast } from "../../utils";

const LOGIN_FIELDS = [
  {
    name: "mobile",
    label: "Mobile number",
    type: "tel",
    validation: { required: true, mobile: true },
  },
  {
    name: "password",
    label: "Password",
    type: "password",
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

        It&apos;s FREE! Takes less than a minute.
      </>
    ),
    [],
  );

  const footer = useMemo(
    () => (
      <div className="mt-15">
        <div className="flex items-center gap-5">
          <div className="w-full bg-tertiary" style={{ height: 1 }} />
          <p className="mini-text text-gray font-400 w-full text-center">Register Now</p>
          <div className="w-full bg-tertiary" style={{ height: 1 }} />
        </div>
        <Button
          text="Create new account"
          version="v3"
          variant="outline"
          border="dark"
          color="dark"
          className='capitalize mt-20'
          onClick={() => navigate("/register")}
        />
      </div>
    ),
    [navigate],
  );

  return (
    <AuthLayout
      brandName="BARASINGHA"
      title="Welcome Back!"
      subtitle={subtitle}
      centered
      footer={footer}
    >
      <FormBuilder
        fields={LOGIN_FIELDS}
        version="v5"
        submitType="json"
        submitText={loading ? "Logging in..." : "Log in"}
        buttonVersion="v3"
        buttonBg="primary"
        buttonStyle={{ borderRadius: "8px", fontWeight: 600 }}
        buttonClassName="flex justify-center mt-14 capitalize"
        isSubmitting={loading}
        onSubmit={handleSubmit}
      >
        <div className="flex justify-end mt-4">
          <Link to="/forgot-password" className="text-primary font-500 small-text" style={{ textDecoration: "none" }}>
            Forgot password?
          </Link>
        </div>
      </FormBuilder>
    </AuthLayout>
  );
};

export default React.memo(Login);

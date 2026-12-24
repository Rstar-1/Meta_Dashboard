import React, { useState, useEffect, useCallback, useMemo } from "react";
import { Link, useNavigate } from "react-router-dom";

import AuthLayout from "../../components/layout/sections/AuthLayout";
import FormBuilder from "../../components/forms/FormBuilder";
import Steps from "../../components/common/Steps";
import OtpStep from "./OtpStep";
import { useAuth } from "../../feature/authSlice";
import { useRoles } from "../../feature/roleSlice";
import { getCachedRoles, maskContact, showToast } from "../../utils";

const STEPS = ["Account Details", "Security", "Verify OTP"];

const STEP_FIELDS = {
  1: [
    { name: "fullname", label: "Full Name", type: "text", validation: { required: true } },
    { name: "email", label: "Email Address", type: "email", validation: { required: true, email: true } },
    { name: "mobile", label: "Mobile Number", type: "tel", validation: { required: true, mobile: true } },
  ],
  2: [
    { name: "password", label: "Password", type: "password", validation: { required: true, minLength: 6 } },
    { name: "confirmPassword", label: "Confirm Password", type: "password", validation: { required: true, minLength: 6 } },
  ],
};

const INITIAL_FORM = { fullname: "", email: "", mobile: "", password: "", confirmPassword: "" };
const getErr = (err, fallback) => (typeof err === "string" ? err : err?.message || fallback);

const Register = () => {
  const navigate = useNavigate();
  const { register, verifyOtp, loading } = useAuth();
  const { roles, getRoles } = useRoles();

  const [step, setStep] = useState(1);
  const [otp, setOtp] = useState("");
  const [formData, setFormData] = useState(INITIAL_FORM);

  useEffect(() => {
    getRoles?.({ isDeleted: false, limit: 100 }).catch(() => { });
  }, [getRoles]);

  const vendorRoleId = useMemo(() => {
    const source = roles?.length ? roles : getCachedRoles();
    const vendorRole = (source || []).find((r) => {
      if (!r || r.isDeleted) return false;
      const roleName = String(r.rolename || r.name || r.role || "").trim().toLowerCase();
      return roleName === "vendor";
    });
    if (!vendorRole) return "";
    return (typeof vendorRole._id === "string" ? vendorRole._id : vendorRole._id?.$oid) || vendorRole.id || "";
  }, [roles]);

  const handleFieldChange = useCallback((name, val) => {
    setFormData((prev) => ({ ...prev, [name]: val }));
  }, []);

  const submitRegistration = useCallback(
    async (data) => {
      const email = (data.email || "").trim().toLowerCase();
      await register({
        fullname: (data.fullname || "").trim(),
        email,
        mobile: (data.mobile || "").trim(),
        password: data.password || "",
        role: "vendor",
        ...(vendorRoleId ? { roleId: vendorRoleId } : {}),
      }).unwrap();
      setFormData((prev) => ({ ...prev, email }));
      setStep(3);
      showToast("OTP sent to your registered mobile/email.", "success");
    },
    [register, vendorRoleId],
  );

  const handleStepSubmit = useCallback(
    async (stepValues) => {
      const nextValues = { ...formData, ...(stepValues || {}) };
      setFormData(nextValues);
      if (step < 2) return setStep((prev) => prev + 1);
      if (nextValues.password !== nextValues.confirmPassword) {
        return showToast("Passwords do not match", "danger");
      }
      try {
        await submitRegistration(nextValues);
      } catch (err) {
        showToast(getErr(err, "Registration failed"), "danger");
      }
    },
    [formData, step, submitRegistration],
  );

  const handleVerifyOtp = useCallback(
    async (e) => {
      e?.preventDefault?.();
      if (otp.trim().length < 4) return showToast("Please enter the 4-digit OTP", "warning");
      try {
        await verifyOtp({ email: formData.email, mobile: formData.mobile, otp: otp.trim() }).unwrap();
        showToast("Account verified successfully! Please sign in.", "success");
        navigate("/login");
      } catch (err) {
        showToast(getErr(err, "OTP verification failed"), "danger");
      }
    },
    [verifyOtp, formData.email, formData.mobile, otp, navigate],
  );

  const subtitle = useMemo(
    () =>
      step === 3 ? (
        <>
          Enter the 4-digit code sent to{" "}
          <span className="text-dark font-600">{maskContact(formData.mobile || formData.email)}</span>
        </>
      ) : (
        <>
          Already have an account?{" "}
          <Link to="/login" className="text-dark font-600 underline">
            Sign in now.
          </Link>
        </>
      ),
    [step, formData.mobile, formData.email],
  );

  const footer = useMemo(
    () =>
      step === 3 ? (
        <Link to="/login" className="text-primary font-500 underline small-text">
          Back to sign in
        </Link>
      ) : null,
    [step],
  );

  return (
    <AuthLayout
      title={step === 3 ? "Verify OTP" : "Create Account"}
      subtitle={subtitle}
      footer={footer}
    >
      <Steps version="v3" steps={STEPS} currentStep={step} className="mb-20" />

      {step === 3 ? (
        <OtpStep
          otp={otp}
          onChange={setOtp}
          onSubmit={handleVerifyOtp}
          onBack={() => setStep(2)}
          onResend={() =>
            submitRegistration(formData).catch((err) => showToast(getErr(err, "Failed to resend OTP"), "danger"))
          }
          loading={loading}
        />
      ) : (
        <FormBuilder
          key={`register-step-${step}`}
          fields={STEP_FIELDS[step] || []}
          values={formData}
          onChange={handleFieldChange}
          version="v5"
          submitType="json"
          submitText={step === 2 ? (loading ? "Creating Account..." : "Register Now") : "Continue"}
          onBack={step > 1 ? () => setStep((prev) => prev - 1) : undefined}
          backText="Back"
          buttonVersion="v3"
          buttonBg="primary"
          isSubmitting={loading}
          onSubmit={handleStepSubmit}
        />
      )}
    </AuthLayout>
  );
};

export default React.memo(Register);

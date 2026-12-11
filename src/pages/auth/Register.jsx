import React, { useState, useEffect, useCallback, useMemo } from "react";
import { Link, useNavigate } from "react-router-dom";

import AuthLayout from "../../components/layout/sections/AuthLayout";
import FormBuilder from "../../components/forms/FormBuilder";
import Steps from "../../components/common/Steps";
import OtpStep from "./OtpStep";
import { useAuth } from "../../feature/authSlice";
import { useRoles } from "../../feature/roleSlice";
import { getCachedRoles, maskContact, showToast } from "../../utils";

const STEPS = ["Role & Name", "Contact", "Security", "Verify OTP"];

const FALLBACK_ROLES = [
  { label: "User", value: "user" },
  { label: "Admin", value: "admin" },
];

const STATIC_FIELDS = {
  2: [
    { name: "email", label: "Email Address", type: "email", icon: "Mail", iconPosition: "left", placeholder: "you@example.com", validation: { required: true, email: true } },
    { name: "mobile", label: "Mobile Number", type: "tel", icon: "Phone", iconPosition: "left", placeholder: "Enter 10-digit mobile number", validation: { required: true, mobile: true } },
  ],
  3: [
    { name: "password", label: "Password", type: "password", icon: "Lock", iconPosition: "left", placeholder: "Minimum 6 characters", validation: { required: true, minLength: 6 } },
    { name: "confirmPassword", label: "Confirm Password", type: "password", icon: "Lock", iconPosition: "left", placeholder: "Confirm password", validation: { required: true, minLength: 6 } },
  ],
};

const INITIAL_FORM = { roleId: "", fullname: "", email: "", mobile: "", password: "", confirmPassword: "" };
const getErr = (err, fallback) => (typeof err === "string" ? err : err?.message || fallback);

const Register = () => {
  const navigate = useNavigate();
  const { register, verifyOtp, loading } = useAuth();
  const { roles, getRoles } = useRoles();

  const [step, setStep] = useState(1);
  const [otp, setOtp] = useState("");
  const [formData, setFormData] = useState(INITIAL_FORM);

  useEffect(() => {
    getRoles?.({ isDeleted: false, limit: 100 }).catch(() => {});
  }, [getRoles]);

  const roleOptions = useMemo(() => {
    const source = roles?.length ? roles : getCachedRoles();
    const mapped = (source || [])
      .filter((r) => r && !r.isDeleted)
      .map((r) => {
        const oid = typeof r._id === "string" ? r._id : r._id?.$oid;
        return {
          label: r.rolename || r.name || r.role,
          value: oid || r.id || r.rolename || r.name,
        };
      })
      .filter((o) => o.label && o.value);
    return mapped.length ? mapped : FALLBACK_ROLES;
  }, [roles]);

  const stepFields = useMemo(
    () =>
      step === 1
        ? [
            { name: "roleId", label: "Role", type: "select", options: roleOptions, validation: { required: true } },
            { name: "fullname", label: "Full Name", type: "text", icon: "Users", iconPosition: "left", placeholder: "Enter your full name", validation: { required: true } },
          ]
        : STATIC_FIELDS[step] || [],
    [step, roleOptions],
  );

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
        ...(data.roleId ? { roleId: data.roleId } : {}),
      }).unwrap();
      setFormData((prev) => ({ ...prev, email }));
      setStep(4);
      showToast("OTP sent to your registered mobile/email.", "success");
    },
    [register],
  );

  const handleStepSubmit = useCallback(
    async (stepValues) => {
      const nextValues = { ...formData, ...(stepValues || {}) };
      setFormData(nextValues);
      if (step < 3) return setStep((prev) => prev + 1);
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
      step === 4 ? (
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
      step === 4 ? (
        <Link to="/login" className="text-primary font-500 underline small-text">
          Back to sign in
        </Link>
      ) : null,
    [step],
  );

  return (
    <AuthLayout
      heroTitle="Join Meta!"
      title={step === 4 ? "Verify OTP" : "Create Account"}
      subtitle={subtitle}
      footer={footer}
    >
      <Steps version="v3" steps={STEPS} currentStep={step} className="mb-20" />

      {step === 4 ? (
        <OtpStep
          otp={otp}
          onChange={setOtp}
          onSubmit={handleVerifyOtp}
          onBack={() => setStep(3)}
          onResend={() =>
            submitRegistration(formData).catch((err) => showToast(getErr(err, "Failed to resend OTP"), "danger"))
          }
          loading={loading}
        />
      ) : (
        <FormBuilder
          key={`register-step-${step}`}
          fields={stepFields}
          values={formData}
          onChange={handleFieldChange}
          version="v1"
          submitType="json"
          submitText={step === 3 ? (loading ? "Creating Account..." : "Register Now") : "Continue"}
          onBack={step > 1 ? () => setStep((prev) => prev - 1) : undefined}
          backText="Back"
          buttonVersion="v3"
          buttonBg="#11181b"
          isSubmitting={loading}
          onSubmit={handleStepSubmit}
        />
      )}
    </AuthLayout>
  );
};

export default React.memo(Register);

import React, { useState, useCallback, useMemo } from "react";
import { Link, useNavigate } from "react-router-dom";

import AuthLayout from "../../components/layout/sections/AuthLayout";
import FormBuilder from "../../components/forms/FormBuilder";
import Steps from "../../components/common/Steps";
import OtpStep from "./OtpStep";
import { maskContact, showToast } from "../../utils";

const STEPS = ["Role & Name", "Contact", "Security", "Verify OTP"];

const ROLE_OPTIONS = [
  { label: "User", value: "user" },
  { label: "Admin", value: "admin" },
];

const STATIC_FIELDS = {
  1: [
    { name: "roleId", label: "Role", type: "select", options: ROLE_OPTIONS, validation: { required: true } },
    { name: "fullname", label: "Full Name", type: "text", icon: "Users", iconPosition: "left", placeholder: "Enter your full name", validation: { required: true } },
  ],
  2: [
    { name: "email", label: "Email Address", type: "email", icon: "Mail", iconPosition: "left", placeholder: "you@example.com", validation: { required: true, email: true } },
    { name: "mobile", label: "Mobile Number", type: "tel", icon: "Phone", iconPosition: "left", placeholder: "Enter 10-digit mobile number", validation: { required: true, mobile: true } },
  ],
  3: [
    { name: "password", label: "Password", type: "password", icon: "Lock", iconPosition: "left", placeholder: "Minimum 6 characters", validation: { required: true, minLength: 6 } },
    { name: "confirmPassword", label: "Confirm Password", type: "password", icon: "Lock", iconPosition: "left", placeholder: "Confirm password", validation: { required: true, minLength: 6 } },
  ],
};

const INITIAL_FORM = { roleId: "user", fullname: "", email: "", mobile: "", password: "", confirmPassword: "" };

const Register = () => {
  const navigate = useNavigate();
  const [step, setStep] = useState(1);
  const [otp, setOtp] = useState("");
  const [formData, setFormData] = useState(INITIAL_FORM);

  const handleFieldChange = useCallback((name, val) => {
    setFormData((prev) => ({ ...prev, [name]: val }));
  }, []);

  const handleStepSubmit = useCallback(
    (stepValues) => {
      const nextValues = { ...formData, ...(stepValues || {}) };
      setFormData(nextValues);
      if (step < 3) return setStep((prev) => prev + 1);
      if (nextValues.password !== nextValues.confirmPassword) {
        return showToast("Passwords do not match", "danger");
      }
      setStep(4);
      showToast("OTP sent to your registered mobile/email.", "success");
    },
    [formData, step],
  );

  const handleVerifyOtp = useCallback(
    (e) => {
      e?.preventDefault?.();
      if (otp.trim().length < 4) return showToast("Please enter the 4-digit OTP", "warning");
      showToast("Account verified successfully! Please sign in.", "success");
      navigate("/login");
    },
    [otp, navigate],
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
          onResend={() => showToast("OTP resent!", "info")}
        />
      ) : (
        <FormBuilder
          key={`register-step-${step}`}
          fields={STATIC_FIELDS[step] || []}
          values={formData}
          onChange={handleFieldChange}
          version="v1"
          submitType="json"
          submitText={step === 3 ? "Register Now" : "Continue"}
          onBack={step > 1 ? () => setStep((prev) => prev - 1) : undefined}
          backText="Back"
          buttonVersion="v3"
          buttonBg="#11181b"
          onSubmit={handleStepSubmit}
        />
      )}
    </AuthLayout>
  );
};

export default React.memo(Register);

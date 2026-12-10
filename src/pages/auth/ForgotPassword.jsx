import React, { useState, useCallback, useMemo } from "react";
import { Link, useNavigate } from "react-router-dom";

import AuthLayout from "../../components/layout/sections/AuthLayout";
import FormBuilder from "../../components/forms/FormBuilder";
import Steps from "../../components/common/Steps";
import OtpStep from "./OtpStep";
import { maskContact, showToast } from "../../utils";

const STEPS = ["Mobile", "Verify OTP", "New Password"];

const STEP_FIELDS = {
  1: [
    {
      name: "mobile",
      label: "Registered Mobile Number",
      type: "tel",
      icon: "Phone",
      iconPosition: "left",
      placeholder: "Enter 10-digit mobile number",
      validation: { required: true, mobile: true },
    },
  ],
  3: [
    {
      name: "newPassword",
      label: "New Password",
      type: "password",
      icon: "Lock",
      iconPosition: "left",
      placeholder: "Minimum 6 characters",
      validation: { required: true, minLength: 6 },
    },
    {
      name: "confirmPassword",
      label: "Confirm Password",
      type: "password",
      icon: "Lock",
      iconPosition: "left",
      placeholder: "Re-enter new password",
      validation: { required: true, minLength: 6 },
    },
  ],
};

const ForgotPassword = () => {
  const navigate = useNavigate();
  const [step, setStep] = useState(1);
  const [mobile, setMobile] = useState("");
  const [otp, setOtp] = useState("");

  const sendOtp = useCallback((target = mobile) => {
    setMobile((target || "").trim());
    setStep(2);
    showToast("Verification OTP sent to your mobile number.", "success");
  }, [mobile]);

  const handleVerifyOtp = useCallback(
    (e) => {
      e?.preventDefault?.();
      if (otp.trim().length < 4) return showToast("Please enter the 4-digit OTP", "warning");
      setStep(3);
      showToast("OTP verified. Set your new password.", "success");
    },
    [otp],
  );

  const handleResetPassword = useCallback(
    (data) => {
      if (data.newPassword !== data.confirmPassword) {
        return showToast("Passwords do not match", "danger");
      }
      showToast("Password reset successfully! Please log in.", "success");
      navigate("/login");
    },
    [navigate],
  );

  const subtitle = useMemo(() => {
    if (step === 1) return "Enter your registered mobile number to receive a 4-digit OTP.";
    if (step === 2) {
      return (
        <>
          Enter the 4-digit code sent to{" "}
          <span className="text-dark font-600">{maskContact(mobile)}</span>
        </>
      );
    }
    return "Choose a strong new password.";
  }, [step, mobile]);

  const footer = useMemo(
    () => (
      <Link to="/login" className="text-primary font-500 underline small-text">
        Back to sign in
      </Link>
    ),
    [],
  );

  return (
    <AuthLayout
      heroTitle="Reset Access!"
      title={step === 1 ? "Forgot Password?" : step === 2 ? "Verify OTP" : "Reset Password"}
      subtitle={subtitle}
      footer={footer}
    >
      <Steps version="v3" steps={STEPS} currentStep={step} className="mb-20" />

      {step === 2 ? (
        <OtpStep
          otp={otp}
          onChange={setOtp}
          onSubmit={handleVerifyOtp}
          onBack={() => setStep(1)}
          onResend={() => sendOtp(mobile)}
        />
      ) : (
        <FormBuilder
          key={`forgot-step-${step}`}
          fields={STEP_FIELDS[step]}
          version="v1"
          submitType="json"
          submitText={step === 1 ? "Send OTP" : "Reset Password"}
          buttonVersion="v3"
          buttonBg="#11181b"
          onSubmit={step === 1 ? (d) => sendOtp(d.mobile) : handleResetPassword}
        />
      )}
    </AuthLayout>
  );
};

export default React.memo(ForgotPassword);

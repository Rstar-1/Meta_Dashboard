import React, { useState, useCallback, useMemo } from "react";
import { Link, useNavigate } from "react-router-dom";

import AuthLayout from "../../components/layout/sections/AuthLayout";
import FormBuilder from "../../components/forms/FormBuilder";
import Steps from "../../components/common/Steps";
import OtpStep from "./OtpStep";
import { useAuth } from "../../feature/authSlice";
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

const getErr = (err, fallback) => (typeof err === "string" ? err : err?.message || fallback);

const ForgotPassword = () => {
  const navigate = useNavigate();
  const { forgotPassword, verifyForgotOtp, resetPassword } = useAuth();

  const [step, setStep] = useState(1);
  const [mobile, setMobile] = useState("");
  const [otp, setOtp] = useState("");
  const [submitting, setSubmitting] = useState(false);

  const sendOtp = useCallback(
    async (target = mobile) => {
      const cleanMobile = (target || "").trim();
      setSubmitting(true);
      try {
        await forgotPassword({ mobile: cleanMobile }).unwrap();
        setMobile(cleanMobile);
        setStep(2);
        showToast("Verification OTP sent to your mobile number.", "success");
      } catch (err) {
        showToast(getErr(err, "Failed to send OTP"), "danger");
      } finally {
        setSubmitting(false);
      }
    },
    [forgotPassword, mobile],
  );

  const handleVerifyOtp = useCallback(
    async (e) => {
      e?.preventDefault?.();
      if (otp.trim().length < 4) return showToast("Please enter the 4-digit OTP", "warning");
      setSubmitting(true);
      try {
        await verifyForgotOtp({ mobile, otp: otp.trim() }).unwrap();
        setStep(3);
        showToast("OTP verified. Set your new password.", "success");
      } catch (err) {
        showToast(getErr(err, "Invalid OTP code"), "danger");
      } finally {
        setSubmitting(false);
      }
    },
    [verifyForgotOtp, mobile, otp],
  );

  const handleResetPassword = useCallback(
    async (data) => {
      if (data.newPassword !== data.confirmPassword) {
        return showToast("Passwords do not match", "danger");
      }
      setSubmitting(true);
      try {
        await resetPassword({
          mobile,
          otp: otp.trim(),
          password: data.newPassword,
          newPassword: data.newPassword,
        }).unwrap();
        showToast("Password reset successfully! Please log in.", "success");
        navigate("/login");
      } catch (err) {
        showToast(getErr(err, "Failed to reset password"), "danger");
      } finally {
        setSubmitting(false);
      }
    },
    [resetPassword, mobile, otp, navigate],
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
          loading={submitting}
        />
      ) : (
        <FormBuilder
          key={`forgot-step-${step}`}
          fields={STEP_FIELDS[step]}
          version="v1"
          submitType="json"
          submitText={
            step === 1
              ? submitting ? "Sending OTP..." : "Send OTP"
              : submitting ? "Updating..." : "Reset Password"
          }
          buttonVersion="v3"
          buttonBg="#11181b"
          isSubmitting={submitting}
          onSubmit={step === 1 ? (d) => sendOtp(d.mobile) : handleResetPassword}
        />
      )}
    </AuthLayout>
  );
};

export default React.memo(ForgotPassword);

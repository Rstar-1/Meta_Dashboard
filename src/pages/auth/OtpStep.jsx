import React, { useState, useEffect, useCallback } from "react";

import Fields from "../../components/forms/Fields";
import Button from "../../components/common/Button";

const OtpStep = ({ otp, onChange, onSubmit, onBack, onResend, loading = false }) => {
  const [cooldown, setCooldown] = useState(0);
  const [resending, setResending] = useState(false);

  useEffect(() => {
    if (cooldown <= 0) return;
    const id = setTimeout(() => setCooldown((c) => c - 1), 1000);
    return () => clearTimeout(id);
  }, [cooldown]);

  const handleResend = useCallback(async () => {
    if (!onResend || cooldown > 0 || resending || loading) return;
    setResending(true);
    try {
      await onResend();
      onChange?.("");
      setCooldown(30);
    } finally {
      setResending(false);
    }
  }, [onResend, cooldown, resending, loading, onChange]);

  const isReady = otp.trim().length >= 4 && !loading;

  return (
    <form onSubmit={onSubmit} className="flex flex-column gap-14">
      <Fields
        type="otp"
        version="v1"
        align="left"
        label="Enter OTP"
        otpCount={4}
        value={otp}
        onChange={onChange}
      />

      {onResend && (
        <p className="mini-text text-gray font-400">
          Didn&apos;t get the code?{" "}
          <button
            type="button"
            onClick={handleResend}
            disabled={cooldown > 0 || resending || loading}
            className="bg-transparent border-0 p-0 mini-text font-500 text-primary underline cursor-pointer"
            style={{ opacity: cooldown > 0 || resending ? 0.6 : 1 }}
          >
            {resending ? "Sending..." : cooldown > 0 ? `Resend in ${cooldown}s` : "Resend code"}
          </button>
        </p>
      )}

      <div className="flex items-center justify-between gap-10 mt-6">
        <Button
          type="button"
          version="v2"
          variant="outline"
          bg="primary"
          text="Back"
          className="rounded-5"
          disabled={loading}
          onClick={onBack}
        />
        <Button
          type="submit"
          version="v2"
          bg="#11181b"
          className="rounded-5"
          style={{ opacity: isReady ? 1 : 0.65 }}
          disabled={!isReady}
          text={loading ? "Verifying..." : "Verify OTP"}
        />
      </div>
    </form>
  );
};

export default React.memo(OtpStep);

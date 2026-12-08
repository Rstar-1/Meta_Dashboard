import React, { useCallback, useEffect, useMemo, useRef, useState } from "react";
import { Link, useNavigate, useSearchParams } from "react-router-dom";

import AuthLayout from "../../components/layout/sections/AuthLayout";
import FormBuilder from "../../components/forms/FormBuilder";
import Button from "../../components/common/Button";
import Icon from "../../components/common/Icon";
import { getOAuthUrlApi } from "../../api/endpoints/authApi";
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

const OAUTH_PROVIDER_KEY = "meta_oauth_provider";
const OAUTH_POPUP_NAME = "meta_oauth_login";
const OAUTH_CHANNEL_NAME = "meta_oauth_channel";

const notifyParentOAuth = (message) => {
  let delivered = false;
  if (window.opener && window.opener !== window) {
    window.opener.postMessage(message, window.location.origin);
    delivered = true;
  }
  if (typeof BroadcastChannel !== "undefined" && (delivered || window.name === OAUTH_POPUP_NAME)) {
    try {
      const ch = new BroadcastChannel(OAUTH_CHANNEL_NAME);
      ch.postMessage(message);
      ch.close();
      delivered = true;
    } catch {
      /* ignore BroadcastChannel errors */
    }
  }
  return delivered;
};

const resolveProviderFromState = (rawState, queryProvider) => {
  if (queryProvider) return queryProvider;
  if (rawState) {
    try {
      const parsed = JSON.parse(rawState);
      if (parsed?.provider) return parsed.provider;
    } catch {
      const prefix = String(rawState).split(":")[0];
      if (prefix === "facebook" || prefix === "instagram") return prefix;
    }
  }
  return sessionStorage.getItem(OAUTH_PROVIDER_KEY) || "facebook";
};

const OrDivider = ({ label = "OR" }) => (
  <div className="flex items-center gap-12 my-14">
    <span className="flex-1" style={{ height: "1px", backgroundColor: "#e5e7eb" }} />
    <span className="mini-text font-500 text-gray">{label}</span>
    <span className="flex-1" style={{ height: "1px", backgroundColor: "#e5e7eb" }} />
  </div>
);

const Login = () => {
  const navigate = useNavigate();
  const [searchParams, setSearchParams] = useSearchParams();
  const { login, oauthLogin, completeOAuthSession, loading } = useAuth();
  const [oauthPending, setOauthPending] = useState("");
  const handledCodeRef = useRef("");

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

  const finalizeOAuthCode = useCallback(
    async ({ provider, code, state }) => {
      if (!code || handledCodeRef.current === code) return;
      handledCodeRef.current = code;
      setOauthPending(provider);
      try {
        await oauthLogin({
          provider,
          code,
          state,
          redirectUri: `${window.location.origin}/login`,
        }).unwrap();
        sessionStorage.removeItem(OAUTH_PROVIDER_KEY);
        showToast("Logged in with Meta successfully!", "success");
        navigate("/dashboard", { replace: true });
      } catch (err) {
        showToast(typeof err === "string" ? err : err?.message || "Meta OAuth login failed", "danger");
        setSearchParams({}, { replace: true });
      } finally {
        setOauthPending("");
      }
    },
    [oauthLogin, navigate, setSearchParams],
  );

  useEffect(() => {
    const handlePayload = (payload) => {
      if (!payload) return;
      const { type, token, user, provider, code, state, error } = payload;
      if (type === "META_OAUTH_SUCCESS" && token) {
        completeOAuthSession({ token, user });
        sessionStorage.removeItem(OAUTH_PROVIDER_KEY);
        showToast("Logged in with Meta successfully!", "success");
        navigate("/dashboard", { replace: true });
      } else if (type === "META_OAUTH_CODE" && code) {
        finalizeOAuthCode({ provider: provider || "facebook", code, state });
      } else if (type === "META_OAUTH_ERROR") {
        setOauthPending("");
        showToast(error || "Meta OAuth authentication cancelled", "danger");
      }
    };

    const onMessage = (event) => {
      if (event.origin !== window.location.origin) return;
      handlePayload(event.data);
    };
    window.addEventListener("message", onMessage);

    let channel = null;
    if (typeof BroadcastChannel !== "undefined") {
      channel = new BroadcastChannel(OAUTH_CHANNEL_NAME);
      channel.onmessage = (event) => handlePayload(event.data);
    }

    return () => {
      window.removeEventListener("message", onMessage);
      if (channel) channel.close();
    };
  }, [completeOAuthSession, finalizeOAuthCode, navigate]);

  useEffect(() => {
    const oauthError = searchParams.get("error_description") || searchParams.get("error");
    const token = searchParams.get("token");
    const code = searchParams.get("code");
    const state = searchParams.get("state");
    const provider = resolveProviderFromState(state, searchParams.get("provider"));
    const isPopup = Boolean((window.opener && window.opener !== window) || window.name === OAUTH_POPUP_NAME);

    if (oauthError) {
      if (isPopup && notifyParentOAuth({ type: "META_OAUTH_ERROR", error: oauthError })) {
        window.close();
        return;
      }
      Promise.resolve().then(() => {
        showToast(oauthError, "danger");
        setSearchParams({}, { replace: true });
      });
      return;
    }

    if (token) {
      let parsedUser = null;
      const rawUser = searchParams.get("user");
      if (rawUser) {
        try {
          parsedUser = JSON.parse(rawUser);
        } catch {
          parsedUser = null;
        }
      }
      if (isPopup && notifyParentOAuth({ type: "META_OAUTH_SUCCESS", token, user: parsedUser })) {
        window.close();
        return;
      }
      Promise.resolve().then(() => {
        completeOAuthSession({ token, user: parsedUser });
        sessionStorage.removeItem(OAUTH_PROVIDER_KEY);
        showToast("Logged in with Meta successfully!", "success");
        navigate("/dashboard", { replace: true });
      });
      return;
    }

    if (code) {
      if (isPopup && notifyParentOAuth({ type: "META_OAUTH_CODE", provider, code, state })) {
        window.close();
        return;
      }
      Promise.resolve().then(() => finalizeOAuthCode({ provider, code, state }));
    }
  }, [searchParams, completeOAuthSession, finalizeOAuthCode, navigate, setSearchParams]);

  const handleMetaOAuth = useCallback(async (provider) => {
    setOauthPending(provider);
    sessionStorage.setItem(OAUTH_PROVIDER_KEY, provider);
    try {
      const redirectUri = `${window.location.origin}/login`;
      const res = await getOAuthUrlApi(provider, { redirectUri });
      const payload = res?.data !== undefined ? res.data : res;
      const authUrl = payload?.url || payload?.data?.url;
      if (!authUrl) {
        showToast("OAuth URL could not be generated by auth-service", "warning");
        setOauthPending("");
        return;
      }
      const left = Math.max(0, Math.round((window.screen.width - 560) / 2));
      const top = Math.max(0, Math.round((window.screen.height - 680) / 2));
      const popup = window.open(
        authUrl,
        "meta_oauth_login",
        `width=560,height=680,left=${left},top=${top},scrollbars=yes,resizable=yes`,
      );
      if (!popup) {
        window.location.assign(authUrl);
      } else {
        const timer = window.setInterval(() => {
          if (popup.closed) {
            window.clearInterval(timer);
            setOauthPending("");
          }
        }, 500);
      }
    } catch (err) {
      showToast(
        err?.response?.data?.message || err?.message || `Failed to start ${provider} OAuth login`,
        "danger",
      );
      setOauthPending("");
    }
  }, []);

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

  const isBusy = loading || Boolean(oauthPending);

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

      <div className="grid-cols-1 gap-9 mt-10">

        <Button
          type="button"
          version="v3"
          bg="info"
          color="white"
          icon="FacebookCircle"
          iconWidth="20"
          iconHeight="20"
          iconFill="#ffffff"
          disabled={isBusy}
          text={oauthPending === "facebook" ? "Connecting Facebook..." : "Continue with Facebook"}
          onClick={() => handleMetaOAuth("facebook")}
        />

        {/* <OrDivider label="OR" /> */}

        <Button
          type="button"
          version="v3"
          variant='outline'
          bg="tertiary"
          color="dark"
          icon="Instagram"
          iconWidth="20"
          iconHeight="20"
          disabled={isBusy}
          text={oauthPending === "instagram" ? "Connecting Instagram..." : "Continue with Instagram"}
          onClick={() => handleMetaOAuth("instagram")}
        />
      </div>
    </AuthLayout>
  );
};

export default React.memo(Login);

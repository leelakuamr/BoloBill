import { useState } from "react";
import {
  Mic,
  Smartphone,
  ArrowRight,
  ArrowLeft,
  ShieldCheck,
} from "lucide-react";

import { businesses } from "../business/businessConfig";
import "./Login.css";

function Login({ business, onLogin, onRegister, onBack }) {
  const [mobile, setMobile] = useState("");
  const [otp, setOtp] = useState("");
  const [otpSent, setOtpSent] = useState(false);
  const [error, setError] = useState("");

  const [telugu, setTelugu] = useState(
    localStorage.getItem("bolobill_language") === "te"
  );

  const config = businesses.find(
    (item) => item.id === business
  );

  const t = (en, te) => (telugu ? te : en);

  function sendOtp() {
    if (!/^[6-9]\d{9}$/.test(mobile)) {
      setError(
        t(
          "Enter a valid mobile number",
          "సరైన మొబైల్ నంబర్ నమోదు చేయండి"
        )
      );
      return;
    }

    setError("");
    setOtpSent(true);
  }

  function verifyOtp() {
    if (otp !== "123456") {
      setError(
        t("Invalid demo OTP", "OTP తప్పుగా ఉంది")
      );
      return;
    }

    setError("");
    onLogin(mobile);
  }

  return (
    <div
      className="login-page"
      style={{
        "--theme-color": config?.color || "#087F5B",
        "--theme-dark": config?.darkColor || "#064B3B",
        "--theme-light": config?.background || "#E6FCF5",
      }}
    >
      <button className="login-back" onClick={onBack}>
        <ArrowLeft size={18} />
        {t("Change Business", "వ్యాపారం మార్చండి")}
      </button>

      <button
        className="login-language"
        onClick={() => {
          localStorage.setItem(
            "bolobill_language",
            telugu ? "en" : "te"
          );
          setTelugu(!telugu);
        }}
      >
        {telugu ? "English" : "తెలుగు"}
      </button>

      <div className="login-card">
        <div className="login-logo">
          <Mic size={32} />
        </div>

        <h1>BoloBill AI</h1>

        <span className="login-business">
          {telugu ? config?.telugu : config?.name}
        </span>

        <h2>
          {t("Welcome to BoloBill", "బోలోబిల్‌కు స్వాగతం")}
        </h2>

        <p className="login-description">
          {t(
            "Manage your business smarter with your voice.",
            "మీ వాయిస్‌తో వ్యాపారాన్ని సులభంగా నిర్వహించండి."
          )}
        </p>

        <label>
          {t("Mobile Number", "మొబైల్ నంబర్")}
        </label>

        <div className="mobile-input">
          <Smartphone size={20} />
          <span>+91</span>

          <input
            type="tel"
            placeholder="9876543210"
            maxLength={10}
            value={mobile}
            disabled={otpSent}
            onChange={(e) =>
              setMobile(e.target.value.replace(/\D/g, ""))
            }
          />
        </div>

        {otpSent && (
          <div className="otp-section">
            <label>{t("Enter OTP", "OTP నమోదు చేయండి")}</label>

            <input
              className="otp-input"
              type="text"
              inputMode="numeric"
              maxLength={6}
              placeholder="000000"
              value={otp}
              onChange={(e) =>
                setOtp(e.target.value.replace(/\D/g, ""))
              }
            />

            <p className="demo-notice">
              Demo OTP: 123456
            </p>

            <button
              className="login-text-button"
              onClick={() => {
                setOtpSent(false);
                setOtp("");
                setError("");
              }}
            >
              {t("Change mobile number", "నంబర్ మార్చండి")}
            </button>
          </div>
        )}

        {error && <p className="login-error">{error}</p>}

        <button
          className="login-primary"
          onClick={otpSent ? verifyOtp : sendOtp}
        >
          {otpSent
            ? t("Verify & Login", "లాగిన్ చేయండి")
            : t("Get OTP", "OTP పొందండి")}

          <ArrowRight size={20} />
        </button>

        <div className="login-divider">
          <span>{t("OR", "లేదా")}</span>
        </div>

        <button className="google-login" disabled>
          <strong>G</strong>
          {t("Continue with Google", "Google ద్వారా లాగిన్")}
        </button>

        <p className="demo-notice">
          Google login — coming soon
        </p>

        <p className="register-link">
          {t("New business?", "కొత్త వ్యాపారమా?")}

          <button onClick={onRegister}>
            {t("Register Shop", "షాప్ నమోదు చేయండి")}
          </button>
        </p>

        <div className="login-security">
          <ShieldCheck size={18} />
          {t("Demo login mode", "డెమో లాగిన్")}
        </div>
      </div>
    </div>
  );
}

export default Login;
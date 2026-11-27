import { useState } from "react";
import { Link, useNavigate } from "react-router-dom";
import { api } from "../api/client";

export function ForgotPasswordPage() {
  const navigate = useNavigate();
  const [step, setStep] = useState(1);
  const [email, setEmail] = useState("");
  const [resetCode, setResetCode] = useState("");
  const [issuedCodeNotice, setIssuedCodeNotice] = useState("");
  const [newPassword, setNewPassword] = useState("");
  const [confirmPassword, setConfirmPassword] = useState("");
  const [message, setMessage] = useState("");
  const [isError, setIsError] = useState(false);
  const [submitting, setSubmitting] = useState(false);

  const handleRequestCode = async (e) => {
    e.preventDefault();
    setSubmitting(true);
    setMessage("");
    setIsError(false);

    try {
      const res = await api.forgotPassword(email);
      setIssuedCodeNotice(
        `${res.message} Local reset code: ${res.resetCode}`
      );
      setStep(2);
    } catch (err) {
      setIsError(true);
      setMessage(err.message || "Could not find an account with that email.");
    } finally {
      setSubmitting(false);
    }
  };

  const handleResetPassword = async (e) => {
    e.preventDefault();
    setMessage("");
    setIsError(false);

    if (newPassword !== confirmPassword) {
      setIsError(true);
      setMessage("Passwords do not match.");
      return;
    }

    setSubmitting(true);
    try {
      const res = await api.resetPassword({ email, resetCode, newPassword });
      setMessage(res.message);
      setTimeout(() => navigate("/login"), 1200);
    } catch (err) {
      setIsError(true);
      setMessage(err.message || "Password reset failed.");
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <div className="auth-page-shell">
      <div className="auth-panel">
        <span className="section-eyebrow">ACCOUNT RECOVERY</span>
        <h1>Reset Your Password</h1>
        <p className="section-subtitle">
          {step === 1
            ? "Enter your registered email address to generate a password reset code."
            : "Enter the 6-digit reset code and choose a new password."}
        </p>

        {step === 1 ? (
          <form onSubmit={handleRequestCode} className="stack-form">
            <label className="field-label" htmlFor="fp-email">
              Registered Email
            </label>
            <input
              id="fp-email"
              type="email"
              placeholder="you@example.com"
              value={email}
              onChange={(e) => setEmail(e.target.value)}
              required
            />
            {message && (
              <p className={isError ? "form-feedback error" : "form-feedback success"}>
                {message}
              </p>
            )}
            <button type="submit" className="auth-submit" disabled={submitting}>
              {submitting ? "Generating..." : "Send Reset Code"}
            </button>
          </form>
        ) : (
          <form onSubmit={handleResetPassword} className="stack-form">
            {issuedCodeNotice && <p className="info-panel">{issuedCodeNotice}</p>}

            <label className="field-label" htmlFor="fp-code">
              Reset Code
            </label>
            <input
              id="fp-code"
              type="text"
              placeholder="6-digit code"
              value={resetCode}
              onChange={(e) => setResetCode(e.target.value)}
              required
            />

            <label className="field-label" htmlFor="fp-new-pass">
              New Password
            </label>
            <input
              id="fp-new-pass"
              type="password"
              placeholder="Minimum 8 characters"
              value={newPassword}
              onChange={(e) => setNewPassword(e.target.value)}
              minLength={8}
              required
            />

            <label className="field-label" htmlFor="fp-confirm-pass">
              Confirm New Password
            </label>
            <input
              id="fp-confirm-pass"
              type="password"
              placeholder="Re-enter new password"
              value={confirmPassword}
              onChange={(e) => setConfirmPassword(e.target.value)}
              minLength={8}
              required
            />

            {message && (
              <p className={isError ? "form-feedback error" : "form-feedback success"}>
                {message}
              </p>
            )}

            <button type="submit" className="auth-submit" disabled={submitting}>
              {submitting ? "Updating..." : "Reset Password"}
            </button>
          </form>
        )}

        <p className="auth-switch">
          Remembered your password? <Link to="/login">Back to Login</Link>
        </p>
      </div>
    </div>
  );
}

import { useState } from "react";

export function AuthModal({ mode, onClose, onSwitchMode, onAuthSuccess, api }) {
  const [name, setName] = useState("");
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [role, setRole] = useState("BUYER");
  const [statusMessage, setStatusMessage] = useState("");
  const [isError, setIsError] = useState(false);
  const [submitting, setSubmitting] = useState(false);

  const isRegister = mode === "register";

  const handleSubmit = async (e) => {
    e.preventDefault();
    setSubmitting(true);
    setStatusMessage("");
    setIsError(false);

    try {
      if (isRegister) {
        await api.registerUser({ name, email, password, role });
        setStatusMessage("Registration successful! You can now log in.");
        setPassword("");
        setTimeout(() => {
          setStatusMessage("");
          onSwitchMode("login");
        }, 900);
      } else {
        const authData = await api.loginUser({ email, password });
        onAuthSuccess(authData);
      }
    } catch (err) {
      setIsError(true);
      setStatusMessage(err.message || "Authentication failed. Please try again.");
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <div className="auth-overlay" onClick={onClose}>
      <div className="auth-card" onClick={(e) => e.stopPropagation()}>
        <button type="button" className="auth-close" onClick={onClose} aria-label="Close">
          ×
        </button>

        <h2>{isRegister ? "Create Your Kalasetu Account" : "Welcome Back"}</h2>
        <p>
          {isRegister
            ? "Join our community of art lovers and creators."
            : "Login to your Kalasetu account."}
        </p>

        <form onSubmit={handleSubmit}>
          {isRegister && (
            <>
              <input
                type="text"
                placeholder="Full Name"
                value={name}
                onChange={(e) => setName(e.target.value)}
                required
              />

              <label className="field-label" htmlFor="register-role">
                Account Type
              </label>
              <select
                id="register-role"
                value={role}
                onChange={(e) => setRole(e.target.value)}
              >
                <option value="BUYER">Collector / Buyer</option>
                <option value="SELLER">Artist / Seller</option>
              </select>
            </>
          )}

          <input
            type="email"
            placeholder="Email Address"
            value={email}
            onChange={(e) => setEmail(e.target.value)}
            required
          />

          <input
            type="password"
            placeholder={isRegister ? "Password (min 8 characters)" : "Password"}
            value={password}
            onChange={(e) => setPassword(e.target.value)}
            minLength={isRegister ? 8 : undefined}
            required
          />

          <button type="submit" className="auth-submit" disabled={submitting}>
            {submitting ? "Please wait..." : isRegister ? "Register" : "Login"}
          </button>

          {statusMessage && (
            <p className={isError ? "form-feedback error" : "form-feedback success"}>
              {statusMessage}
            </p>
          )}
        </form>

        <p className="auth-switch">
          {isRegister ? "Already have an account? " : "Don't have an account? "}
          <span
            onClick={() => {
              setStatusMessage("");
              setIsError(false);
              onSwitchMode(isRegister ? "login" : "register");
            }}
          >
            {isRegister ? "Login" : "Register"}
          </span>
        </p>
      </div>
    </div>
  );
}

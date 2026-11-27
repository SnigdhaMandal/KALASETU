import { useEffect, useState } from "react";
import { Link, useNavigate } from "react-router-dom";
import { api } from "../api/client";
import { useAuth } from "../context/useAuth";

export function LoginPage() {
  const navigate = useNavigate();
  const { user, persistAuth } = useAuth();

  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [error, setError] = useState("");
  const [submitting, setSubmitting] = useState(false);

  useEffect(() => {
    if (user) {
      navigate(user.role === "SELLER" ? "/seller/dashboard" : "/buyer/dashboard", {
        replace: true,
      });
    }
  }, [user, navigate]);

  const handleSubmit = async (e) => {
    e.preventDefault();
    setError("");
    setSubmitting(true);

    try {
      const authData = await api.loginUser({ email, password });
      persistAuth(authData);
      navigate(authData.role === "SELLER" ? "/seller/dashboard" : "/buyer/dashboard", {
        replace: true,
      });
    } catch (err) {
      setError(err.message || "Invalid email or password.");
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <div className="auth-page-shell">
      <div className="auth-panel">
        <span className="section-eyebrow">WELCOME BACK</span>
        <h1>Login to Kalasetu</h1>
        <p className="section-subtitle">
          Sign in to access your Buyer or Seller dashboard and participate in live auctions.
        </p>

        <form onSubmit={handleSubmit} className="stack-form">
          <label className="field-label" htmlFor="login-email">
            Email Address
          </label>
          <input
            id="login-email"
            type="email"
            placeholder="you@example.com"
            value={email}
            onChange={(e) => setEmail(e.target.value)}
            required
          />

          <label className="field-label" htmlFor="login-password">
            Password
          </label>
          <input
            id="login-password"
            type="password"
            placeholder="Enter your password"
            value={password}
            onChange={(e) => setPassword(e.target.value)}
            required
          />

          <div className="forgot-row">
            <Link to="/forgot-password" className="inline-link">
              Forgot password?
            </Link>
          </div>

          {error && <p className="form-feedback error">{error}</p>}

          <button type="submit" className="auth-submit" disabled={submitting}>
            {submitting ? "Signing in..." : "Login"}
          </button>
        </form>

        <p className="auth-switch">
          New to Kalasetu?{" "}
          <Link to="/register?role=buyer">Register as Buyer</Link> or{" "}
          <Link to="/register?role=seller">Register as Seller</Link>
        </p>
      </div>
    </div>
  );
}

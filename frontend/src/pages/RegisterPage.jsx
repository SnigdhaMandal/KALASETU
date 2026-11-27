import { useEffect, useState } from "react";
import { Link, useNavigate, useSearchParams } from "react-router-dom";
import { api } from "../api/client";
import { useAuth } from "../context/useAuth";

export function RegisterPage() {
  const [searchParams, setSearchParams] = useSearchParams();
  const navigate = useNavigate();
  const { user, persistAuth } = useAuth();

  const role = searchParams.get("role")?.toUpperCase() === "SELLER" ? "SELLER" : "BUYER";
  const [name, setName] = useState("");
  const [email, setEmail] = useState("");
  const [phone, setPhone] = useState("");
  const [password, setPassword] = useState("");
  const [confirmPassword, setConfirmPassword] = useState("");
  const [shopName, setShopName] = useState("");
  const [shopDescription, setShopDescription] = useState("");
  const [error, setError] = useState("");
  const [submitting, setSubmitting] = useState(false);

  useEffect(() => {
    if (user) {
      navigate(user.role === "SELLER" ? "/seller/dashboard" : "/buyer/dashboard", {
        replace: true,
      });
    }
  }, [user, navigate]);

  const handleRoleSwitch = (nextRole) => {
    setSearchParams({ role: nextRole.toLowerCase() }, { replace: true });
    setError("");
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    setError("");

    if (password !== confirmPassword) {
      setError("Passwords do not match.");
      return;
    }

    setSubmitting(true);
    try {
      const authData = await api.registerUser({
        name,
        email,
        phone,
        password,
        role,
        shopName: role === "SELLER" ? shopName : null,
        shopDescription: role === "SELLER" ? shopDescription : null,
      });
      persistAuth(authData);
      navigate(authData.role === "SELLER" ? "/seller/dashboard" : "/buyer/dashboard", {
        replace: true,
      });
    } catch (err) {
      setError(err.message || "Registration failed. Please check your details.");
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <div className="auth-page-shell">
      <div className="auth-panel">
        <span className="section-eyebrow">CREATE YOUR ACCOUNT</span>
        <h1>Join Kalasetu</h1>
        <p className="section-subtitle">
          Choose your account type to start collecting or showcasing traditional Indian art.
        </p>

        <div className="role-toggle">
          <button
            type="button"
            className={role === "BUYER" ? "role-tab active" : "role-tab"}
            onClick={() => handleRoleSwitch("BUYER")}
          >
            Register as a Buyer
          </button>
          <button
            type="button"
            className={role === "SELLER" ? "role-tab active" : "role-tab"}
            onClick={() => handleRoleSwitch("SELLER")}
          >
            Register as a Seller
          </button>
        </div>

        <form onSubmit={handleSubmit} className="stack-form">
          <label className="field-label" htmlFor="reg-name">
            Full Name
          </label>
          <input
            id="reg-name"
            type="text"
            placeholder="e.g. Ananya Verma"
            value={name}
            onChange={(e) => setName(e.target.value)}
            required
          />

          <label className="field-label" htmlFor="reg-email">
            Email Address
          </label>
          <input
            id="reg-email"
            type="email"
            placeholder="you@example.com"
            value={email}
            onChange={(e) => setEmail(e.target.value)}
            required
          />

          <label className="field-label" htmlFor="reg-phone">
            Phone Number
          </label>
          <input
            id="reg-phone"
            type="tel"
            placeholder="+91 98765 43210"
            value={phone}
            onChange={(e) => setPhone(e.target.value)}
            minLength={7}
            maxLength={20}
            required
          />

          {role === "SELLER" && (
            <>
              <label className="field-label" htmlFor="reg-shop">
                Shop or Artisan Studio Name
              </label>
              <input
                id="reg-shop"
                type="text"
                placeholder="e.g. Mithila Heritage Studio"
                value={shopName}
                onChange={(e) => setShopName(e.target.value)}
                required
              />

              <label className="field-label" htmlFor="reg-shop-desc">
                Short Artisan / Craft Description
              </label>
              <textarea
                id="reg-shop-desc"
                rows={3}
                placeholder="Share your craft tradition, region, and techniques..."
                value={shopDescription}
                onChange={(e) => setShopDescription(e.target.value)}
                required
              />
            </>
          )}

          <label className="field-label" htmlFor="reg-password">
            Password
          </label>
          <input
            id="reg-password"
            type="password"
            placeholder="Minimum 8 characters"
            value={password}
            onChange={(e) => setPassword(e.target.value)}
            minLength={8}
            required
          />

          <label className="field-label" htmlFor="reg-confirm">
            Confirm Password
          </label>
          <input
            id="reg-confirm"
            type="password"
            placeholder="Re-enter password"
            value={confirmPassword}
            onChange={(e) => setConfirmPassword(e.target.value)}
            minLength={8}
            required
          />

          {error && <p className="form-feedback error">{error}</p>}

          <button type="submit" className="auth-submit" disabled={submitting}>
            {submitting
              ? "Creating Account..."
              : role === "SELLER"
                ? "Create Seller Account"
                : "Create Buyer Account"}
          </button>
        </form>

        <p className="auth-switch">
          Already have an account? <Link to="/login">Login here</Link>
        </p>
      </div>
    </div>
  );
}

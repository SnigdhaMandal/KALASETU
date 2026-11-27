import { useEffect, useRef, useState } from "react";
import { Link, NavLink, useNavigate } from "react-router-dom";
import kalasetuLogo from "../assets/kalasetu-logo.png";
import { useAuth } from "../context/useAuth";

export function Navbar() {
  const { user, logout } = useAuth();
  const navigate = useNavigate();
  const [accountOpen, setAccountOpen] = useState(false);
  const [profileOpen, setProfileOpen] = useState(false);
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);

  const accountRef = useRef(null);
  const profileRef = useRef(null);

  useEffect(() => {
    const handleClickOutside = (e) => {
      if (accountRef.current && !accountRef.current.contains(e.target)) {
        setAccountOpen(false);
      }
      if (profileRef.current && !profileRef.current.contains(e.target)) {
        setProfileOpen(false);
      }
    };
    document.addEventListener("mousedown", handleClickOutside);
    return () => document.removeEventListener("mousedown", handleClickOutside);
  }, []);

  const dashboardPath = user?.role === "SELLER" ? "/seller/dashboard" : "/buyer/dashboard";

  const handleLogout = () => {
    setProfileOpen(false);
    setMobileMenuOpen(false);
    logout();
    navigate("/");
  };

  return (
    <header className="navbar-wrapper">
      <nav className="navbar">
        <Link to="/" className="logo" onClick={() => setMobileMenuOpen(false)}>
          <img src={kalasetuLogo} alt="Kalasetu" className="logo-img" />
        </Link>

        <button
          type="button"
          className="mobile-menu-toggle"
          onClick={() => setMobileMenuOpen((prev) => !prev)}
          aria-label="Toggle navigation"
        >
          {mobileMenuOpen ? "✕" : "☰"}
        </button>

        <div className={mobileMenuOpen ? "nav-collapse open" : "nav-collapse"}>
          <div className="nav-links">
            <NavLink to="/" end onClick={() => setMobileMenuOpen(false)}>
              Home
            </NavLink>
            <NavLink to="/auctions" onClick={() => setMobileMenuOpen(false)}>
              Auctions
            </NavLink>
            <NavLink to="/about" onClick={() => setMobileMenuOpen(false)}>
              About
            </NavLink>
          </div>

          <div className="nav-actions">
            {!user ? (
              <>
                <div className="dropdown" ref={accountRef}>
                  <button
                    type="button"
                    className="nav-primary-btn"
                    onClick={() => setAccountOpen((prev) => !prev)}
                  >
                    Create Your Account ▾
                  </button>
                  {accountOpen && (
                    <div className="dropdown-menu">
                      <Link
                        to="/register?role=buyer"
                        onClick={() => {
                          setAccountOpen(false);
                          setMobileMenuOpen(false);
                        }}
                      >
                        <strong>Register as a Buyer</strong>
                        <span>Discover &amp; bid on authentic art</span>
                      </Link>
                      <Link
                        to="/register?role=seller"
                        onClick={() => {
                          setAccountOpen(false);
                          setMobileMenuOpen(false);
                        }}
                      >
                        <strong>Register as a Seller</strong>
                        <span>Showcase your studio &amp; crafts</span>
                      </Link>
                    </div>
                  )}
                </div>

                <Link
                  to="/login"
                  className="login-btn"
                  onClick={() => setMobileMenuOpen(false)}
                >
                  Login
                </Link>
              </>
            ) : (
              <div className="dropdown" ref={profileRef}>
                <button
                  type="button"
                  className="profile-trigger"
                  onClick={() => setProfileOpen((prev) => !prev)}
                >
                  <span className="avatar-badge">{user.name?.charAt(0).toUpperCase() || "K"}</span>
                  <span>{user.name}</span>
                  <span className="role-tag">{user.role}</span>
                  <span>▾</span>
                </button>
                {profileOpen && (
                  <div className="dropdown-menu align-right">
                    <Link
                      to={dashboardPath}
                      onClick={() => {
                        setProfileOpen(false);
                        setMobileMenuOpen(false);
                      }}
                    >
                      <strong>
                        {user.role === "SELLER" ? "Seller Dashboard" : "Buyer Dashboard"}
                      </strong>
                      <span>Manage your account &amp; activity</span>
                    </Link>
                    <button type="button" className="dropdown-logout" onClick={handleLogout}>
                      Logout
                    </button>
                  </div>
                )}
              </div>
            )}
          </div>
        </div>
      </nav>
    </header>
  );
}

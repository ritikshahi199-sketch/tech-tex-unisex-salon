import React, { useState } from "react";
import { Link, useNavigate } from "react-router-dom";
import {
  Lock,
  Mail,
  Phone,
  User,
  Scissors,
  ArrowRight,
  ShieldCheck,
  Globe,
  Sparkles,
  Eye,
  EyeOff,
  KeyRound
} from "lucide-react";
import {
  customerResetPasswordApi,
  customerSigninApi,
  customerSignupApi,
  loginApi,
  setAuth
} from "../api";



export default function LoginPage() {
  const navigate = useNavigate();
  const [mode, setMode] = useState("customer_signin"); // customer_signin | customer_signup | customer_forgot | admin_login
  const [showPass, setShowPass] = useState(false);

  // Customer fields
  const [custName, setCustName] = useState("");
  const [custMobile, setCustMobile] = useState("");
  const [custEmail, setCustEmail] = useState("");
  const [custPassword, setCustPassword] = useState("");

  // Admin/Staff fields
  const [adminEmail, setAdminEmail] = useState("");
  const [adminPassword, setAdminPassword] = useState("");

  const [loading, setLoading] = useState(false);
  const [error, setError] = useState("");
  const [success, setSuccess] = useState("");

  async function handleCustomerSignIn(e) {
    e.preventDefault();
    setError("");
    setSuccess("");
    setLoading(true);
    try {
      const data = await customerSigninApi(custMobile, custPassword);
      setAuth(data);
      navigate("/customer-dashboard");
    } catch (err) {
      setError(err.message);
    } finally {
      setLoading(false);
    }
  }

  async function handleCustomerSignUp(e) {
    e.preventDefault();
    setError("");
    setSuccess("");
    setLoading(true);
    try {
      const data = await customerSignupApi({
        name: custName,
        mobile: custMobile,
        email: custEmail,
        password: custPassword
      });
      setAuth(data);
      navigate("/customer-dashboard");
    } catch (err) {
      setError(err.message);
    } finally {
      setLoading(false);
    }
  }

  async function handleResetPassword(e) {
    e.preventDefault();
    setError("");
    setSuccess("");
    setLoading(true);
    try {
      const res = await customerResetPasswordApi(custMobile, custEmail, custPassword);
      setSuccess(res.message);
      setCustPassword("");
      setMode("customer_signin");
    } catch (err) {
      setError(err.message);
    } finally {
      setLoading(false);
    }
  }

  async function handleAdminLogin(e) {
    e.preventDefault();
    setError("");
    setSuccess("");
    setLoading(true);
    try {
      const data = await loginApi(adminEmail, adminPassword);
      setAuth(data);
      navigate(data.user.role === "staff" ? "/staff-portal" : "/dashboard");
    } catch (err) {
      setError(err.message);
    } finally {
      setLoading(false);
    }
  }

  return (
    <div className="login-page-shell">
      <div className="login-grid">
        {/* Left Red Branding Panel */}
        <div className="login-hero">
          <div className="login-brand-row">
            <div className="login-logo-icon">
              <Scissors size={26} color="#dc2626" />
            </div>
            <div>
              <h1>TECH-TEX</h1>
              <p>Unisex Salon Operating System</p>
            </div>
          </div>

          <h2 className="login-hero-title">
            Customer Dashboard &amp; Complete Salon OS.
          </h2>
          <p className="login-hero-desc">
            Customers apna account bana kar apni saari salon visits, bills aur services dekh sakte hain. Owner, Manager, Reception aur Staff ke liye alag secure workspace hai.
          </p>

          <div className="hero-contact-strip">
            <span><Phone size={14} /> +91 7237042741</span>
            <span><Mail size={14} /> ritikshahi199@gmail.com</span>
          </div>

          <div className="login-public-links">
            <Link to="/book" className="login-pill-link">
              <Globe size={15} /> Website Booking
            </Link>
            <Link to="/demo" className="login-pill-link">
              <Sparkles size={15} /> Get Started / Request Demo
            </Link>
          </div>
        </div>

        {/* Right Form Panel */}
        <div className="login-form-panel">
          <div className="login-mode-tabs">
            <button
              type="button"
              className={`mode-tab ${mode.startsWith("customer") ? "active" : ""}`}
              onClick={() => {
                setMode("customer_signin");
                setError("");
                setSuccess("");
              }}
            >
              Customer Login / Sign Up
            </button>
            <button
              type="button"
              className={`mode-tab ${mode === "admin_login" ? "active" : ""}`}
              onClick={() => {
                setMode("admin_login");
                setError("");
                setSuccess("");
              }}
            >
              Admin / Staff Login
            </button>
          </div>

          {success && <div className="alert-success">{success}</div>}
          {error && <div className="alert-error">{error}</div>}

          {/* CUSTOMER SIGN IN */}
          {mode === "customer_signin" && (
            <form onSubmit={handleCustomerSignIn}>
              <div className="login-card-head">
                <ShieldCheck size={22} color="#dc2626" />
                <div>
                  <h2>Customer Sign In</h2>
                  <p>Apna mobile number aur password daal kar apna salon dashboard kholein</p>
                </div>
              </div>

              <div className="form-group">
                <label>Mobile Number</label>
                <div className="input-icon-wrap">
                  <Phone size={16} />
                  <input
                    type="tel"
                    maxLength={10}
                    value={custMobile}
                    onChange={(e) => setCustMobile(e.target.value.replace(/\D/g, ""))}
                    placeholder="10-digit mobile number"
                    required
                  />
                </div>
              </div>

              <div className="form-group">
                <label>Password</label>
                <div className="input-icon-wrap">
                  <Lock size={16} />
                  <input
                    type={showPass ? "text" : "password"}
                    value={custPassword}
                    onChange={(e) => setCustPassword(e.target.value)}
                    placeholder="Enter your password"
                    required
                  />
                  <button type="button" className="eye-btn" onClick={() => setShowPass(!showPass)}>
                    {showPass ? <EyeOff size={16} /> : <Eye size={16} />}
                  </button>
                </div>
              </div>

              <button type="submit" className="btn-primary full-width" disabled={loading}>
                <span>{loading ? "Signing in..." : "Sign In to My Dashboard"}</span>
                <ArrowRight size={17} />
              </button>

              <div className="auth-switch-links">
                <button type="button" className="link-btn" onClick={() => { setMode("customer_forgot"); setError(""); }}>
                  <KeyRound size={14} /> Forgot Password? (Reset via Gmail)
                </button>
                <button type="button" className="link-btn" onClick={() => { setMode("customer_signup"); setError(""); }}>
                  New User? Create Account (Sign Up)
                </button>
              </div>
            </form>
          )}

          {/* CUSTOMER SIGN UP */}
          {mode === "customer_signup" && (
            <form onSubmit={handleCustomerSignUp}>
              <div className="login-card-head">
                <User size={22} color="#dc2626" />
                <div>
                  <h2>Customer Sign Up</h2>
                  <p>Apna account aur password banayein (Gmail password reset ke liye save hoga)</p>
                </div>
              </div>

              <div className="form-group">
                <label>Full Name</label>
                <div className="input-icon-wrap">
                  <User size={16} />
                  <input
                    value={custName}
                    onChange={(e) => setCustName(e.target.value)}
                    placeholder="Your full name"
                    required
                  />
                </div>
              </div>

              <div className="form-group">
                <label>Mobile Number</label>
                <div className="input-icon-wrap">
                  <Phone size={16} />
                  <input
                    type="tel"
                    maxLength={10}
                    value={custMobile}
                    onChange={(e) => setCustMobile(e.target.value.replace(/\D/g, ""))}
                    placeholder="10-digit mobile number"
                    required
                  />
                </div>
              </div>

              <div className="form-group">
                <label>Gmail Address (For Password Reset)</label>
                <div className="input-icon-wrap">
                  <Mail size={16} />
                  <input
                    type="email"
                    value={custEmail}
                    onChange={(e) => setCustEmail(e.target.value)}
                    placeholder="yourname@gmail.com"
                    required
                  />
                </div>
              </div>

              <div className="form-group">
                <label>Create Password</label>
                <div className="input-icon-wrap">
                  <Lock size={16} />
                  <input
                    type={showPass ? "text" : "password"}
                    value={custPassword}
                    onChange={(e) => setCustPassword(e.target.value)}
                    placeholder="Min 4 characters"
                    required
                  />
                  <button type="button" className="eye-btn" onClick={() => setShowPass(!showPass)}>
                    {showPass ? <EyeOff size={16} /> : <Eye size={16} />}
                  </button>
                </div>
              </div>

              <button type="submit" className="btn-primary full-width" disabled={loading}>
                <span>{loading ? "Creating account..." : "Create Account & Open Dashboard"}</span>
                <ArrowRight size={17} />
              </button>

              <div className="auth-switch-links">
                <button type="button" className="link-btn" onClick={() => { setMode("customer_signin"); setError(""); }}>
                  Already have an account? Sign In
                </button>
              </div>
            </form>
          )}

          {/* CUSTOMER FORGOT PASSWORD VIA GMAIL */}
          {mode === "customer_forgot" && (
            <form onSubmit={handleResetPassword}>
              <div className="login-card-head">
                <KeyRound size={22} color="#dc2626" />
                <div>
                  <h2>Reset Password via Gmail</h2>
                  <p>Sahi Mobile Number aur apna registered Gmail daal kar naya password set karein</p>
                </div>
              </div>

              <div className="form-group">
                <label>Registered Mobile Number</label>
                <div className="input-icon-wrap">
                  <Phone size={16} />
                  <input
                    type="tel"
                    maxLength={10}
                    value={custMobile}
                    onChange={(e) => setCustMobile(e.target.value.replace(/\D/g, ""))}
                    placeholder="10-digit mobile number"
                    required
                  />
                </div>
              </div>

              <div className="form-group">
                <label>Registered Gmail</label>
                <div className="input-icon-wrap">
                  <Mail size={16} />
                  <input
                    type="email"
                    value={custEmail}
                    onChange={(e) => setCustEmail(e.target.value)}
                    placeholder="yourname@gmail.com"
                    required
                  />
                </div>
              </div>

              <div className="form-group">
                <label>New Password</label>
                <div className="input-icon-wrap">
                  <Lock size={16} />
                  <input
                    type={showPass ? "text" : "password"}
                    value={custPassword}
                    onChange={(e) => setCustPassword(e.target.value)}
                    placeholder="Enter new password"
                    required
                  />
                  <button type="button" className="eye-btn" onClick={() => setShowPass(!showPass)}>
                    {showPass ? <EyeOff size={16} /> : <Eye size={16} />}
                  </button>
                </div>
              </div>

              <button type="submit" className="btn-primary full-width" disabled={loading}>
                <span>{loading ? "Resetting..." : "Verify Gmail & Reset Password"}</span>
              </button>

              <div className="auth-switch-links">
                <button type="button" className="link-btn" onClick={() => { setMode("customer_signin"); setError(""); }}>
                  Back to Customer Sign In
                </button>
              </div>
            </form>
          )}

          {/* ADMIN / STAFF LOGIN */}
          {mode === "admin_login" && (
            <form onSubmit={handleAdminLogin} autoComplete="off">
              <div className="login-card-head">
                <ShieldCheck size={22} color="#dc2626" />
                <div>
                  <h2>Salon Staff &amp; Owner Login</h2>
                  <p>Apna Login ID / Email aur Password khud enter karein</p>
                </div>
              </div>

              <div className="form-group">
                <label>Login ID / Email / Mobile</label>
                <div className="input-icon-wrap">
                  <Mail size={16} />
                  <input
                    value={adminEmail}
                    onChange={(e) => setAdminEmail(e.target.value)}
                    placeholder="Enter your Login ID or Email"
                    autoComplete="off"
                    required
                  />
                </div>
              </div>

              <div className="form-group">
                <label>Password</label>
                <div className="input-icon-wrap">
                  <Lock size={16} />
                  <input
                    type={showPass ? "text" : "password"}
                    value={adminPassword}
                    onChange={(e) => setAdminPassword(e.target.value)}
                    placeholder="Enter your password"
                    autoComplete="new-password"
                    required
                  />
                  <button type="button" className="eye-btn" onClick={() => setShowPass(!showPass)}>
                    {showPass ? <EyeOff size={16} /> : <Eye size={16} />}
                  </button>
                </div>
              </div>

              <button type="submit" className="btn-primary full-width" disabled={loading}>
                <span>{loading ? "Signing in..." : "Login to Workspace"}</span>
                <ArrowRight size={17} />
              </button>
            </form>
          )}
        </div>
      </div>
    </div>
  );
}

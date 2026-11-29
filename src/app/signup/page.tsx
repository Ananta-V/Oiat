"use client";

import React, { useState, Suspense } from "react";
import Link from "next/link";
import { useRouter, useSearchParams } from "next/navigation";
import { signInUser } from "@/lib/auth";
import { User, Mail, Lock, Phone, Eye, EyeOff, ArrowRight, AlertCircle, CheckCircle2, Sparkles } from "lucide-react";
import "@/app/auth.css";

function SignupForm() {
  const router = useRouter();
  const searchParams = useSearchParams();
  const redirectTo = searchParams.get("redirect") || "/voucher";

  const [fullName, setFullName] = useState("");
  const [email, setEmail] = useState("");
  const [phone, setPhone] = useState("");
  const [password, setPassword] = useState("");
  const [confirmPassword, setConfirmPassword] = useState("");
  const [showPassword, setShowPassword] = useState(false);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [success, setSuccess] = useState<string | null>(null);

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    setError(null);
    setSuccess(null);

    const trimmedName = fullName.trim();
    const trimmedEmail = email.trim();

    if (!trimmedName) {
      setError("Please tell us your name.");
      return;
    }

    if (!trimmedEmail) {
      setError("Please provide a valid email address.");
      return;
    }

    if (password.length < 6) {
      setError("Password must be at least 6 characters long.");
      return;
    }

    if (password !== confirmPassword) {
      setError("Passwords do not match. Please verify.");
      return;
    }

    setLoading(true);

    try {
      const apiRes = await fetch("/api/auth/signup", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          fullName: trimmedName,
          email: trimmedEmail,
          password,
          phone: phone.trim(),
        }),
      });

      const resData = await apiRes.json();
      if (!apiRes.ok) {
        setError(resData.error || "Unable to create account. Please try again.");
        setLoading(false);
        return;
      }

      // Automatically sign in the user
      const loginRes = await signInUser({ email: trimmedEmail, password });
      if (loginRes.success && loginRes.session) {
        setSuccess("Account created! Redirecting you now...");
        setTimeout(() => {
          router.push(redirectTo);
          router.refresh();
        }, 500);
        return;
      }

      setSuccess(resData.message || "Account created successfully!");
      setTimeout(() => {
        router.push(`/login?signup=success${redirectTo !== "/" ? `&redirect=${encodeURIComponent(redirectTo)}` : ""}`);
      }, 1000);
    } catch (err: unknown) {
      const msg = err instanceof Error ? err.message : "An unexpected error occurred.";
      setError(msg);
      setLoading(false);
    }
  }

  return (
    <div className="auth-card">
      <div className="auth-brand-badge">
        <span>Oi</span>
      </div>

      <h1 className="auth-title">
        Join the <em>Sweet Side</em>
      </h1>
      <p className="auth-subtitle">
        Create an account for personalized chocolate boxes & updates.
        <span className="auth-handwriting">made by hand, for your cravings</span>
      </p>

      {error && (
        <div className="auth-alert-error" role="alert">
          <AlertCircle size={17} style={{ flexShrink: 0, marginTop: 2 }} />
          <span>{error}</span>
        </div>
      )}

      {success && (
        <div className="auth-alert-success" role="status">
          <CheckCircle2 size={17} style={{ flexShrink: 0, marginTop: 2 }} />
          <span>{success}</span>
        </div>
      )}

      <form onSubmit={handleSubmit} className="auth-form" noValidate>
        <div className="auth-field">
          <label className="auth-label" htmlFor="signup-name">
            Full Name
          </label>
          <div className="auth-input-container">
            <span className="auth-input-icon">
              <User size={16} />
            </span>
            <input
              id="signup-name"
              type="text"
              className="auth-input"
              placeholder="Laxmi Devi"
              value={fullName}
              onChange={(e) => setFullName(e.target.value)}
              disabled={loading}
              autoComplete="name"
              required
            />
          </div>
        </div>

        <div className="auth-field">
          <label className="auth-label" htmlFor="signup-email">
            Email Address
          </label>
          <div className="auth-input-container">
            <span className="auth-input-icon">
              <Mail size={16} />
            </span>
            <input
              id="signup-email"
              type="email"
              className="auth-input"
              placeholder="you@chocolatelover.com"
              value={email}
              onChange={(e) => setEmail(e.target.value)}
              disabled={loading}
              autoComplete="email"
              required
            />
          </div>
        </div>

        <div className="auth-field">
          <label className="auth-label" htmlFor="signup-phone">
            Phone / WhatsApp <span className="auth-label-opt">(optional)</span>
          </label>
          <div className="auth-input-container">
            <span className="auth-input-icon">
              <Phone size={16} />
            </span>
            <input
              id="signup-phone"
              type="tel"
              className="auth-input"
              placeholder="+91 98765 43210"
              value={phone}
              onChange={(e) => setPhone(e.target.value)}
              disabled={loading}
              autoComplete="tel"
            />
          </div>
        </div>

        <div className="auth-field">
          <label className="auth-label" htmlFor="signup-password">
            Password <span className="auth-label-opt">(min. 6 characters)</span>
          </label>
          <div className="auth-input-container">
            <span className="auth-input-icon">
              <Lock size={16} />
            </span>
            <input
              id="signup-password"
              type={showPassword ? "text" : "password"}
              className="auth-input"
              placeholder="••••••••"
              value={password}
              onChange={(e) => setPassword(e.target.value)}
              disabled={loading}
              autoComplete="new-password"
              required
            />
            <button
              type="button"
              className="auth-toggle-pwd"
              onClick={() => setShowPassword(!showPassword)}
              aria-label={showPassword ? "Hide password" : "Show password"}
              tabIndex={-1}
            >
              {showPassword ? <EyeOff size={16} /> : <Eye size={16} />}
            </button>
          </div>
        </div>

        <div className="auth-field">
          <label className="auth-label" htmlFor="signup-confirm-password">
            Confirm Password
          </label>
          <div className="auth-input-container">
            <span className="auth-input-icon">
              <Lock size={16} />
            </span>
            <input
              id="signup-confirm-password"
              type={showPassword ? "text" : "password"}
              className="auth-input"
              placeholder="••••••••"
              value={confirmPassword}
              onChange={(e) => setConfirmPassword(e.target.value)}
              disabled={loading}
              autoComplete="new-password"
              required
            />
          </div>
        </div>

        <button type="submit" className="auth-btn-primary" disabled={loading}>
          {loading ? (
            <span className="auth-spinner" />
          ) : (
            <>
              <Sparkles size={16} />
              <span>Create Account</span>
              <ArrowRight size={16} />
            </>
          )}
        </button>
      </form>

      <div className="auth-switch-link">
        <span>Already have an account?</span>
        <Link href={`/login${redirectTo !== "/" ? `?redirect=${encodeURIComponent(redirectTo)}` : ""}`}>
          Sign in
        </Link>
      </div>
    </div>
  );
}

export default function SignupPage() {
  return (
    <div className="auth-page-wrapper">
      <div className="auth-top-nav">
        <Link href="/" className="auth-back-link">
          ← Return to Store
        </Link>
      </div>
      <Suspense fallback={<div className="auth-card" style={{ minHeight: 440 }} />}>
        <SignupForm />
      </Suspense>
    </div>
  );
}

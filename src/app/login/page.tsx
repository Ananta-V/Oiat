"use client";

import React, { useState, Suspense } from "react";
import Link from "next/link";
import { useRouter, useSearchParams } from "next/navigation";
import { signInUser } from "@/lib/auth";
import { Mail, Lock, Eye, EyeOff, ArrowRight, AlertCircle, CheckCircle2 } from "lucide-react";
import "@/app/auth.css";

function LoginForm() {
  const router = useRouter();
  const searchParams = useSearchParams();
  const redirectTo = searchParams.get("redirect") || "/voucher";

  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [showPassword, setShowPassword] = useState(false);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [success, setSuccess] = useState<string | null>(
    searchParams.get("signup") === "success"
      ? "Account created! You can now sign in with your credentials."
      : null,
  );

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    setError(null);
    setSuccess(null);

    if (!email.trim() || !password) {
      setError("Please enter your email and password.");
      return;
    }

    setLoading(true);

    try {
      let res = await signInUser({ email, password });

      if (!res.success) {
        // Fallback to server route which can auto-confirm if email confirmation is pending
        const apiRes = await fetch("/api/auth/login", {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({ email, password }),
        });
        const apiData = await apiRes.json();
        if (apiRes.ok && apiData.session) {
          const { supabase } = await import("@/lib/supabase");
          await supabase.auth.setSession(apiData.session);
          res = { success: true, user: apiData.user, session: apiData.session };
        } else {
          setError(res.error || apiData.error || "Unable to sign in. Please verify your credentials.");
          setLoading(false);
          return;
        }
      }

      setSuccess("Welcome back to OiAI!");
      setTimeout(() => {
        router.push(redirectTo);
        router.refresh();
      }, 700);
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
        Welcome to the <em>Atelier</em>
      </h1>
      <p className="auth-subtitle">
        Sign in to savor your orders and exclusive batches.
        <span className="auth-handwriting">one more bite awaits...</span>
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
          <label className="auth-label" htmlFor="login-email">
            Email Address
          </label>
          <div className="auth-input-container">
            <span className="auth-input-icon">
              <Mail size={16} />
            </span>
            <input
              id="login-email"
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
          <label className="auth-label" htmlFor="login-password">
            Password
          </label>
          <div className="auth-input-container">
            <span className="auth-input-icon">
              <Lock size={16} />
            </span>
            <input
              id="login-password"
              type={showPassword ? "text" : "password"}
              className="auth-input"
              placeholder="••••••••"
              value={password}
              onChange={(e) => setPassword(e.target.value)}
              disabled={loading}
              autoComplete="current-password"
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

        <button type="submit" className="auth-btn-primary" disabled={loading}>
          {loading ? (
            <span className="auth-spinner" />
          ) : (
            <>
              <span>Sign In</span>
              <ArrowRight size={16} />
            </>
          )}
        </button>
      </form>

      <div className="auth-switch-link">
        <span>New to OiAI?</span>
        <Link href={`/signup${redirectTo !== "/" ? `?redirect=${encodeURIComponent(redirectTo)}` : ""}`}>
          Create an account
        </Link>
      </div>
    </div>
  );
}

export default function LoginPage() {
  return (
    <div className="auth-page-wrapper">
      <div className="auth-top-nav">
        <Link href="/" className="auth-back-link">
          ← Return to Store
        </Link>
      </div>
      <Suspense fallback={<div className="auth-card" style={{ minHeight: 360 }} />}>
        <LoginForm />
      </Suspense>
    </div>
  );
}

"use client";

import React, { useEffect, useState, useRef } from "react";
import Link from "next/link";
import { getCurrentUser, signOutUser, onAuthStateChange } from "@/lib/auth";
import type { User } from "@supabase/supabase-js";
import { User as UserIcon, LogOut, ChevronDown } from "lucide-react";
import "@/app/auth.css";

export default function OiAIAuthPill() {
  const [user, setUser] = useState<User | null>(null);
  const [loading, setLoading] = useState(true);
  const [menuOpen, setMenuOpen] = useState(false);
  const menuRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    let mounted = true;

    getCurrentUser().then((currentUser) => {
      if (mounted) {
        setUser(currentUser);
        setLoading(false);
      }
    });

    const sub = onAuthStateChange((updatedUser) => {
      if (mounted) {
        setUser(updatedUser);
        setLoading(false);
      }
    });

    return () => {
      mounted = false;
      sub.unsubscribe();
    };
  }, []);

  // Close menu on click outside
  useEffect(() => {
    function handleClickOutside(event: MouseEvent) {
      if (menuRef.current && !menuRef.current.contains(event.target as Node)) {
        setMenuOpen(false);
      }
    }
    if (menuOpen) {
      document.addEventListener("mousedown", handleClickOutside);
    }
    return () => {
      document.removeEventListener("mousedown", handleClickOutside);
    };
  }, [menuOpen]);

  async function handleSignOut() {
    await signOutUser();
    setUser(null);
    setMenuOpen(false);
  }

  if (loading) {
    return (
      <div
        className="topbar-auth-btn"
        style={{ opacity: 0.5, pointerEvents: "none" }}
        aria-hidden="true"
      >
        <UserIcon size={13} />
        <span>...</span>
      </div>
    );
  }

  if (!user) {
    return (
      <Link
        href="/login"
        className="topbar-auth-btn"
        id="topbar-auth-btn"
        aria-label="Sign in to your account"
      >
        <UserIcon size={13} />
        <span>Sign in</span>
      </Link>
    );
  }

  const fullName = user.user_metadata?.full_name || user.email?.split("@")[0] || "Friend";
  const firstName = fullName.split(" ")[0];
  const initial = firstName.charAt(0).toUpperCase();

  return (
    <div className="auth-menu-container" ref={menuRef}>
      <button
        type="button"
        className="topbar-auth-btn"
        id="topbar-user-menu-btn"
        onClick={() => setMenuOpen(!menuOpen)}
        aria-expanded={menuOpen}
        aria-label={`Account menu for ${fullName}`}
      >
        <span className="topbar-auth-avatar">{initial}</span>
        <span>{firstName}</span>
        <ChevronDown size={12} style={{ opacity: 0.7 }} />
      </button>

      {menuOpen && (
        <div className="auth-dropdown" role="menu">
          <div className="auth-dropdown-user">
            <span className="auth-dropdown-name">{fullName}</span>
            <span className="auth-dropdown-email">{user.email}</span>
          </div>

          <button
            type="button"
            className="auth-dropdown-signout"
            onClick={handleSignOut}
            role="menuitem"
          >
            <LogOut size={13} />
            <span>Sign Out</span>
          </button>
        </div>
      )}
    </div>
  );
}

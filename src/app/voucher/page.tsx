"use client";

import React, { useCallback, useEffect, useRef, useState } from "react";
import Link from "next/link";
import { ArrowLeft, Check, Copy, Download, ShoppingBag, Sparkles } from "lucide-react";
import { supabase } from "@/lib/supabase";
import { saveCouponImageToGallery } from "@/lib/coupon-canvas";
import "@/app/voucher.css";

interface LiveCoupon {
  code: string;
  discountPercent: number;
}

async function copyCodeToClipboard(code: string): Promise<boolean> {
  if (typeof navigator !== "undefined" && navigator.clipboard && window.isSecureContext) {
    try {
      await navigator.clipboard.writeText(code);
      return true;
    } catch {
      // Fall back below
    }
  }
  try {
    const ta = document.createElement("textarea");
    ta.value = code;
    ta.setAttribute("readonly", "");
    ta.style.position = "fixed";
    ta.style.opacity = "0";
    document.body.appendChild(ta);
    ta.select();
    const ok = document.execCommand("copy");
    document.body.removeChild(ta);
    return ok;
  } catch {
    return false;
  }
}

export default function VoucherPage() {
  const [loading, setLoading] = useState(true);
  const [soldOut, setSoldOut] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [coupon, setCoupon] = useState<LiveCoupon | null>(null);
  const [isSwapping, setIsSwapping] = useState(false);
  const [busyAction, setBusyAction] = useState<"copy" | "download" | null>(null);
  const [lastClaimed, setLastClaimed] = useState<{ code: string; action: "copy" | "download" } | null>(null);
  const [reCopied, setReCopied] = useState(false);
  const [feedbackMsg, setFeedbackMsg] = useState<string>("");

  const ticketRef = useRef<HTMLDivElement | null>(null);
  const currentCodeRef = useRef<string | null>(null);
  const claimingRef = useRef<boolean>(false);

  const applyCouponWithSwap = useCallback((next: LiveCoupon | null, isInitial = false) => {
    if (!next) {
      currentCodeRef.current = null;
      setCoupon(null);
      setSoldOut(true);
      return;
    }

    const prevCode = currentCodeRef.current;
    currentCodeRef.current = next.code;
    setSoldOut(false);

    if (!isInitial && prevCode && prevCode !== next.code) {
      setIsSwapping(true);
      setCoupon(next);
      window.setTimeout(() => setIsSwapping(false), 520);
    } else {
      setCoupon(next);
    }
  }, []);

  const fetchLiveAvailable = useCallback(
    async (isInitial = false) => {
      if (claimingRef.current) return;
      try {
        const res = await fetch("/api/coupons/current", { cache: "no-store" });
        const data = await res.json();

        if (data?.soldOut) {
          applyCouponWithSwap(null, isInitial);
          if (isInitial) setLoading(false);
          return;
        }

        if (res.ok && data?.coupon?.code) {
          applyCouponWithSwap(
            {
              code: data.coupon.code,
              discountPercent: data.coupon.discountPercent || 20,
            },
            isInitial
          );
          setError(null);
        } else if (isInitial) {
          setError(data?.error || "Could not load your golden pass right now.");
        }
      } catch {
        if (isInitial) {
          setError("Network hiccup while loading your golden pass. Please refresh.");
        }
      } finally {
        if (isInitial) setLoading(false);
      }
    },
    [applyCouponWithSwap]
  );

  // 1. Initial load + Realtime subscription + fast 2s live sync across concurrent users
  useEffect(() => {
    fetchLiveAvailable(true);

    // Supabase Realtime listener: triggers immediately when another visitor claims a token
    const channel = supabase
      .channel("oiai-live-coupon-pool")
      .on(
        "postgres_changes",
        { event: "UPDATE", schema: "public", table: "products", filter: "id=eq.site_coupons_500" },
        () => {
          fetchLiveAvailable(false);
        }
      )
      .on(
        "postgres_changes",
        { event: "UPDATE", schema: "public", table: "coupon_tokens" },
        () => {
          fetchLiveAvailable(false);
        }
      )
      .subscribe();

    // Lightweight 2s fallback poll so multi-user swaps are instant even if Realtime is disabled
    const intervalId = window.setInterval(() => {
      if (!document.hidden && !claimingRef.current) {
        fetchLiveAvailable(false);
      }
    }, 2000);

    const onVisibility = () => {
      if (!document.hidden) fetchLiveAvailable(false);
    };
    document.addEventListener("visibilitychange", onVisibility);

    return () => {
      window.clearInterval(intervalId);
      document.removeEventListener("visibilitychange", onVisibility);
      try {
        supabase.removeChannel(channel);
      } catch {
        // ignore cleanup error
      }
    };
  }, [fetchLiveAvailable]);

  function handlePointerMove(e: React.PointerEvent<HTMLDivElement>) {
    if (e.pointerType !== "mouse" || !ticketRef.current) return;
    if (window.matchMedia("(prefers-reduced-motion: reduce)").matches) return;
    const rect = ticketRef.current.getBoundingClientRect();
    const x = (e.clientX - rect.left) / rect.width - 0.5;
    const y = (e.clientY - rect.top) / rect.height - 0.5;
    ticketRef.current.style.transform = `rotateY(${x * 8}deg) rotateX(${-y * 6}deg)`;
  }

  function handlePointerLeave() {
    if (!ticketRef.current) return;
    ticketRef.current.style.transform = "rotateY(0deg) rotateX(0deg)";
  }

  async function claimAndPerform(action: "copy" | "download") {
    if (!coupon || claimingRef.current) return;
    claimingRef.current = true;
    setBusyAction(action);
    setFeedbackMsg("");

    try {
      const res = await fetch("/api/coupons/claim", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ code: coupon.code, action }),
      });
      const data = await res.json();

      if (data?.soldOut || !res.ok || !data?.claimedCoupon?.code) {
        if (data?.soldOut) {
          applyCouponWithSwap(null);
        } else {
          setFeedbackMsg(data?.error || "Could not reserve this token right now. Please try again.");
        }
        return;
      }

      const claimedCode: string = data.claimedCoupon.code;
      const discountPercent: number = data.claimedCoupon.discountPercent || 20;

      // Save the user's claimed token locally for convenience (e.g. reference)
      try {
        localStorage.setItem(
          "oiai_last_claimed_coupon",
          JSON.stringify({ code: claimedCode, discountPercent, action })
        );
      } catch {
        // ignore
      }

      setLastClaimed({ code: claimedCode, action });

      if (action === "copy") {
        const copiedOk = await copyCodeToClipboard(claimedCode);
        setFeedbackMsg(
          copiedOk
            ? `Copied ${claimedCode}! Enter it in your bag for 20% OFF.`
            : `Your token is ${claimedCode} — tap copy below to paste in your bag.`
        );
      } else {
        const outcome = await saveCouponImageToGallery({
          code: claimedCode,
          discountPercent,
        });
        setFeedbackMsg(
          outcome === "shared"
            ? `Pass ${claimedCode} ready — tap 'Save Image' to save to Photos.`
            : `Saved ${claimedCode} to your Downloads / Gallery!`
        );
      }

      // Immediately replace the on-screen card with the next fresh token
      if (data.nextCoupon?.code) {
        applyCouponWithSwap({
          code: data.nextCoupon.code,
          discountPercent: data.nextCoupon.discountPercent || 20,
        });
      } else {
        applyCouponWithSwap(null);
      }
    } catch {
      setFeedbackMsg("Something went wrong. Please try again.");
    } finally {
      claimingRef.current = false;
      setBusyAction(null);
    }
  }

  async function handleReCopyLast() {
    if (!lastClaimed) return;
    const ok = await copyCodeToClipboard(lastClaimed.code);
    if (ok) {
      setReCopied(true);
      setFeedbackMsg(`Copied ${lastClaimed.code}! Paste it in your bag for 20% OFF.`);
      window.setTimeout(() => setReCopied(false), 2200);
    }
  }

  return (
    <main className="coupon-stage">
      <div className="coupon-stage-glow" aria-hidden="true" />

      <div className="coupon-shell">
        <nav className="coupon-topbar" aria-label="Voucher navigation">
          <Link href="/" className="coupon-nav-link">
            <ArrowLeft size={15} />
            <span>Store</span>
          </Link>

          <Link href="/?openCart=true" className="coupon-nav-link coupon-nav-bag">
            <ShoppingBag size={15} />
            <span>Open Bag</span>
          </Link>
        </nav>

        <header className="coupon-header">
          <h1 className="coupon-heading">
            Your Golden <em>Chocolate Pass</em>
          </h1>
          <p className="coupon-subheading">
            Download this pass to your gallery or copy the code straight into your bag for a flat 20% off.
          </p>
        </header>

        {loading ? (
          <section className="coupon-state-card" aria-busy="true">
            <div className="coupon-spinner" />
            <h2 className="coupon-state-title">Unwrapping your pass…</h2>
            <p className="coupon-state-desc">
              Preparing a fresh chocolate coupon pass just for you.
            </p>
          </section>
        ) : soldOut ? (
          <section className="coupon-state-card">
            <Sparkles size={28} color="#ddb778" />
            <h2 className="coupon-state-title">All Golden Passes Claimed</h2>
            <p className="coupon-state-desc">
              Every golden pass from this batch has been claimed. Our handmade chocolates are still fresh and waiting in the store.
            </p>
            <Link href="/" className="coupon-btn-primary" style={{ textDecoration: "none", marginTop: 8 }}>
              <ShoppingBag size={16} />
              <span>Browse Chocolates</span>
            </Link>
          </section>
        ) : error || !coupon ? (
          <section className="coupon-state-card">
            <h2 className="coupon-state-title">One Second…</h2>
            <p className="coupon-state-desc">{error || "We could not load your pass right now."}</p>
            <button
              type="button"
              className="coupon-btn-primary"
              onClick={() => window.location.reload()}
              style={{ marginTop: 8 }}
            >
              Try Again
            </button>
          </section>
        ) : (
          <>
            <div
              className="coupon-ticket-perspective"
              onPointerMove={handlePointerMove}
              onPointerLeave={handlePointerLeave}
            >
              <article
                className={`coupon-ticket ${isSwapping ? "is-swapping" : ""}`}
                ref={ticketRef}
                aria-label={`OiAI 20% OFF Coupon ${coupon.code}`}
              >
                <div className="coupon-ticket-sheen" aria-hidden="true" />

                <div className="coupon-ticket-frame">
                  <div className="coupon-ticket-upper">
                    <div className="coupon-ticket-meta">
                      <div className="coupon-brand-lock">
                        <span className="coupon-seal" aria-hidden="true">OiAI</span>
                        <div className="coupon-brand-text">
                          <strong>OOPS! I ATE IT.</strong>
                          <span>HANDMADE CHOCOLATES</span>
                        </div>
                      </div>

                      <span className="coupon-serial-pill">GOLDEN PASS</span>
                    </div>

                    <div className="coupon-offer-hero">
                      <div className="coupon-offer-value">{coupon.discountPercent}% OFF</div>
                      <div className="coupon-offer-rule" aria-hidden="true" />
                      <p className="coupon-offer-title">Flat 20% off your chocolate order</p>
                      <p className="coupon-offer-fine">No minimum order · Small-batch in Hyderabad</p>
                      <div className="coupon-signature">made with love by Laxmi ♥</div>
                    </div>
                  </div>

                  <div className="coupon-tear-seam" aria-hidden="true">
                    <span className="coupon-notch coupon-notch-left" />
                    <div className="coupon-tear-line" />
                    <span className="coupon-notch coupon-notch-right" />
                  </div>

                  <div className="coupon-ticket-stub">
                    <span className="coupon-code-label">YOUR UNIQUE COUPON CODE</span>

                    <div className="coupon-code-plaque">
                      <span className="coupon-code-value" id="coupon-code-display">
                        {coupon.code}
                      </span>
                      <button
                        type="button"
                        className="coupon-inline-copy"
                        onClick={() => claimAndPerform("copy")}
                        disabled={busyAction !== null}
                        aria-label={`Copy coupon code ${coupon.code}`}
                      >
                        <Copy size={14} />
                        <span>{busyAction === "copy" ? "…" : "Copy"}</span>
                      </button>
                    </div>

                    <p className="coupon-stub-hint">
                      Enter this code in your bag to apply a straight 20% discount.
                    </p>
                  </div>
                </div>
              </article>
            </div>

            <div className="coupon-actions">
              <div className="coupon-btn-row">
                <button
                  type="button"
                  id="download-coupon-btn"
                  className="coupon-btn-primary"
                  onClick={() => claimAndPerform("download")}
                  disabled={busyAction !== null}
                >
                  <Download size={17} />
                  <span>{busyAction === "download" ? "Saving Pass…" : "Download to Gallery"}</span>
                </button>

                <button
                  type="button"
                  id="copy-coupon-btn"
                  className="coupon-btn-secondary"
                  onClick={() => claimAndPerform("copy")}
                  disabled={busyAction !== null}
                >
                  <Copy size={16} />
                  <span>{busyAction === "copy" ? "Copying…" : "Copy Code"}</span>
                </button>
              </div>

              {lastClaimed && (
                <div className="coupon-claimed-tray" id="coupon-claimed-tray">
                  <div className="coupon-claimed-tray-info">
                    <span className="coupon-claimed-tray-label">
                      {lastClaimed.action === "download" ? "SAVED TO GALLERY" : "YOUR COPIED TOKEN"}
                    </span>
                    <strong className="coupon-claimed-tray-code" id="last-claimed-code">
                      {lastClaimed.code}
                    </strong>
                  </div>
                  <button
                    type="button"
                    className={`coupon-inline-copy ${reCopied ? "is-copied" : ""}`}
                    onClick={handleReCopyLast}
                  >
                    {reCopied ? <Check size={13} /> : <Copy size={13} />}
                    <span>{reCopied ? "Copied" : "Copy again"}</span>
                  </button>
                </div>
              )}

              <Link href="/?openCart=true" className="coupon-shop-cta">
                <ShoppingBag size={15} />
                <span>Go to Bag &amp; Enter Code</span>
              </Link>
            </div>

            <div className="coupon-feedback-note" role="status" aria-live="polite">
              {feedbackMsg}
            </div>
          </>
        )}
      </div>
    </main>
  );
}

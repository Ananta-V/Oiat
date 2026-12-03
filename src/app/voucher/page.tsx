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
  status?: "available" | "claimed" | "redeemed";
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
  const [ownedByMe, setOwnedByMe] = useState(false);
  const [isSwapping, setIsSwapping] = useState(false);
  const [busyAction, setBusyAction] = useState<"copy" | "download" | null>(null);
  const [copiedFlash, setCopiedFlash] = useState(false);
  const [downloadedFlash, setDownloadedFlash] = useState(false);
  const [feedbackMsg, setFeedbackMsg] = useState<string>("");

  const ticketRef = useRef<HTMLDivElement | null>(null);
  const currentCodeRef = useRef<string | null>(null);
  const ownedByMeRef = useRef<boolean>(false);
  const claimingRef = useRef<boolean>(false);

  const applyCouponState = useCallback(
    (next: LiveCoupon | null, isOwned: boolean, isInitial = false) => {
      if (!next) {
        currentCodeRef.current = null;
        ownedByMeRef.current = false;
        setOwnedByMe(false);
        setCoupon(null);
        setSoldOut(true);
        return;
      }

      const prevCode = currentCodeRef.current;
      currentCodeRef.current = next.code;
      ownedByMeRef.current = isOwned;
      setOwnedByMe(isOwned);
      setSoldOut(false);

      if (!isInitial && prevCode && prevCode !== next.code) {
        setIsSwapping(true);
        setCoupon(next);
        window.setTimeout(() => setIsSwapping(false), 520);
      } else {
        setCoupon(next);
      }
    },
    []
  );

  const fetchLiveCoupon = useCallback(
    async (isInitial = false) => {
      // Once this user has claimed their own coupon, NEVER swap it away on background polls
      if (claimingRef.current || (!isInitial && ownedByMeRef.current)) return;

      try {
        const res = await fetch("/api/coupons/current", {
          cache: "no-store",
          credentials: "same-origin",
        });
        const data = await res.json();

        // Guard again after async fetch in case a claim started/completed while this poll was in flight
        if (claimingRef.current || (!isInitial && ownedByMeRef.current)) return;

        if (data?.soldOut) {
          applyCouponState(null, false, isInitial);
          if (isInitial) setLoading(false);
          return;
        }

        if (res.ok && data?.coupon?.code) {
          applyCouponState(
            {
              code: data.coupon.code,
              discountPercent: data.coupon.discountPercent || 20,
              status: data.coupon.status,
            },
            Boolean(data.ownedByMe),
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
    [applyCouponState]
  );

  // Initial load + Realtime subscription + fast 2s sync ONLY while this visitor hasn't claimed yet
  useEffect(() => {
    fetchLiveCoupon(true);

    const channel = supabase
      .channel("oiai-live-coupon-pool")
      .on(
        "postgres_changes",
        { event: "UPDATE", schema: "public", table: "products", filter: "id=eq.site_coupons_500" },
        () => {
          if (!ownedByMeRef.current) fetchLiveCoupon(false);
        }
      )
      .on(
        "postgres_changes",
        { event: "UPDATE", schema: "public", table: "coupon_tokens" },
        () => {
          if (!ownedByMeRef.current) fetchLiveCoupon(false);
        }
      )
      .subscribe();

    const intervalId = window.setInterval(() => {
      if (!document.hidden && !claimingRef.current && !ownedByMeRef.current) {
        fetchLiveCoupon(false);
      }
    }, 2000);

    const onVisibility = () => {
      if (!document.hidden && !ownedByMeRef.current) fetchLiveCoupon(false);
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
  }, [fetchLiveCoupon]);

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
    const requestedCode = currentCodeRef.current || coupon?.code;
    if (!requestedCode || claimingRef.current) return;
    claimingRef.current = true;
    setBusyAction(action);
    setFeedbackMsg("");

    try {
      // Always confirm with the server before copying or generating the PNG.
      // Idempotent for the same visitor (returns their exact locked code without burning another token),
      // and guarantees the downloaded PNG ALWAYS matches the live authoritative token in Supabase.
      const res = await fetch("/api/coupons/claim", {
        method: "POST",
        cache: "no-store",
        headers: { "Content-Type": "application/json" },
        credentials: "same-origin",
        body: JSON.stringify({ code: requestedCode, action }),
      });
      const data = await res.json();

      if (data?.soldOut || !res.ok || !data?.claimedCoupon?.code) {
        if (data?.soldOut) {
          applyCouponState(null, false);
        } else {
          setFeedbackMsg(data?.error || "Could not reserve this token right now. Please try again.");
        }
        return;
      }

      const finalCode: string = data.claimedCoupon.code;
      const finalDiscount: number = data.claimedCoupon.discountPercent || 20;
      const wasReplaced: boolean = Boolean(data.wasReplaced);

      // Lock the card onto THIS user's authoritative claimed token BEFORE copying or generating PNG
      applyCouponState(
        {
          code: finalCode,
          discountPercent: finalDiscount,
          status: data.claimedCoupon.status || "claimed",
        },
        true
      );

      if (action === "copy") {
        const copiedOk = await copyCodeToClipboard(finalCode);
        setCopiedFlash(true);
        window.setTimeout(() => setCopiedFlash(false), 2400);
        setFeedbackMsg(
          copiedOk
            ? wasReplaced
              ? `That pass was just taken — copied your fresh pass ${finalCode}!`
              : `Copied ${finalCode}! Enter it in your bag for 20% OFF.`
            : `Your token is ${finalCode} — select and copy to paste in your bag.`
        );
      } else {
        const outcome = await saveCouponImageToGallery({
          code: finalCode,
          discountPercent: finalDiscount,
        });
        setDownloadedFlash(true);
        window.setTimeout(() => setDownloadedFlash(false), 2600);
        setFeedbackMsg(
          outcome === "shared"
            ? `Pass ${finalCode} ready — tap 'Save Image' to save to Photos.`
            : wasReplaced
            ? `That pass was just taken — saved your fresh pass ${finalCode} to Gallery!`
            : `Saved ${finalCode} to your Downloads / Gallery!`
        );
      }
    } catch {
      setFeedbackMsg("Something went wrong. Please try again.");
    } finally {
      claimingRef.current = false;
      setBusyAction(null);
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

                      <span className="coupon-serial-pill">
                        {ownedByMe ? "YOUR PASS" : "GOLDEN PASS"}
                      </span>
                    </div>

                    <div className="coupon-offer-hero">
                      <div className="coupon-offer-value">{coupon.discountPercent}% OFF</div>
                      <div className="coupon-offer-rule" aria-hidden="true" />
                      <p className="coupon-offer-title">Flat 20% off your chocolate order</p>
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
                        className={`coupon-inline-copy ${copiedFlash ? "is-copied" : ""}`}
                        onClick={() => claimAndPerform("copy")}
                        disabled={busyAction !== null}
                        aria-label={`Copy coupon code ${coupon.code}`}
                      >
                        {copiedFlash ? <Check size={14} /> : <Copy size={14} />}
                        <span>{busyAction === "copy" ? "…" : copiedFlash ? "Copied" : "Copy"}</span>
                      </button>
                    </div>

                    {coupon.status === "redeemed" ? (
                      <div className="coupon-redeemed-banner">
                        This coupon pass has already been redeemed.
                      </div>
                    ) : (
                      <p className="coupon-stub-hint">
                        Enter this code in your bag to apply a straight 20% discount.
                      </p>
                    )}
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
                  {downloadedFlash ? <Check size={17} /> : <Download size={17} />}
                  <span>
                    {busyAction === "download"
                      ? "Saving Pass…"
                      : downloadedFlash
                      ? "Saved to Gallery"
                      : "Download to Gallery"}
                  </span>
                </button>

                <button
                  type="button"
                  id="copy-coupon-btn"
                  className={`coupon-btn-secondary ${copiedFlash ? "is-copied" : ""}`}
                  onClick={() => claimAndPerform("copy")}
                  disabled={busyAction !== null}
                >
                  {copiedFlash ? <Check size={16} /> : <Copy size={16} />}
                  <span>
                    {busyAction === "copy"
                      ? "Copying…"
                      : copiedFlash
                      ? "Copied!"
                      : "Copy Code"}
                  </span>
                </button>
              </div>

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

"use client";

import React, { useEffect, useRef, useState } from "react";
import Link from "next/link";
import { ArrowLeft, Check, Copy, Download, ShoppingBag, Sparkles } from "lucide-react";
import { formatCouponSerial, TOTAL_COUPONS } from "@/lib/coupons-500";
import { saveCouponImageToGallery } from "@/lib/coupon-canvas";
import "@/app/voucher.css";

interface IssuedCoupon {
  serial: number;
  code: string;
  discountPercent: number;
  status?: "available" | "claimed" | "redeemed";
  claimedAt?: string;
}

const STORAGE_KEY = "oiai_my_coupon";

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
  const [coupon, setCoupon] = useState<IssuedCoupon | null>(null);
  const [remaining, setRemaining] = useState<number | null>(null);
  const [copied, setCopied] = useState(false);
  const [downloading, setDownloading] = useState(false);
  const [feedbackMsg, setFeedbackMsg] = useState<string>("");

  const ticketRef = useRef<HTMLDivElement | null>(null);

  useEffect(() => {
    let mounted = true;

    async function claimOrLoadToken() {
      let existingCode: string | undefined;
      try {
        const stored = localStorage.getItem(STORAGE_KEY);
        if (stored) {
          const parsed = JSON.parse(stored);
          if (parsed?.code && typeof parsed.code === "string") {
            existingCode = parsed.code;
          }
        }
      } catch {
        // Ignore corrupt localStorage
      }

      try {
        const res = await fetch("/api/coupons/issue", {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify(existingCode ? { existingCode } : {}),
        });
        const data = await res.json();
        if (!mounted) return;

        if (data?.soldOut) {
          setSoldOut(true);
          setRemaining(0);
          setLoading(false);
          return;
        }

        if (!res.ok || !data?.coupon) {
          setError(data?.error || "Could not unlock your coupon pass right now.");
          setLoading(false);
          return;
        }

        const issued: IssuedCoupon = {
          serial: data.coupon.serial,
          code: data.coupon.code,
          discountPercent: data.coupon.discountPercent || 20,
          status: data.coupon.status,
          claimedAt: data.coupon.claimedAt,
        };

        setCoupon(issued);
        setRemaining(typeof data.remaining === "number" ? data.remaining : null);
        try {
          localStorage.setItem(STORAGE_KEY, JSON.stringify(issued));
        } catch {
          // Ignore storage quota errors
        }
        setLoading(false);
      } catch {
        if (!mounted) return;
        setError("Network hiccup while issuing your golden pass. Please refresh.");
        setLoading(false);
      }
    }

    claimOrLoadToken();

    return () => {
      mounted = false;
    };
  }, []);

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

  async function handleCopy() {
    if (!coupon) return;
    const ok = await copyCodeToClipboard(coupon.code);
    if (ok) {
      setCopied(true);
      setFeedbackMsg(`Code ${coupon.code} copied — paste it in your bag for 20% OFF.`);
      window.setTimeout(() => setCopied(false), 2400);
    } else {
      setFeedbackMsg(`Select and copy your code: ${coupon.code}`);
    }
  }

  async function handleDownload() {
    if (!coupon || downloading) return;
    setDownloading(true);
    setFeedbackMsg("");
    try {
      const outcome = await saveCouponImageToGallery({
        code: coupon.code,
        serial: coupon.serial,
        discountPercent: coupon.discountPercent,
      });
      setFeedbackMsg(
        outcome === "shared"
          ? "Tap 'Save Image' to keep your golden pass in Photos."
          : "Golden coupon saved to your Downloads / Gallery."
      );
    } catch {
      setFeedbackMsg("Could not export the image right now. You can screenshot or copy the code above.");
    } finally {
      setDownloading(false);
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
            Save this numbered coupon to your gallery or copy the code straight into your bag for 20% off.
          </p>
        </header>

        {loading ? (
          <section className="coupon-state-card" aria-busy="true">
            <div className="coupon-spinner" />
            <h2 className="coupon-state-title">Unwrapping your pass…</h2>
            <p className="coupon-state-desc">
              Reserving a unique numbered token from our 500 small-batch chocolate coupons.
            </p>
          </section>
        ) : soldOut ? (
          <section className="coupon-state-card">
            <Sparkles size={28} color="#ddb778" />
            <h2 className="coupon-state-title">All 500 Passes Claimed</h2>
            <p className="coupon-state-desc">
              Every single golden pass from this batch has found a home. Our handmade chocolates are still fresh and waiting in the store.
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
              <article className="coupon-ticket" ref={ticketRef} aria-label={`OiAI 20% OFF Coupon ${coupon.code}`}>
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
                        TOKEN #{formatCouponSerial(coupon.serial)} / {TOTAL_COUPONS}
                      </span>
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
                        className={`coupon-inline-copy ${copied ? "is-copied" : ""}`}
                        onClick={handleCopy}
                        aria-label={`Copy coupon code ${coupon.code}`}
                      >
                        {copied ? <Check size={14} /> : <Copy size={14} />}
                        <span>{copied ? "Copied" : "Copy"}</span>
                      </button>
                    </div>

                    {coupon.status === "redeemed" ? (
                      <div className="coupon-redeemed-banner">
                        This coupon pass has already been marked redeemed.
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
                  onClick={handleDownload}
                  disabled={downloading}
                >
                  <Download size={17} />
                  <span>{downloading ? "Saving Pass…" : "Download to Gallery"}</span>
                </button>

                <button
                  type="button"
                  id="copy-coupon-btn"
                  className={`coupon-btn-secondary ${copied ? "is-copied" : ""}`}
                  onClick={handleCopy}
                >
                  {copied ? <Check size={16} /> : <Copy size={16} />}
                  <span>{copied ? "Copied!" : "Copy Code"}</span>
                </button>
              </div>

              <Link href="/?openCart=true" className="coupon-shop-cta">
                <ShoppingBag size={15} />
                <span>Go to Bag & Enter Code</span>
              </Link>
            </div>

            <div className="coupon-feedback-note" role="status" aria-live="polite">
              {feedbackMsg}
            </div>

            {remaining !== null && (
              <div className="coupon-pool-meta">
                <span className="coupon-pool-dot" aria-hidden="true" />
                <span>
                  {remaining} of {TOTAL_COUPONS} golden passes remaining
                </span>
              </div>
            )}
          </>
        )}
      </div>
    </main>
  );
}

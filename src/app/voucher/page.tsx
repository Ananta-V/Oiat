"use client";

import React, { useEffect, useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { getCurrentUser } from "@/lib/auth";
import { DEFAULT_VOUCHERS, type Voucher } from "@/lib/vouchers";
import { ShoppingBag, ArrowLeft, Check, Sparkles, CheckCheck } from "lucide-react";
import "@/app/voucher.css";

export default function VoucherPage() {
  const router = useRouter();
  const [authChecking, setAuthChecking] = useState(true);
  const [currentUser, setCurrentUser] = useState<{ email?: string; user_metadata?: { full_name?: string } } | null>(null);
  const [vouchers, setVouchers] = useState<Voucher[]>(DEFAULT_VOUCHERS);
  const [claimedCodes, setClaimedCodes] = useState<string[]>([]);
  const [selectedVoucher, setSelectedVoucher] = useState<Voucher | null>(null);

  // 1. Auth Gate: Redirect to /signup?redirect=/voucher if not signed in
  useEffect(() => {
    let mounted = true;

    async function checkAuth() {
      const user = await getCurrentUser();
      if (!mounted) return;

      if (!user) {
        router.push("/signup?redirect=/voucher");
        return;
      }

      setCurrentUser(user);
      setAuthChecking(false);
    }

    checkAuth();

    return () => {
      mounted = false;
    };
  }, [router]);

  // 2. Load vouchers from API and load persisted claimed/selected vouchers
  useEffect(() => {
    if (authChecking) return;

    // Load active vouchers from API
    fetch("/api/vouchers")
      .then((res) => (res.ok ? res.json() : null))
      .then((data) => {
        if (data && Array.isArray(data.vouchers)) {
          setVouchers(data.vouchers);
          // If the previously selected voucher is no longer in available vouchers, clear it
          const storedV = localStorage.getItem("oiai_voucher");
          if (storedV) {
            try {
              const parsedV = JSON.parse(storedV);
              if (parsedV?.code && !data.vouchers.some((v: Voucher) => v.code === parsedV.code)) {
                setSelectedVoucher(null);
                localStorage.removeItem("oiai_voucher");
              }
            } catch {
              // ignore
            }
          }
        }
      })
      .catch(() => {
        // network error
      });

    // Load claimed voucher codes from localStorage
    try {
      const storedClaimed = localStorage.getItem("oiai_claimed_vouchers");
      if (storedClaimed) {
        const parsed = JSON.parse(storedClaimed);
        if (Array.isArray(parsed)) {
          setClaimedCodes(parsed);
        }
      }
    } catch {
      // ignore
    }

    // Check localStorage for previously selected voucher
    try {
      const stored = localStorage.getItem("oiai_voucher");
      if (stored) {
        const parsed = JSON.parse(stored) as Voucher;
        setSelectedVoucher(parsed);
      }
    } catch {
      // ignore
    }
  }, [authChecking]);

  // Handle claiming / unclaiming individual voucher
  function handleToggleClaim(voucher: Voucher, e?: React.MouseEvent) {
    if (e) e.stopPropagation();

    const code = voucher.code;
    const isClaimed = claimedCodes.includes(code);

    let nextClaimed: string[];
    if (isClaimed) {
      nextClaimed = claimedCodes.filter((c) => c !== code);
      // If we unclaimed the currently selected voucher, clear it
      if (selectedVoucher?.code === code) {
        setSelectedVoucher(null);
        localStorage.removeItem("oiai_voucher");
      }
    } else {
      nextClaimed = [...claimedCodes, code];
      // Auto-select if none selected yet
      if (!selectedVoucher) {
        setSelectedVoucher(voucher);
        localStorage.setItem("oiai_voucher", JSON.stringify(voucher));
      }
    }

    setClaimedCodes(nextClaimed);
    localStorage.setItem("oiai_claimed_vouchers", JSON.stringify(nextClaimed));
    window.dispatchEvent(new Event("oiai_voucher_updated"));

    // Sync claim to backend for Admin Scratch-Off panel
    if (!isClaimed && currentUser?.email) {
      fetch("/api/vouchers/claims", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          customerEmail: currentUser.email,
          customerName: currentUser.user_metadata?.full_name || currentUser.email.split("@")[0],
          voucherCode: voucher.code,
          discountSummary:
            voucher.discountType === "percentage"
              ? `${voucher.discountValue}% OFF (Min order ₹${voucher.minOrderAmount})`
              : `₹${voucher.discountValue} OFF (Min order ₹${voucher.minOrderAmount})`,
        }),
      }).catch(() => {});
    }
  }

  // Handle "Claim All"
  function handleClaimAll() {
    const allActiveCodes = vouchers.filter((v) => v.isActive).map((v) => v.code);
    setClaimedCodes(allActiveCodes);
    localStorage.setItem("oiai_claimed_vouchers", JSON.stringify(allActiveCodes));

    // Sync all claims to backend
    if (currentUser?.email) {
      vouchers
        .filter((v) => v.isActive)
        .forEach((v) => {
          fetch("/api/vouchers/claims", {
            method: "POST",
            headers: { "Content-Type": "application/json" },
            body: JSON.stringify({
              customerEmail: currentUser.email,
              customerName: currentUser.user_metadata?.full_name || currentUser.email?.split("@")[0],
              voucherCode: v.code,
              discountSummary:
                v.discountType === "percentage"
                  ? `${v.discountValue}% OFF (Min order ₹${v.minOrderAmount})`
                  : `₹${v.discountValue} OFF (Min order ₹${v.minOrderAmount})`,
            }),
          }).catch(() => {});
        });
    }

    // If none selected, select the first active voucher
    if (!selectedVoucher && vouchers.length > 0) {
      const first = vouchers.find((v) => v.isActive) || vouchers[0] || null;
      if (first) {
        setSelectedVoucher(first);
        localStorage.setItem("oiai_voucher", JSON.stringify(first));
      }
    }

    window.dispatchEvent(new Event("oiai_voucher_updated"));
  }

  // Handle selecting voucher as active for cart
  function handleSelectVoucher(voucher: Voucher) {
    // If not claimed yet, claim it automatically
    if (!claimedCodes.includes(voucher.code)) {
      const nextClaimed = [...claimedCodes, voucher.code];
      setClaimedCodes(nextClaimed);
      localStorage.setItem("oiai_claimed_vouchers", JSON.stringify(nextClaimed));
    }

    if (selectedVoucher?.code === voucher.code) {
      // Deselect
      setSelectedVoucher(null);
      localStorage.removeItem("oiai_voucher");
    } else {
      // Select
      setSelectedVoucher(voucher);
      localStorage.setItem("oiai_voucher", JSON.stringify(voucher));
    }

    window.dispatchEvent(new Event("oiai_voucher_updated"));
  }

  // Handle "OK" - Continue to Store / Bag
  function handleContinueToStore() {
    // Make sure claimed vouchers are persisted
    localStorage.setItem("oiai_claimed_vouchers", JSON.stringify(claimedCodes));
    if (selectedVoucher) {
      localStorage.setItem("oiai_voucher", JSON.stringify(selectedVoucher));
    }
    window.dispatchEvent(new Event("oiai_voucher_updated"));
    router.push("/?openCart=true");
  }

  if (authChecking) {
    return (
      <div className="voucher-page">
        <div className="voucher-loading">
          <div className="voucher-spinner" />
          <span>Verifying your sweet account...</span>
        </div>
      </div>
    );
  }

  const activeVouchers = vouchers.filter((v) => v.isActive);
  const availableCount = activeVouchers.length;
  const allClaimed = activeVouchers.length > 0 && activeVouchers.every((v) => claimedCodes.includes(v.code));

  return (
    <div className="voucher-page">
      <div className="voucher-container">
        {/* Navigation Bar */}
        <div className="voucher-top-nav">
          <Link href="/" className="voucher-back-link">
            <ArrowLeft size={16} />
            <span>Store</span>
          </Link>

          <Link href="/?openCart=true" className="voucher-back-link" style={{ color: "#dfc58b" }}>
            <ShoppingBag size={15} />
            <span>Bag</span>
          </Link>
        </div>

        {/* Main Title */}
        <h1 className="voucher-main-title">
          <span>Choose your chocolates</span>
          <span>🍫</span>
        </h1>

        {/* Summary Card */}
        <div className="voucher-summary-card">
          <div className="voucher-summary-header-row">
            <h2 className="voucher-summary-title">Your available vouchers</h2>
            <button
              type="button"
              className={`voucher-claim-all-btn ${allClaimed ? "is-all-claimed" : ""}`}
              onClick={handleClaimAll}
            >
              {allClaimed ? (
                <>
                  <CheckCheck size={14} />
                  <span>All Claimed</span>
                </>
              ) : (
                <>
                  <Sparkles size={14} />
                  <span>Claim All</span>
                </>
              )}
            </button>
          </div>

          <div className="voucher-summary-row">
            <span className="voucher-summary-label">Available vouchers</span>
            <span className="voucher-summary-count">{availableCount}</span>
          </div>
          <p className="voucher-summary-desc">You can select one voucher for this order.</p>
        </div>

        {/* Section Title */}
        <div className="voucher-section-header">
          <h2 className="voucher-section-title">Select a voucher</h2>
          {claimedCodes.length > 0 && (
            <span className="voucher-claimed-counter">
              {claimedCodes.length} of {availableCount} claimed
            </span>
          )}
        </div>

        {/* Voucher Cards List */}
        <div className="voucher-list">
          {activeVouchers.length === 0 ? (
            <div style={{ textAlign: "center", padding: "40px 16px", color: "#ad9a89", background: "rgba(255,255,255,0.03)", borderRadius: 16 }}>
              <p style={{ margin: "0 0 8px", fontSize: 16, color: "#f6f0e6", fontWeight: 600 }}>No vouchers available right now</p>
              <p style={{ margin: 0, fontSize: 13 }}>Check back soon for fresh seasonal offers and surprise discounts ♥</p>
            </div>
          ) : (
            activeVouchers.map((voucher) => {
            const isSelected = selectedVoucher?.code === voucher.code;
            const isClaimed = claimedCodes.includes(voucher.code);
            const isPercentage = voucher.discountType === "percentage";

            return (
              <div
                key={voucher.id || voucher.code}
                className={`voucher-card ${isSelected ? "is-selected" : ""}`}
                onClick={() => handleSelectVoucher(voucher)}
                role="button"
                tabIndex={0}
                aria-pressed={isSelected}
                onKeyDown={(e) => {
                  if (e.key === "Enter" || e.key === " ") {
                    e.preventDefault();
                    handleSelectVoucher(voucher);
                  }
                }}
              >
                <div className="voucher-card-top">
                  <span className="voucher-code">{voucher.code}</span>
                  <div style={{ display: "flex", gap: "6px", alignItems: "center" }}>
                    {isClaimed && (
                      <span className="voucher-badge-claimed">
                        <Check size={10} /> Claimed
                      </span>
                    )}
                    <span className="voucher-badge-available">Available</span>
                  </div>
                </div>

                <div
                  className={`voucher-discount-text ${
                    isPercentage ? "voucher-discount-green" : "voucher-discount-white"
                  }`}
                >
                  {isPercentage ? `${voucher.discountValue}% OFF` : `₹${voucher.discountValue} OFF`}
                </div>

                <div className="voucher-terms">
                  Minimum order ₹{voucher.minOrderAmount}
                  {voucher.maxDiscount ? ` · Maximum discount ₹${voucher.maxDiscount}` : ""}
                </div>

                <div className="voucher-card-actions">
                  <button
                    type="button"
                    className={`voucher-action-btn ${isSelected ? "btn-selected" : "btn-select"}`}
                    onClick={(e) => {
                      e.stopPropagation();
                      handleSelectVoucher(voucher);
                    }}
                  >
                    {isSelected ? (
                      <span style={{ display: "inline-flex", alignItems: "center", gap: 4 }}>
                        <Check size={12} /> Selected
                      </span>
                    ) : (
                      "Select"
                    )}
                  </button>

                  <button
                    type="button"
                    className={`voucher-individual-claim-btn ${isClaimed ? "is-claimed" : ""}`}
                    onClick={(e) => handleToggleClaim(voucher, e)}
                  >
                    {isClaimed ? "Claimed ✓" : "Claim"}
                  </button>
                </div>
              </div>
            );
          })
          )}
        </div>

        {/* Primary OK Action: Return to Store & Open Bag */}
        <div className="voucher-bottom-actions">
          <button
            type="button"
            className="voucher-cta-primary voucher-ok-btn"
            onClick={handleContinueToStore}
          >
            <CheckCheck size={18} />
            <span>
              {selectedVoucher
                ? `OK, Use ${selectedVoucher.code} & Continue to Store`
                : "OK, Continue to Store"}
            </span>
          </button>

          <Link href="/?openCart=true" className="voucher-cta-secondary">
            <ShoppingBag size={15} />
            <span>Open Chocolate Bag</span>
          </Link>
        </div>
      </div>
    </div>
  );
}

import React from "react";

export default function OiAICartDrawer() {
  return (
    <aside className={"cart-drawer"} id={"cart-drawer"} aria-label={"Your chocolate bag"} aria-hidden={"true"}>
      {/* ================= VIEW 1: MAIN BAG VIEW ================= */}
      <div className={"cart-view-panel cart-view-main"} id={"cart-view-main"}>
        <div className={"drawer-heading"}>
          <div>
            <span className={"drawer-kicker"}>THE GOODIES YOU FOUND</span>
            <h2>Your little <em>bag.</em></h2>
          </div>
          <button className={"close-button"} id={"cart-close"} aria-label={"Close bag"}>×</button>
        </div>

        {/* TOP VOUCHER BUTTON (Replaces delivery meter per user request) */}
        <div className={"cart-top-voucher-container"} id={"cart-top-voucher-container"}>
          <button type={"button"} className={"cart-top-voucher-btn"} id={"cart-top-voucher-open-btn"}>
            <div className={"cart-top-voucher-left"}>
              <span className={"cart-top-voucher-icon"}>🎟️</span>
              <div className={"cart-top-voucher-text"}>
                <strong id={"cart-top-voucher-title"}>Apply Voucher</strong>
                <span id={"cart-top-voucher-subtitle"}>Select from your claimed vouchers for discounts ♥</span>
              </div>
            </div>
            <span className={"cart-top-voucher-badge"} id={"cart-top-voucher-badge"}>
              Vouchers <b>→</b>
            </span>
          </button>
        </div>

        {/* Hidden preservation elements for shipping queries */}
        <div style={{ display: "none" }} aria-hidden={"true"}>
          <span id={"shipping-amount"}></span>
          <span id={"shipping-progress"}></span>
          <span id={"shipping-message"}></span>
        </div>

        <div className={"cart-items"} id={"cart-items"}></div>

        <div className={"cart-empty"} id={"cart-empty"}>
          <span>♡</span>
          <h3>It's a little empty in here.</h3>
          <p>Let's fix that. Chocolate has a way of making things better.</p>
          <button type={"button"} className={"button button-ink"} id={"keep-shopping"}>Find the good stuff <b>↗</b></button>
        </div>

        <div className={"cart-footer"}>
          {/* COMPACT VOUCHER ROW TRIGGER (Takes user to Vouchers subview) */}
          <div className={"cart-voucher-section"} id={"cart-voucher-section"}>
            <button type={"button"} className={"cart-voucher-trigger-btn"} id={"cart-voucher-open-btn"}>
              <div className={"cart-voucher-trigger-left"}>
                <span className={"cart-voucher-trigger-icon"}>🎟️</span>
                <div className={"cart-voucher-trigger-text"}>
                  <strong id={"cart-voucher-applied-title"}>Apply Voucher</strong>
                  <span className={"cart-voucher-trigger-note"}>
                    Select a voucher to get discounts on your order ♥
                  </span>
                </div>
              </div>
              <span className={"cart-voucher-trigger-badge"} id={"cart-voucher-trigger-badge"}>
                Vouchers <b>→</b>
              </span>
            </button>
          </div>

          <div className={"subtotal-line"}>
            <span>THE SUBTOTAL</span>
            <strong id={"cart-subtotal"}>₹0</strong>
          </div>

          <div className={"voucher-discount-line"} id={"cart-voucher-discount-row"} style={{ display: "none" }}>
            <span>VOUCHER DISCOUNT</span>
            <strong id={"cart-voucher-discount"}>-₹0</strong>
          </div>

          <div className={"total-line"} id={"cart-total-line"} style={{ display: "none" }}>
            <span>TOTAL PAYABLE</span>
            <strong id={"cart-total"}>₹0</strong>
          </div>

          <p>Delivery and any final bits are worked out at checkout.</p>
          <button type={"button"} className={"button button-ink checkout-button"} id={"checkout-button"}>
            <span>Checkout on WhatsApp</span><b>↗</b>
          </button>
          <button type={"button"} className={"continue-link"} id={"continue-shopping"}>Nope, I need another look</button>
          <small className={"demo-note"}>Handmade in Hyderabad · Orders confirmed on WhatsApp</small>
        </div>
      </div>

      {/* ================= VIEW 2: VOUCHERS VIEW (MATCHING USER WIREFRAME) ================= */}
      <div className={"cart-view-panel cart-view-vouchers"} id={"cart-view-vouchers"} style={{ display: "none" }}>
        {/* Top bar matching user's wireframe drawing: 'back' on left, 'vouchers' on right */}
        <div className={"cart-vouchers-topbar"}>
          <button type={"button"} className={"cart-vouchers-back-btn"} id={"cart-vouchers-back-btn"}>
            <span aria-hidden={"true"}>←</span>
            <span>back</span>
          </button>
          <div className={"cart-vouchers-top-pill"}>
            <span>vouchers</span>
          </div>
        </div>

        {/* Center rounded modal card */}
        <div className={"cart-vouchers-modal-body"}>
          <div className={"cart-vouchers-card"}>
            <div className={"cart-vouchers-summary-head"}>
              <div>
                <h3 className={"cart-vouchers-summary-title"}>Your available vouchers</h3>
                <p className={"cart-vouchers-summary-desc"}>You can select one voucher for this order.</p>
              </div>
              <span className={"cart-vouchers-badge-count"} id={"cart-vouchers-count"}>2</span>
            </div>

            <div className={"cart-vouchers-list-title"}>Select a voucher</div>
            <div className={"cart-vouchers-list"} id={"cart-vouchers-list"}></div>

            <div className={"cart-vouchers-footer"}>
              <a href={"/voucher"} className={"cart-vouchers-more-link"}>
                <span>🎟️</span>
                <span>Claim more vouchers</span>
                <b>↗</b>
              </a>
              <button
                type={"button"}
                className={"cart-voucher-clear-btn"}
                id={"cart-voucher-remove"}
                style={{ display: "none" }}
              >
                Clear voucher ×
              </button>
            </div>
          </div>

          {/* Action to return to main bag view with calculation */}
          <button type={"button"} className={"cart-vouchers-done-btn"} id={"cart-vouchers-done-btn"}>
            <span>← Back to Bag with Selection</span>
          </button>
        </div>
      </div>
    </aside>
  );
}

import React from "react";

export default function OiAICartDrawer() {
  return (
    <aside className={"cart-drawer"} id={"cart-drawer"} aria-label={"Your chocolate bag"} aria-hidden={"true"}>
      <div className={"cart-view-panel cart-view-main"} id={"cart-view-main"}>
        <div className={"drawer-heading"}>
          <div>
            <span className={"drawer-kicker"}>THE GOODIES YOU FOUND</span>
            <h2>Your little <em>bag.</em></h2>
          </div>
          <button className={"close-button"} id={"cart-close"} aria-label={"Close bag"}>×</button>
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
          {/* Simple Straight 20% Coupon Input */}
          <div className={"cart-coupon-box"} id={"cart-coupon-box"}>
            <label htmlFor={"cart-coupon-input"} className={"cart-coupon-label"}>
              COUPON CODE (20% OFF)
            </label>
            <div className={"cart-coupon-input-row"} id={"cart-coupon-input-row"}>
              <input
                type={"text"}
                id={"cart-coupon-input"}
                className={"cart-coupon-input"}
                placeholder={"Enter coupon code"}
                autoComplete={"off"}
                spellCheck={false}
              />
              <button type={"button"} className={"cart-coupon-apply-btn"} id={"cart-coupon-apply"}>
                Apply
              </button>
            </div>
            <div className={"cart-coupon-applied"} id={"cart-coupon-applied"} style={{ display: "none" }}>
              <span className={"cart-coupon-applied-text"} id={"cart-coupon-applied-text"}></span>
              <button type={"button"} className={"cart-coupon-remove-btn"} id={"cart-coupon-remove"}>
                Remove
              </button>
            </div>
            <div className={"cart-coupon-msg"} id={"cart-coupon-msg"} role={"status"} aria-live={"polite"}></div>
          </div>

          <div className={"subtotal-line"}>
            <span>THE SUBTOTAL</span>
            <strong id={"cart-subtotal"}>₹0</strong>
          </div>

          <div className={"voucher-discount-line"} id={"cart-voucher-discount-row"} style={{ display: "none" }}>
            <span>COUPON DISCOUNT (20%)</span>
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
    </aside>
  );
}

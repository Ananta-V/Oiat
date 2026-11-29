import React from "react";

export default function OiAIMobileBottomBar() {
  return (
    <div className={"mobile-bottom-bar"} aria-label={"Quick actions"}>
      <a href={"#shop"}><span>♡</span> Browse</a>
      <a href={"/voucher"} className={"mobile-voucher-cta"} aria-label={"Claim vouchers"}>
        <span>🎟️</span> Vouchers
      </a>
      <button className={"mobile-cart-cta"} type={"button"} id={"mobile-cart-open"} aria-label={"Open chocolate bag"}>
        <span>🛍️</span> Bag <span className={"mobile-cart-badge"} id={"mobile-cart-count"}>0</span>
      </button>
      <button className={"mobile-story-cta"} type={"button"} data-feedback-open={"Your OiAI story"}><span>♥</span> Story</button>
    </div>
  );
}

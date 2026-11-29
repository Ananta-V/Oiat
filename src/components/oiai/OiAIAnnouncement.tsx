import React from "react";

export default function OiAIAnnouncement() {
  return (
    <div className={"announcement-bar"}>
      <span className={"announcement-star"} aria-hidden={"true"}>✳</span>
      <a
        className={"announcement-order-cta"}
        href={"https://wa.me/916303648554?text=Hi%20Laxmi!%20I'd%20love%20to%20order%20some%20fresh%20homemade%20chocolates%20from%20OiAI."}
        target={"_blank"}
        rel={"noopener noreferrer"}
        aria-label={"Order Now via WhatsApp"}
      >
        <span className={"announcement-badge"}>FRESH BATCH TODAY</span>
        <span className={"announcement-prompt"}>ORDER NOW ON WHATSAPP</span>
      </a>
      <span className={"announcement-heart"} aria-hidden={"true"}>♥</span>
    </div>
  );
}

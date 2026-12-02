import { formatCouponSerial, TOTAL_COUPONS } from "@/lib/coupons-500";

export interface CouponCardRenderData {
  code: string;
  serial: number;
  discountPercent: number;
}

function drawRoundedRect(
  ctx: CanvasRenderingContext2D,
  x: number,
  y: number,
  w: number,
  h: number,
  r: number
) {
  ctx.beginPath();
  ctx.moveTo(x + r, y);
  ctx.lineTo(x + w - r, y);
  ctx.quadraticCurveTo(x + w, y, x + w, y + r);
  ctx.lineTo(x + w, y + h - r);
  ctx.quadraticCurveTo(x + w, y + h, x + w - r, y + h);
  ctx.lineTo(x + r, y + h);
  ctx.quadraticCurveTo(x, y + h, x, y + h - r);
  ctx.lineTo(x, y + r);
  ctx.quadraticCurveTo(x, y, x + r, y);
  ctx.closePath();
}

/**
 * Draws a gallery-ready 1080x1520 luxury chocolate coupon PNG onto an offscreen canvas.
 */
export async function renderCouponPngBlob(data: CouponCardRenderData): Promise<Blob> {
  if (typeof document !== "undefined" && "fonts" in document) {
    try {
      await document.fonts.ready;
    } catch {
      // Proceed with fallback fonts if font loading throws
    }
  }

  const W = 1080;
  const H = 1520;
  const canvas = document.createElement("canvas");
  canvas.width = W;
  canvas.height = H;
  const ctx = canvas.getContext("2d");
  if (!ctx) throw new Error("Canvas context unavailable");

  // 1. Deep velvet cacao background
  const bgGrad = ctx.createRadialGradient(W * 0.5, H * 0.24, 60, W * 0.5, H * 0.5, H * 0.78);
  bgGrad.addColorStop(0, "#35170c");
  bgGrad.addColorStop(0.5, "#1a0a05");
  bgGrad.addColorStop(1, "#0d0503");
  ctx.fillStyle = bgGrad;
  ctx.fillRect(0, 0, W, H);

  // Subtle ambient golden dust specks
  for (let i = 0; i < 65; i++) {
    const px = ((i * 197 + 83) % W);
    const py = ((i * 313 + 127) % H);
    const pr = 1.2 + (i % 3) * 0.9;
    ctx.beginPath();
    ctx.fillStyle = `rgba(227, 191, 128, ${0.06 + (i % 5) * 0.03})`;
    ctx.arc(px, py, pr, 0, Math.PI * 2);
    ctx.fill();
  }

  // 2. Main ticket geometry
  const cardX = 92;
  const cardY = 128;
  const cardW = W - cardX * 2; // 896
  const cardH = H - 256; // 1264
  const notchY = cardY + 835;
  const notchR = 34;

  // Soft elevation shadow
  ctx.save();
  ctx.shadowColor = "rgba(0, 0, 0, 0.65)";
  ctx.shadowBlur = 70;
  ctx.shadowOffsetY = 34;
  drawRoundedRect(ctx, cardX, cardY, cardW, cardH, 40);
  ctx.fillStyle = "#1d0c06";
  ctx.fill();
  ctx.restore();

  // Ticket body fill with warm sheen
  ctx.save();
  drawRoundedRect(ctx, cardX, cardY, cardW, cardH, 40);
  ctx.clip();

  const cardGrad = ctx.createLinearGradient(cardX, cardY, cardX + cardW, cardY + cardH);
  cardGrad.addColorStop(0, "#2f150a");
  cardGrad.addColorStop(0.45, "#190a05");
  cardGrad.addColorStop(1, "#271108");
  ctx.fillStyle = cardGrad;
  ctx.fillRect(cardX, cardY, cardW, cardH);

  // Soft diagonal spotlight highlight
  const sheen = ctx.createLinearGradient(cardX, cardY, cardX + cardW * 0.85, cardY + cardH * 0.65);
  sheen.addColorStop(0, "rgba(243, 217, 164, 0.13)");
  sheen.addColorStop(0.45, "rgba(243, 217, 164, 0.02)");
  sheen.addColorStop(1, "rgba(243, 217, 164, 0.08)");
  ctx.fillStyle = sheen;
  ctx.fillRect(cardX, cardY, cardW, cardH);

  // Subtle decorative inner gold hairline frames
  drawRoundedRect(ctx, cardX + 26, cardY + 26, cardW - 52, cardH - 52, 26);
  ctx.strokeStyle = "rgba(221, 183, 120, 0.48)";
  ctx.lineWidth = 2.5;
  ctx.stroke();

  drawRoundedRect(ctx, cardX + 38, cardY + 38, cardW - 76, cardH - 76, 18);
  ctx.strokeStyle = "rgba(221, 183, 120, 0.18)";
  ctx.lineWidth = 1.5;
  ctx.stroke();

  // Subtle darker lower stub tint
  ctx.fillStyle = "rgba(10, 4, 2, 0.34)";
  ctx.fillRect(cardX, notchY, cardW, cardY + cardH - notchY);

  ctx.restore();

  // Outer card crisp gold edge
  drawRoundedRect(ctx, cardX, cardY, cardW, cardH, 40);
  ctx.strokeStyle = "rgba(221, 183, 120, 0.55)";
  ctx.lineWidth = 2;
  ctx.stroke();

  // 3. Semicircular ticket notches on left & right at tear seam
  const drawNotch = (cx: number) => {
    ctx.save();
    ctx.beginPath();
    ctx.arc(cx, notchY, notchR, 0, Math.PI * 2);
    ctx.fillStyle = "#120704";
    ctx.fill();
    ctx.strokeStyle = "rgba(221, 183, 120, 0.45)";
    ctx.lineWidth = 2;
    ctx.stroke();
    ctx.restore();
  };
  drawNotch(cardX);
  drawNotch(cardX + cardW);

  // Perforated dashed tear line
  ctx.save();
  ctx.beginPath();
  ctx.setLineDash([12, 12]);
  ctx.moveTo(cardX + notchR + 18, notchY);
  ctx.lineTo(cardX + cardW - notchR - 18, notchY);
  ctx.strokeStyle = "rgba(221, 183, 120, 0.42)";
  ctx.lineWidth = 2.5;
  ctx.stroke();
  ctx.restore();

  // 4. Top header inside ticket: OiAI brand + Edition Serial
  const serialText = `TOKEN #${formatCouponSerial(data.serial)} / ${TOTAL_COUPONS}`;

  // Monogram seal on left
  ctx.save();
  ctx.beginPath();
  ctx.arc(cardX + 104, cardY + 114, 38, 0, Math.PI * 2);
  ctx.fillStyle = "rgba(221, 183, 120, 0.12)";
  ctx.fill();
  ctx.strokeStyle = "rgba(221, 183, 120, 0.65)";
  ctx.lineWidth = 2;
  ctx.stroke();

  ctx.fillStyle = "#f7e4bc";
  ctx.font = '700 26px "Cormorant Garamond", Georgia, serif';
  ctx.textAlign = "center";
  ctx.textBaseline = "middle";
  ctx.fillText("OiAI", cardX + 104, cardY + 116);
  ctx.restore();

  ctx.save();
  ctx.textAlign = "left";
  ctx.fillStyle = "#f7e4bc";
  ctx.font = '700 22px "Manrope", system-ui, sans-serif';
  ctx.fillText("OOPS! I ATE IT.", cardX + 160, cardY + 104);
  ctx.fillStyle = "rgba(221, 183, 120, 0.78)";
  ctx.font = '600 15px "Manrope", system-ui, sans-serif';
  ctx.fillText("HANDMADE CHOCOLATES", cardX + 160, cardY + 132);
  ctx.restore();

  // Serial pill on right
  ctx.save();
  const pillW = 248;
  const pillH = 44;
  const pillX = cardX + cardW - pillW - 64;
  const pillY = cardY + 92;
  drawRoundedRect(ctx, pillX, pillY, pillW, pillH, 22);
  ctx.fillStyle = "rgba(221, 183, 120, 0.14)";
  ctx.fill();
  ctx.strokeStyle = "rgba(221, 183, 120, 0.5)";
  ctx.lineWidth = 1.5;
  ctx.stroke();

  ctx.fillStyle = "#f3d9a4";
  ctx.font = '700 17px "Manrope", system-ui, sans-serif';
  ctx.textAlign = "center";
  ctx.textBaseline = "middle";
  ctx.fillText(serialText, pillX + pillW / 2, pillY + pillH / 2 + 1);
  ctx.restore();

  // Thin ornamental divider under header
  ctx.save();
  ctx.beginPath();
  ctx.moveTo(cardX + 68, cardY + 188);
  ctx.lineTo(cardX + cardW - 68, cardY + 188);
  ctx.strokeStyle = "rgba(221, 183, 120, 0.22)";
  ctx.lineWidth = 1.5;
  ctx.stroke();
  ctx.restore();

  // 5. Centerpiece Hero: 20% OFF
  ctx.save();
  ctx.textAlign = "center";
  ctx.textBaseline = "alphabetic";

  ctx.fillStyle = "rgba(221, 183, 120, 0.85)";
  ctx.font = '700 22px "Manrope", system-ui, sans-serif';
  ctx.fillText("GOLDEN ATELIER PASS", W / 2, cardY + 290);

  ctx.fillStyle = "#fbf0d4";
  ctx.font = 'italic 700 174px "Cormorant Garamond", Georgia, serif';
  ctx.fillText(`${data.discountPercent}% OFF`, W / 2, cardY + 478);

  // Ornamental gold rule
  ctx.beginPath();
  ctx.moveTo(W / 2 - 120, cardY + 528);
  ctx.lineTo(W / 2 + 120, cardY + 528);
  ctx.strokeStyle = "rgba(221, 183, 120, 0.5)";
  ctx.lineWidth = 2;
  ctx.stroke();

  ctx.fillStyle = "#f2e2c6";
  ctx.font = '600 32px "Manrope", system-ui, sans-serif';
  ctx.fillText("Flat 20% off your chocolate order", W / 2, cardY + 602);

  ctx.fillStyle = "rgba(221, 183, 120, 0.8)";
  ctx.font = '500 23px "Manrope", system-ui, sans-serif';
  ctx.fillText("No minimum order  ·  Small-batch handmade in Hyderabad", W / 2, cardY + 654);

  // Handwritten note
  ctx.fillStyle = "#ddb778";
  ctx.font = '600 40px "Caveat", cursive, Georgia, serif';
  ctx.fillText("made with love by Laxmi ♥", W / 2, cardY + 752);
  ctx.restore();

  // 6. Lower Stub: Coupon Code Plaque
  ctx.save();
  ctx.textAlign = "center";
  ctx.fillStyle = "rgba(221, 183, 120, 0.85)";
  ctx.font = '700 20px "Manrope", system-ui, sans-serif';
  ctx.fillText("YOUR PERSONAL COUPON CODE", W / 2, notchY + 86);

  const plaqueW = 620;
  const plaqueH = 128;
  const plaqueX = (W - plaqueW) / 2;
  const plaqueY = notchY + 114;

  drawRoundedRect(ctx, plaqueX, plaqueY, plaqueW, plaqueH, 24);
  ctx.fillStyle = "rgba(12, 5, 3, 0.78)";
  ctx.fill();
  ctx.strokeStyle = "rgba(221, 183, 120, 0.72)";
  ctx.lineWidth = 2.5;
  ctx.stroke();

  ctx.fillStyle = "#fbf3e2";
  ctx.font = '800 58px "Manrope", ui-monospace, monospace';
  ctx.textBaseline = "middle";
  ctx.fillText(data.code, W / 2, plaqueY + plaqueH / 2 + 2);

  ctx.fillStyle = "rgba(242, 226, 198, 0.78)";
  ctx.font = '500 22px "Manrope", system-ui, sans-serif';
  ctx.textBaseline = "alphabetic";
  ctx.fillText("Enter this code in your OiAI bag for an instant 20% discount", W / 2, plaqueY + plaqueH + 64);

  ctx.fillStyle = "rgba(221, 183, 120, 0.55)";
  ctx.font = '700 16px "Manrope", system-ui, sans-serif';
  ctx.fillText("OIAI CHOCOLATES  ·  HYDERABAD  ·  LIMITED 500 EDITION", W / 2, cardY + cardH - 58);
  ctx.restore();

  return new Promise<Blob>((resolve, reject) => {
    canvas.toBlob((blob) => {
      if (blob) resolve(blob);
      else reject(new Error("Failed to export coupon image"));
    }, "image/png");
  });
}

/**
 * Triggers the most gallery-friendly save mechanism across iOS, Android, and Desktop.
 */
export async function saveCouponImageToGallery(data: CouponCardRenderData): Promise<"shared" | "downloaded"> {
  const blob = await renderCouponPngBlob(data);
  const fileName = `OiAI-20-OFF-${data.code}.png`;

  // On iOS / iPadOS, native Web Share with file lets users tap "Save Image" straight into Photos
  const isIOS =
    typeof navigator !== "undefined" &&
    (/iPad|iPhone|iPod/.test(navigator.userAgent) ||
      (navigator.platform === "MacIntel" && navigator.maxTouchPoints > 1));

  if (isIOS && typeof navigator !== "undefined" && typeof navigator.share === "function") {
    try {
      const file = new File([blob], fileName, { type: "image/png" });
      if (!navigator.canShare || navigator.canShare({ files: [file] })) {
        await navigator.share({
          files: [file],
          title: `OiAI 20% OFF Coupon (${data.code})`,
          text: `My OiAI handmade chocolates 20% OFF coupon: ${data.code}`,
        });
        return "shared";
      }
    } catch (err) {
      // If user dismissed share sheet, fall through or respect abort
      if (err instanceof DOMException && err.name === "AbortError") {
        return "shared";
      }
    }
  }

  // On Android & Desktop, direct PNG download saves cleanly into Downloads / Gallery
  const url = URL.createObjectURL(blob);
  const link = document.createElement("a");
  link.href = url;
  link.download = fileName;
  link.rel = "noopener";
  document.body.appendChild(link);
  link.click();
  document.body.removeChild(link);
  window.setTimeout(() => URL.revokeObjectURL(url), 4000);
  return "downloaded";
}

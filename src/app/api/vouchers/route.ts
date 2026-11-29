import { NextResponse } from "next/server";
import { calculateVoucherDiscount } from "@/lib/vouchers";
import { getVouchersStore } from "@/lib/vouchers-server";

export const runtime = "nodejs";

export async function GET() {
  try {
    const store = await getVouchersStore();

    // Live counts
    const countMap = new Map<string, number>();
    for (const c of store.claims) {
      const code = c.voucherCode.toUpperCase();
      countMap.set(code, (countMap.get(code) || 0) + 1);
    }

    // A voucher goes off after its maxClaims limit is reached (e.g. 30 people) or if inactive
    const availableVouchers = store.vouchers.filter((v) => {
      if (!v.isActive) return false;
      const count = countMap.get(v.code.toUpperCase()) ?? v.claimsCount ?? 0;
      if (v.maxClaims && count >= v.maxClaims) {
        return false; // Automatically goes off!
      }
      return true;
    }).map((v) => ({
      ...v,
      claimsCount: countMap.get(v.code.toUpperCase()) ?? 0,
    }));

    return NextResponse.json({ vouchers: availableVouchers });
  } catch (err) {
    console.error("[GET /api/vouchers] Error:", err);
    return NextResponse.json({ vouchers: [] });
  }
}

export async function POST(request: Request) {
  try {
    const body = await request.json();
    const code = typeof body.code === "string" ? body.code.trim().toUpperCase() : "";
    const customerEmail = typeof body.customerEmail === "string" ? body.customerEmail.trim().toLowerCase() : "";
    const cartTotal = typeof body.cartTotal === "number" ? body.cartTotal : 0;

    if (!code) {
      return NextResponse.json({ valid: false, message: "Please provide a voucher code." }, { status: 400 });
    }

    const store = await getVouchersStore();
    const voucher = store.vouchers.find((v) => v.code.toUpperCase() === code && v.isActive);

    if (!voucher) {
      return NextResponse.json({ valid: false, message: "Invalid or expired voucher code." }, { status: 404 });
    }

    // Attach live claim count
    const claims = store.claims;
    const count = claims.filter((c) => c.voucherCode.toUpperCase() === code).length;
    voucher.claimsCount = count;

    // Check if this specific customer's voucher claim was scratched off / redeemed
    if (customerEmail) {
      const userClaim = claims.find(
        (c) =>
          c.customerEmail.toLowerCase() === customerEmail &&
          c.voucherCode.toUpperCase() === code
      );
      if (userClaim && userClaim.status === "scratched") {
        return NextResponse.json({
          valid: false,
          message: `${voucher.code} has been redeemed & scratched off for ${customerEmail} and cannot be used again.`,
        }, { status: 400 });
      }
    }

    // Check if max claims reached
    if (voucher.maxClaims && count >= voucher.maxClaims) {
      return NextResponse.json({
        valid: false,
        message: `${voucher.code} has reached its limit (${voucher.maxClaims} claims) and is no longer available.`,
      }, { status: 400 });
    }

    const result = calculateVoucherDiscount(voucher, cartTotal);
    if (!result.eligible) {
      return NextResponse.json({
        valid: false,
        message: result.message || `Minimum order of ₹${voucher.minOrderAmount} required for ${voucher.code}.`,
        voucher,
      }, { status: 400 });
    }

    return NextResponse.json({
      valid: true,
      discount: result.discount,
      voucher,
      message: `${voucher.code} applied successfully!`,
    });
  } catch (error) {
    console.error("[POST /api/vouchers] Error:", error);
    return NextResponse.json({ valid: false, message: "Failed to validate voucher." }, { status: 500 });
  }
}

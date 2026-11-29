import { NextResponse } from "next/server";
import { getSupabaseAdmin } from "@/lib/supabase";
import {
  type ClaimedVoucher,
  getMemoryClaims,
  setMemoryClaims,
  getMemoryVouchers,
  setMemoryVouchers,
} from "@/lib/vouchers";

export const runtime = "nodejs";

export async function GET(request: Request) {
  try {
    const { searchParams } = new URL(request.url);
    const email = searchParams.get("email");
    const claims = getMemoryClaims();

    if (email) {
      const filtered = claims.filter(
        (c) => c.customerEmail.toLowerCase() === email.trim().toLowerCase()
      );
      return NextResponse.json({ claims: filtered });
    }

    return NextResponse.json({ claims });
  } catch (err) {
    console.error("[GET /api/vouchers/claims] Error:", err);
    return NextResponse.json({ claims: getMemoryClaims() });
  }
}

export async function POST(request: Request) {
  try {
    const body = await request.json();
    const customerEmail = typeof body.customerEmail === "string" ? body.customerEmail.trim().toLowerCase() : "";
    const customerName = typeof body.customerName === "string" ? body.customerName.trim() : "Chocolate Lover";
    const voucherCode = typeof body.voucherCode === "string" ? body.voucherCode.trim().toUpperCase() : "";
    const discountSummary = typeof body.discountSummary === "string" ? body.discountSummary.trim() : "";

    if (!customerEmail || !voucherCode) {
      return NextResponse.json(
        { error: "customerEmail and voucherCode are required." },
        { status: 400 }
      );
    }

    const currentClaims = getMemoryClaims();
    const existing = currentClaims.find(
      (c) =>
        c.customerEmail.toLowerCase() === customerEmail.toLowerCase() &&
        c.voucherCode.toUpperCase() === voucherCode.toUpperCase()
    );

    if (existing) {
      if (existing.status === "scratched") {
        return NextResponse.json(
          { error: `This voucher has already been redeemed and scratched off for ${customerEmail}. It cannot be used again.` },
          { status: 400 }
        );
      }
      return NextResponse.json({ success: true, claim: existing, alreadyClaimed: true });
    }

    // Check claim count against voucher limit
    const matchingClaims = currentClaims.filter(
      (c) => c.voucherCode.toUpperCase() === voucherCode.toUpperCase()
    );

    const voucher = getMemoryVouchers().find(
      (v) => v.code.toUpperCase() === voucherCode.toUpperCase()
    );

    if (voucher?.maxClaims && matchingClaims.length >= voucher.maxClaims) {
      return NextResponse.json(
        { error: `This voucher has reached its claim limit (${voucher.maxClaims} people) and is no longer available.` },
        { status: 400 }
      );
    }

    const newClaim: ClaimedVoucher = {
      id: `claim-${Date.now()}-${Math.random().toString(36).substring(2, 6)}`,
      customerName: customerName || "Customer",
      customerEmail,
      voucherCode,
      discountSummary: discountSummary || "Handcrafted Voucher",
      claimedAt: new Date().toISOString(),
      status: "active",
    };

    setMemoryClaims([newClaim, ...currentClaims]);

    // Update claimsCount on memory voucher
    if (voucher) {
      const updatedVouchers = getMemoryVouchers().map((v) => {
        if (v.code.toUpperCase() === voucherCode.toUpperCase()) {
          return { ...v, claimsCount: matchingClaims.length + 1 };
        }
        return v;
      });
      setMemoryVouchers(updatedVouchers);
    }

    // Attempt Supabase insert if table exists
    try {
      const supabase = getSupabaseAdmin();
      await supabase.from("voucher_claims").insert({
        id: newClaim.id,
        customer_name: newClaim.customerName,
        customer_email: newClaim.customerEmail,
        voucher_code: newClaim.voucherCode,
        discount_summary: newClaim.discountSummary,
        claimed_at: newClaim.claimedAt,
        status: newClaim.status,
      });
    } catch {
      // Memory fallback
    }

    return NextResponse.json({ success: true, claim: newClaim }, { status: 201 });
  } catch (err) {
    console.error("[POST /api/vouchers/claims] Error:", err);
    return NextResponse.json({ error: "Failed to record voucher claim." }, { status: 500 });
  }
}

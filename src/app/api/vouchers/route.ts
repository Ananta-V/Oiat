import { NextResponse } from "next/server";
import { getSupabaseAdmin } from "@/lib/supabase";
import {
  calculateVoucherDiscount,
  type Voucher,
  getMemoryVouchers,
  getMemoryClaims,
} from "@/lib/vouchers";

export const runtime = "nodejs";

export async function GET() {
  // Count live claims per voucher
  const claims = getMemoryClaims();
  const countMap = new Map<string, number>();
  for (const c of claims) {
    const code = c.voucherCode.toUpperCase();
    countMap.set(code, (countMap.get(code) || 0) + 1);
  }

  try {
    const supabase = getSupabaseAdmin();
    const { data, error } = await supabase
      .from("vouchers")
      .select("*")
      .eq("is_active", true)
      .order("created_at", { ascending: false });

    let vouchers: Voucher[] = [];

    if (!error && data && data.length > 0) {
      vouchers = data.map((v) => ({
        id: v.id,
        code: v.code,
        discountType: v.discount_type,
        discountValue: v.discount_value,
        minOrderAmount: v.min_order_amount,
        maxDiscount: v.max_discount,
        maxClaims: v.max_claims ?? 30,
        claimsCount: countMap.get(v.code.toUpperCase()) ?? v.claims_count ?? 0,
        description: v.description,
        isActive: v.is_active,
        usageCount: v.usage_count,
        createdAt: v.created_at,
        updatedAt: v.updated_at,
      }));
    } else {
      vouchers = getMemoryVouchers().map((v) => ({
        ...v,
        claimsCount: countMap.get(v.code.toUpperCase()) ?? v.claimsCount ?? 0,
      }));
    }

    // A voucher goes off after its maxClaims limit is reached (e.g. 30 people)
    const availableVouchers = vouchers.filter((v) => {
      if (!v.isActive) return false;
      const count = countMap.get(v.code.toUpperCase()) ?? v.claimsCount ?? 0;
      if (v.maxClaims && count >= v.maxClaims) {
        return false; // Automatically goes off!
      }
      return true;
    });

    return NextResponse.json({ vouchers: availableVouchers });
  } catch {
    const available = getMemoryVouchers()
      .map((v) => ({
        ...v,
        claimsCount: countMap.get(v.code.toUpperCase()) ?? v.claimsCount ?? 0,
      }))
      .filter((v) => {
        if (!v.isActive) return false;
        const count = countMap.get(v.code.toUpperCase()) ?? v.claimsCount ?? 0;
        return !v.maxClaims || count < v.maxClaims;
      });

    return NextResponse.json({ vouchers: available });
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

    let voucher: Voucher | undefined;

    try {
      const supabase = getSupabaseAdmin();
      const { data, error } = await supabase
        .from("vouchers")
        .select("*")
        .ilike("code", code)
        .eq("is_active", true)
        .single();

      if (!error && data) {
        voucher = {
          id: data.id,
          code: data.code,
          discountType: data.discount_type,
          discountValue: data.discount_value,
          minOrderAmount: data.min_order_amount,
          maxDiscount: data.max_discount,
          maxClaims: data.max_claims ?? 30,
          description: data.description,
          isActive: data.is_active,
          usageCount: data.usage_count,
        };
      }
    } catch {
      // Fallback to memory
    }

    if (!voucher) {
      voucher = getMemoryVouchers().find((v) => v.code.toUpperCase() === code && v.isActive);
    }

    if (!voucher) {
      return NextResponse.json({ valid: false, message: "Invalid or expired voucher code." }, { status: 404 });
    }

    // Attach live claim count
    const claims = getMemoryClaims();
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

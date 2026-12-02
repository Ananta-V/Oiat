import { NextResponse } from "next/server";
import { getCouponsState, issueCouponToken } from "@/lib/coupons-server";
import { TOTAL_COUPONS } from "@/lib/coupons-500";

export const runtime = "nodejs";

export async function GET() {
  try {
    const state = await getCouponsState();
    const claimedCount = Object.keys(state.records).length;
    return NextResponse.json({
      total: TOTAL_COUPONS,
      claimedCount,
      remaining: Math.max(0, TOTAL_COUPONS - claimedCount),
    });
  } catch (err) {
    console.error("[GET /api/coupons/issue] Error:", err);
    return NextResponse.json({
      total: TOTAL_COUPONS,
      claimedCount: 0,
      remaining: TOTAL_COUPONS,
    });
  }
}

export async function POST(request: Request) {
  try {
    let existingCode: string | undefined;
    try {
      const body = await request.json();
      if (typeof body?.existingCode === "string" && body.existingCode.trim()) {
        existingCode = body.existingCode.trim().toUpperCase();
      }
    } catch {
      // Empty body is valid for first-time visitors
    }

    const result = await issueCouponToken(existingCode);
    return NextResponse.json(result, { status: result.soldOut ? 410 : 200 });
  } catch (err) {
    console.error("[POST /api/coupons/issue] Error:", err);
    return NextResponse.json(
      { error: "Unable to issue your coupon token right now. Please try again." },
      { status: 500 }
    );
  }
}

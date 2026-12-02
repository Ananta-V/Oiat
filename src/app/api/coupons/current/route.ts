import { NextResponse } from "next/server";
import { getCurrentAvailableCoupon } from "@/lib/coupons-server";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

export async function GET() {
  try {
    const result = await getCurrentAvailableCoupon();
    return NextResponse.json(result, {
      status: result.soldOut ? 410 : 200,
      headers: {
        "Cache-Control": "no-store, no-cache, must-revalidate",
      },
    });
  } catch (err) {
    console.error("[GET /api/coupons/current] Error:", err);
    return NextResponse.json(
      { error: "Unable to load an available coupon right now." },
      { status: 500 }
    );
  }
}

import { NextResponse } from "next/server";
import { claimCouponAndAdvance, getCurrentAvailableCoupon } from "@/lib/coupons-server";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

export async function GET() {
  try {
    const result = await getCurrentAvailableCoupon();
    return NextResponse.json(result, {
      headers: { "Cache-Control": "no-store" },
    });
  } catch (err) {
    console.error("[GET /api/coupons/issue] Error:", err);
    return NextResponse.json({ error: "Unable to fetch coupon pool." }, { status: 500 });
  }
}

export async function POST(request: Request) {
  try {
    let code: string | undefined;
    try {
      const body = await request.json();
      if (typeof body?.code === "string") code = body.code;
    } catch {}
    const result = await claimCouponAndAdvance(code, "copy");
    return NextResponse.json(result, { status: result.soldOut ? 410 : 200 });
  } catch (err) {
    console.error("[POST /api/coupons/issue] Error:", err);
    return NextResponse.json(
      { error: "Unable to issue coupon right now." },
      { status: 500 }
    );
  }
}

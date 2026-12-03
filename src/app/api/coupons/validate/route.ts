import { NextResponse } from "next/server";
import { validateCouponCode } from "@/lib/coupons-server";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

export async function POST(request: Request) {
  try {
    const body = await request.json();
    const code = typeof body?.code === "string" ? body.code : "";
    const subtotal = typeof body?.subtotal === "number" ? body.subtotal : 0;

    const result = await validateCouponCode(code, subtotal);
    return NextResponse.json(result, {
      status: result.valid ? 200 : 400,
      headers: {
        "Cache-Control": "no-store, no-cache, must-revalidate",
      },
    });
  } catch (err) {
    console.error("[POST /api/coupons/validate] Error:", err);
    return NextResponse.json(
      { valid: false, discount: 0, message: "Could not validate coupon right now. Please try again." },
      { status: 500 }
    );
  }
}

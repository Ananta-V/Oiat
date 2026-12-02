import { NextResponse } from "next/server";
import { claimCouponAndAdvance } from "@/lib/coupons-server";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

export async function POST(request: Request) {
  try {
    let code: string | undefined;
    let action: "copy" | "download" = "copy";

    try {
      const body = await request.json();
      if (typeof body?.code === "string" && body.code.trim()) {
        code = body.code.trim().toUpperCase();
      }
      if (body?.action === "download") {
        action = "download";
      }
    } catch {
      // Allow empty body to claim next available token
    }

    const result = await claimCouponAndAdvance(code, action);
    return NextResponse.json(result, {
      status: result.soldOut ? 410 : 200,
      headers: {
        "Cache-Control": "no-store, no-cache, must-revalidate",
      },
    });
  } catch (err) {
    console.error("[POST /api/coupons/claim] Error:", err);
    return NextResponse.json(
      { error: "Unable to claim your coupon right now. Please try again." },
      { status: 500 }
    );
  }
}

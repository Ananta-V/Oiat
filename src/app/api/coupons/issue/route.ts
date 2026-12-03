import { NextResponse } from "next/server";
import { cookies } from "next/headers";
import crypto from "crypto";
import { claimCouponForVisitor, getCurrentAvailableCoupon } from "@/lib/coupons-server";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

const VISITOR_COOKIE = "oiai_visitor_id";
const CLAIMED_CODE_COOKIE = "oiai_claimed_code";

export async function GET() {
  try {
    const cookieStore = await cookies();
    const visitorId = cookieStore.get(VISITOR_COOKIE)?.value;
    const claimedCode = cookieStore.get(CLAIMED_CODE_COOKIE)?.value;
    const result = await getCurrentAvailableCoupon(visitorId, claimedCode);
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
    const cookieStore = await cookies();
    const visitorId = cookieStore.get(VISITOR_COOKIE)?.value || `v_${crypto.randomBytes(12).toString("hex")}`;
    const claimedCode = cookieStore.get(CLAIMED_CODE_COOKIE)?.value;
    let code: string | undefined;
    try {
      const body = await request.json();
      if (typeof body?.code === "string") code = body.code;
    } catch {}
    const result = await claimCouponForVisitor(code, "copy", visitorId, claimedCode);
    return NextResponse.json(result, { status: result.soldOut ? 410 : 200 });
  } catch (err) {
    console.error("[POST /api/coupons/issue] Error:", err);
    return NextResponse.json(
      { error: "Unable to issue coupon right now." },
      { status: 500 }
    );
  }
}

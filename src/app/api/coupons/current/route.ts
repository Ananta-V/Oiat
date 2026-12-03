import { NextResponse } from "next/server";
import { cookies } from "next/headers";
import crypto from "crypto";
import { getCurrentAvailableCoupon } from "@/lib/coupons-server";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

const VISITOR_COOKIE = "oiai_visitor_id";
const CLAIMED_CODE_COOKIE = "oiai_claimed_code";
const ONE_YEAR_SEC = 60 * 60 * 24 * 365;

export async function GET() {
  try {
    const cookieStore = await cookies();
    let visitorId = cookieStore.get(VISITOR_COOKIE)?.value;
    let setVisitorCookie = false;

    if (!visitorId) {
      visitorId = `v_${crypto.randomBytes(12).toString("hex")}`;
      setVisitorCookie = true;
    }

    const claimedCodeCookie = cookieStore.get(CLAIMED_CODE_COOKIE)?.value;
    const result = await getCurrentAvailableCoupon(visitorId, claimedCodeCookie);

    const response = NextResponse.json(result, {
      status: result.soldOut ? 410 : 200,
      headers: {
        "Cache-Control": "no-store, no-cache, must-revalidate",
      },
    });

    if (setVisitorCookie) {
      response.cookies.set(VISITOR_COOKIE, visitorId, {
        httpOnly: true,
        sameSite: "lax",
        secure: process.env.NODE_ENV === "production",
        path: "/",
        maxAge: ONE_YEAR_SEC,
      });
    }

    // If this visitor owns a claimed token, keep the claimed-code cookie synced
    if (result.ownedByMe && result.coupon?.code) {
      response.cookies.set(CLAIMED_CODE_COOKIE, result.coupon.code, {
        httpOnly: true,
        sameSite: "lax",
        secure: process.env.NODE_ENV === "production",
        path: "/",
        maxAge: ONE_YEAR_SEC,
      });
    } else if (claimedCodeCookie && !result.ownedByMe) {
      // Clear stale cookie if admin restored the token back to available
      response.cookies.delete(CLAIMED_CODE_COOKIE);
    }

    return response;
  } catch (err) {
    console.error("[GET /api/coupons/current] Error:", err);
    return NextResponse.json(
      { error: "Unable to load an available coupon right now." },
      { status: 500 }
    );
  }
}

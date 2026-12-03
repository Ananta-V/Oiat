import { NextResponse } from "next/server";
import { cookies } from "next/headers";
import crypto from "crypto";
import { claimCouponForVisitor } from "@/lib/coupons-server";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

const VISITOR_COOKIE = "oiai_visitor_id";
const CLAIMED_CODE_COOKIE = "oiai_claimed_code";
const ONE_YEAR_SEC = 60 * 60 * 24 * 365;

export async function POST(request: Request) {
  try {
    const cookieStore = await cookies();
    let visitorId = cookieStore.get(VISITOR_COOKIE)?.value;
    if (!visitorId) {
      visitorId = `v_${crypto.randomBytes(12).toString("hex")}`;
    }
    const claimedCodeCookie = cookieStore.get(CLAIMED_CODE_COOKIE)?.value;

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

    const result = await claimCouponForVisitor(code, action, visitorId, claimedCodeCookie);

    const response = NextResponse.json(result, {
      status: result.soldOut ? 410 : 200,
      headers: {
        "Cache-Control": "no-store, no-cache, must-revalidate",
      },
    });

    response.cookies.set(VISITOR_COOKIE, visitorId, {
      httpOnly: true,
      sameSite: "lax",
      secure: process.env.NODE_ENV === "production",
      path: "/",
      maxAge: ONE_YEAR_SEC,
    });

    if (result.claimedCoupon?.code) {
      response.cookies.set(CLAIMED_CODE_COOKIE, result.claimedCoupon.code, {
        httpOnly: true,
        sameSite: "lax",
        secure: process.env.NODE_ENV === "production",
        path: "/",
        maxAge: ONE_YEAR_SEC,
      });
    }

    return response;
  } catch (err) {
    console.error("[POST /api/coupons/claim] Error:", err);
    return NextResponse.json(
      { error: "Unable to claim your coupon right now. Please try again." },
      { status: 500 }
    );
  }
}

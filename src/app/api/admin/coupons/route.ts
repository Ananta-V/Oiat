import { NextResponse } from "next/server";
import { checkAdminAuth } from "@/lib/admin-auth";
import { getCouponsPoolOverview, setCouponStatus } from "@/lib/coupons-server";

export const runtime = "nodejs";

export async function GET() {
  const isAuth = await checkAdminAuth();
  if (!isAuth) {
    return NextResponse.json({ error: "Unauthorized access." }, { status: 401 });
  }

  try {
    const overview = await getCouponsPoolOverview();
    return NextResponse.json(overview);
  } catch (err) {
    console.error("[GET /api/admin/coupons] Error:", err);
    return NextResponse.json({ error: "Failed to load 500-coupon pool." }, { status: 500 });
  }
}

export async function POST(request: Request) {
  const isAuth = await checkAdminAuth();
  if (!isAuth) {
    return NextResponse.json({ error: "Unauthorized access." }, { status: 401 });
  }

  try {
    const body = await request.json();
    const code = typeof body?.code === "string" ? body.code.trim().toUpperCase() : "";
    const action = body?.action === "restore" ? "restore" : "redeem";

    if (!code) {
      return NextResponse.json({ error: "Coupon code is required." }, { status: 400 });
    }

    const result = await setCouponStatus(code, action);
    if (!result.success) {
      return NextResponse.json({ error: result.error || "Update failed." }, { status: 404 });
    }

    return NextResponse.json({ success: true, coupon: result.coupon });
  } catch (err) {
    console.error("[POST /api/admin/coupons] Error:", err);
    return NextResponse.json({ error: "Failed to update coupon status." }, { status: 500 });
  }
}

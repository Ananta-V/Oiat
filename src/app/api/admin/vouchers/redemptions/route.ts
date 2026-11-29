import { NextResponse } from "next/server";
import { checkAdminAuth } from "@/lib/admin-auth";
import { getSupabaseAdmin } from "@/lib/supabase";

export const runtime = "nodejs";

export interface VoucherRedemption {
  id: string;
  customerEmail: string;
  voucherCode: string;
  notes?: string;
  redeemedAt: string;
  status: "redeemed" | "restored";
}

let memoryRedemptions: VoucherRedemption[] = [
  {
    id: "redemption-sample-1",
    customerEmail: "chocofan1@gmail.com",
    voucherCode: "OOPS-A7K9P2",
    notes: "WhatsApp Order - ₹140 discount applied",
    redeemedAt: new Date(Date.now() - 3600000).toISOString(),
    status: "redeemed",
  },
];

export async function GET() {
  const isAuth = await checkAdminAuth();
  if (!isAuth) {
    return NextResponse.json({ error: "Unauthorized access." }, { status: 401 });
  }

  try {
    const supabase = getSupabaseAdmin();
    const { data, error } = await supabase
      .from("voucher_redemptions")
      .select("*")
      .order("redeemed_at", { ascending: false });

    if (error || !data || data.length === 0) {
      return NextResponse.json({ redemptions: memoryRedemptions });
    }

    const redemptions: VoucherRedemption[] = data.map((r) => ({
      id: r.id,
      customerEmail: r.customer_email,
      voucherCode: r.voucher_code,
      notes: r.notes,
      redeemedAt: r.redeemed_at,
      status: r.status || "redeemed",
    }));

    return NextResponse.json({ redemptions });
  } catch {
    return NextResponse.json({ redemptions: memoryRedemptions });
  }
}

export async function POST(request: Request) {
  const isAuth = await checkAdminAuth();
  if (!isAuth) {
    return NextResponse.json({ error: "Unauthorized access." }, { status: 401 });
  }

  try {
    const body = await request.json();
    const customerEmail = typeof body.customerEmail === "string" ? body.customerEmail.trim().toLowerCase() : "";
    const voucherCode = typeof body.voucherCode === "string" ? body.voucherCode.trim().toUpperCase() : "";
    const notes = typeof body.notes === "string" ? body.notes.trim() : "";

    if (!customerEmail || !voucherCode) {
      return NextResponse.json({ error: "Customer email and voucher code are required." }, { status: 400 });
    }

    const newRedemption: VoucherRedemption = {
      id: `redemption-${Date.now()}`,
      customerEmail,
      voucherCode,
      notes: notes || "Scratched off by admin",
      redeemedAt: new Date().toISOString(),
      status: "redeemed",
    };

    try {
      const supabase = getSupabaseAdmin();
      await supabase.from("voucher_redemptions").insert({
        id: newRedemption.id,
        customer_email: newRedemption.customerEmail,
        voucher_code: newRedemption.voucherCode,
        notes: newRedemption.notes,
        redeemed_at: newRedemption.redeemedAt,
        status: newRedemption.status,
      });
    } catch {
      // Memory fallback
    }

    memoryRedemptions = [newRedemption, ...memoryRedemptions];

    return NextResponse.json({ success: true, redemption: newRedemption }, { status: 201 });
  } catch (error) {
    console.error("[POST /api/admin/vouchers/redemptions] Error:", error);
    return NextResponse.json({ error: "Failed to record voucher scratch-off." }, { status: 500 });
  }
}

export async function DELETE(request: Request) {
  const isAuth = await checkAdminAuth();
  if (!isAuth) {
    return NextResponse.json({ error: "Unauthorized access." }, { status: 401 });
  }

  try {
    const { searchParams } = new URL(request.url);
    const id = searchParams.get("id");

    if (!id) {
      return NextResponse.json({ error: "Redemption ID is required." }, { status: 400 });
    }

    try {
      const supabase = getSupabaseAdmin();
      await supabase.from("voucher_redemptions").delete().eq("id", id);
    } catch {
      // Memory fallback
    }

    memoryRedemptions = memoryRedemptions.filter((r) => r.id !== id);

    return NextResponse.json({ success: true, message: "Redemption removed / voucher restored." });
  } catch (error) {
    console.error("[DELETE /api/admin/vouchers/redemptions] Error:", error);
    return NextResponse.json({ error: "Failed to remove redemption." }, { status: 500 });
  }
}

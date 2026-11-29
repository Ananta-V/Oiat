import { NextResponse } from "next/server";
import { checkAdminAuth } from "@/lib/admin-auth";
import { getSupabaseAdmin } from "@/lib/supabase";
import {
  type ClaimedVoucher,
  getMemoryClaims,
  setMemoryClaims,
} from "@/lib/vouchers";

export const runtime = "nodejs";

export async function GET() {
  const isAuth = await checkAdminAuth();
  if (!isAuth) {
    return NextResponse.json({ error: "Unauthorized access." }, { status: 401 });
  }

  try {
    const supabase = getSupabaseAdmin();
    const { data, error } = await supabase
      .from("voucher_claims")
      .select("*")
      .order("claimed_at", { ascending: false });

    if (!error && data && data.length > 0) {
      const claims: ClaimedVoucher[] = data.map((c) => ({
        id: c.id,
        customerName: c.customer_name || "Customer",
        customerEmail: c.customer_email,
        voucherCode: c.voucher_code,
        discountSummary: c.discount_summary,
        claimedAt: c.claimed_at,
        status: c.status || "active",
        scratchedAt: c.scratched_at,
        notes: c.notes,
      }));
      return NextResponse.json({ claims });
    }
  } catch {
    // Fall back to memory
  }

  return NextResponse.json({ claims: getMemoryClaims() });
}

export async function POST(request: Request) {
  const isAuth = await checkAdminAuth();
  if (!isAuth) {
    return NextResponse.json({ error: "Unauthorized access." }, { status: 401 });
  }

  try {
    const body = await request.json();
    const { id, action, notes } = body;

    if (!id) {
      return NextResponse.json({ error: "Claim ID is required." }, { status: 400 });
    }

    const currentClaims = getMemoryClaims();
    const target = currentClaims.find((c) => c.id === id);

    if (!target) {
      return NextResponse.json({ error: "Claimed voucher not found." }, { status: 404 });
    }

    const nextStatus: "active" | "scratched" = action === "restore" ? "active" : "scratched";
    const scratchedAt = nextStatus === "scratched" ? new Date().toISOString() : undefined;

    const updatedClaims = currentClaims.map((c) => {
      if (c.id === id) {
        return {
          ...c,
          status: nextStatus,
          scratchedAt,
          notes: notes || c.notes,
        };
      }
      return c;
    });

    setMemoryClaims(updatedClaims);

    // Also attempt Supabase update if table exists
    try {
      const supabase = getSupabaseAdmin();
      await supabase
        .from("voucher_claims")
        .update({
          status: nextStatus,
          scratched_at: scratchedAt,
          notes: notes || target.notes,
        })
        .eq("id", id);
    } catch {
      // Memory fallback
    }

    return NextResponse.json({
      success: true,
      message:
        nextStatus === "scratched"
          ? `Voucher ${target.voucherCode} for ${target.customerEmail} scratched off successfully.`
          : `Voucher ${target.voucherCode} for ${target.customerEmail} restored to active.`,
      claim: updatedClaims.find((c) => c.id === id),
    });
  } catch (err) {
    console.error("[POST /api/admin/vouchers/claims] Error:", err);
    return NextResponse.json({ error: "Failed to update voucher claim status." }, { status: 500 });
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
      return NextResponse.json({ error: "Claim ID is required." }, { status: 400 });
    }

    const currentClaims = getMemoryClaims();
    setMemoryClaims(currentClaims.filter((c) => c.id !== id));

    try {
      const supabase = getSupabaseAdmin();
      await supabase.from("voucher_claims").delete().eq("id", id);
    } catch {
      // Memory fallback
    }

    return NextResponse.json({ success: true, message: "Claim record removed." });
  } catch (err) {
    console.error("[DELETE /api/admin/vouchers/claims] Error:", err);
    return NextResponse.json({ error: "Failed to delete claim." }, { status: 500 });
  }
}

import { NextResponse } from "next/server";
import { checkAdminAuth } from "@/lib/admin-auth";
import {
  getVouchersStore,
  saveVouchersStore,
  scratchOffClaimInStore,
  restoreClaimInStore,
} from "@/lib/vouchers-server";

export const runtime = "nodejs";

export async function GET() {
  const isAuth = await checkAdminAuth();
  if (!isAuth) {
    return NextResponse.json({ error: "Unauthorized access." }, { status: 401 });
  }

  try {
    const store = await getVouchersStore(true);
    return NextResponse.json({ claims: store.claims });
  } catch (err) {
    console.error("[GET /api/admin/vouchers/claims] Error:", err);
    return NextResponse.json({ claims: [] });
  }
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

    if (action === "scratch") {
      await scratchOffClaimInStore(id, notes);
    } else if (action === "restore") {
      await restoreClaimInStore(id);
    }

    const store = await getVouchersStore(true);
    const updated = store.claims.find((c) => c.id === id);

    return NextResponse.json({
      success: true,
      message: action === "scratch" ? "Claim marked as scratched off." : "Claim restored to active.",
      claim: updated,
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

    const store = await getVouchersStore(true);
    const updatedClaims = store.claims.filter((c) => c.id !== id);
    await saveVouchersStore({ ...store, claims: updatedClaims });

    return NextResponse.json({ success: true, message: "Claim record removed." });
  } catch (err) {
    console.error("[DELETE /api/admin/vouchers/claims] Error:", err);
    return NextResponse.json({ error: "Failed to delete claim." }, { status: 500 });
  }
}

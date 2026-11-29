import { NextResponse } from "next/server";
import { checkAdminAuth } from "@/lib/admin-auth";
import { type Voucher } from "@/lib/vouchers";
import {
  getVouchersStore,
  upsertVoucherInStore,
  deleteVoucherPermanently,
} from "@/lib/vouchers-server";

export const runtime = "nodejs";

export async function GET() {
  const isAuth = await checkAdminAuth();
  if (!isAuth) {
    return NextResponse.json({ error: "Unauthorized access." }, { status: 401 });
  }

  try {
    const store = await getVouchersStore(true);
    return NextResponse.json({ vouchers: store.vouchers });
  } catch (err) {
    console.error("[GET /api/admin/vouchers] Error:", err);
    return NextResponse.json({ vouchers: [] });
  }
}

export async function POST(request: Request) {
  const isAuth = await checkAdminAuth();
  if (!isAuth) {
    return NextResponse.json({ error: "Unauthorized access." }, { status: 401 });
  }

  try {
    const body = await request.json();
    const code = typeof body.code === "string" ? body.code.trim().toUpperCase() : "";
    const discountType = body.discountType === "fixed" ? "fixed" : "percentage";
    const discountValue = Number(body.discountValue) || 0;
    const minOrderAmount = Number(body.minOrderAmount) || 0;
    const maxDiscount = body.maxDiscount ? Number(body.maxDiscount) : null;
    const maxClaims = body.maxClaims ? Number(body.maxClaims) : null;
    const description = typeof body.description === "string" ? body.description.trim() : "";
    const isActive = body.isActive !== false;

    if (!code) {
      return NextResponse.json({ error: "Voucher code is required." }, { status: 400 });
    }

    if (discountValue <= 0) {
      return NextResponse.json({ error: "Discount value must be greater than 0." }, { status: 400 });
    }

    const newVoucher: Voucher = {
      id: `voucher-${Date.now()}`,
      code,
      discountType,
      discountValue,
      minOrderAmount,
      maxDiscount,
      maxClaims,
      claimsCount: 0,
      description,
      isActive,
      usageCount: 0,
      createdAt: new Date().toISOString(),
      updatedAt: new Date().toISOString(),
    };

    await upsertVoucherInStore(newVoucher);

    return NextResponse.json({ success: true, voucher: newVoucher }, { status: 201 });
  } catch (error) {
    console.error("[POST /api/admin/vouchers] Error:", error);
    return NextResponse.json({ error: "Failed to create voucher." }, { status: 500 });
  }
}

export async function PUT(request: Request) {
  const isAuth = await checkAdminAuth();
  if (!isAuth) {
    return NextResponse.json({ error: "Unauthorized access." }, { status: 401 });
  }

  try {
    const body = await request.json();
    const id = typeof body.id === "string" ? body.id : "";
    const code = typeof body.code === "string" ? body.code.trim().toUpperCase() : "";

    if (!id && !code) {
      return NextResponse.json({ error: "Voucher ID or code is required." }, { status: 400 });
    }

    const store = await getVouchersStore(true);
    const existing = store.vouchers.find(
      (v) => (id && v.id === id) || (code && v.code.toUpperCase() === code.toUpperCase())
    );

    if (!existing) {
      return NextResponse.json({ error: "Voucher not found." }, { status: 404 });
    }

    const updated: Voucher = {
      ...existing,
      code: body.code ? body.code.trim().toUpperCase() : existing.code,
      discountType: body.discountType ? body.discountType : existing.discountType,
      discountValue: body.discountValue !== undefined ? Number(body.discountValue) : existing.discountValue,
      minOrderAmount: body.minOrderAmount !== undefined ? Number(body.minOrderAmount) : existing.minOrderAmount,
      maxDiscount: body.maxDiscount !== undefined ? (body.maxDiscount ? Number(body.maxDiscount) : null) : existing.maxDiscount,
      maxClaims: body.maxClaims !== undefined ? (body.maxClaims ? Number(body.maxClaims) : null) : existing.maxClaims,
      description: body.description !== undefined ? body.description : existing.description,
      isActive: body.isActive !== undefined ? Boolean(body.isActive) : existing.isActive,
      updatedAt: new Date().toISOString(),
    };

    await upsertVoucherInStore(updated);

    return NextResponse.json({ success: true, message: "Voucher updated.", voucher: updated });
  } catch (error) {
    console.error("[PUT /api/admin/vouchers] Error:", error);
    return NextResponse.json({ error: "Failed to update voucher." }, { status: 500 });
  }
}

export async function DELETE(request: Request) {
  const isAuth = await checkAdminAuth();
  if (!isAuth) {
    return NextResponse.json({ error: "Unauthorized access." }, { status: 401 });
  }

  try {
    const { searchParams } = new URL(request.url);
    const id = searchParams.get("id") || undefined;
    const code = searchParams.get("code") || undefined;

    if (!id && !code) {
      return NextResponse.json({ error: "ID or code is required." }, { status: 400 });
    }

    const result = await deleteVoucherPermanently(id, code);

    return NextResponse.json({ success: true, message: "Voucher deleted permanently.", remaining: result.remaining });
  } catch (error) {
    console.error("[DELETE /api/admin/vouchers] Error:", error);
    return NextResponse.json({ error: "Failed to delete voucher." }, { status: 500 });
  }
}

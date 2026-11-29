import { NextResponse } from "next/server";
import { checkAdminAuth } from "@/lib/admin-auth";
import { getSupabaseAdmin } from "@/lib/supabase";
import {
  type Voucher,
  getMemoryVouchers,
  setMemoryVouchers,
  getMemoryClaims,
} from "@/lib/vouchers";

export const runtime = "nodejs";

export async function GET() {
  const isAuth = await checkAdminAuth();
  if (!isAuth) {
    return NextResponse.json({ error: "Unauthorized access." }, { status: 401 });
  }

  // Calculate live claim counts per voucher
  const claims = getMemoryClaims();
  const countMap = new Map<string, number>();
  for (const c of claims) {
    const code = c.voucherCode.toUpperCase();
    countMap.set(code, (countMap.get(code) || 0) + 1);
  }

  try {
    const supabase = getSupabaseAdmin();
    const { data, error } = await supabase
      .from("vouchers")
      .select("*")
      .order("created_at", { ascending: false });

    const memList = getMemoryVouchers();

    if (error || !data || data.length === 0) {
      const vouchers = memList.map((v) => ({
        ...v,
        claimsCount: countMap.get(v.code.toUpperCase()) ?? v.claimsCount ?? 0,
      }));
      return NextResponse.json({ vouchers });
    }

    const vouchers: Voucher[] = data.map((v) => ({
      id: v.id,
      code: v.code,
      discountType: v.discount_type,
      discountValue: v.discount_value,
      minOrderAmount: v.min_order_amount,
      maxDiscount: v.max_discount,
      maxClaims: v.max_claims ?? 30,
      claimsCount: countMap.get(v.code.toUpperCase()) ?? v.claims_count ?? 0,
      description: v.description,
      isActive: v.is_active,
      usageCount: v.usage_count,
      createdAt: v.created_at,
      updatedAt: v.updated_at,
    }));

    // Merge with any memory vouchers
    const codeMap = new Map(vouchers.map((v) => [v.code.toUpperCase(), v]));
    for (const mv of memList) {
      if (!codeMap.has(mv.code.toUpperCase())) {
        vouchers.push({
          ...mv,
          claimsCount: countMap.get(mv.code.toUpperCase()) ?? mv.claimsCount ?? 0,
        });
      }
    }

    return NextResponse.json({ vouchers });
  } catch {
    const vouchers = getMemoryVouchers().map((v) => ({
      ...v,
      claimsCount: countMap.get(v.code.toUpperCase()) ?? v.claimsCount ?? 0,
    }));
    return NextResponse.json({ vouchers });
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

    try {
      const supabase = getSupabaseAdmin();
      const { data, error } = await supabase
        .from("vouchers")
        .insert({
          id: newVoucher.id,
          code: newVoucher.code,
          discount_type: newVoucher.discountType,
          discount_value: newVoucher.discountValue,
          min_order_amount: newVoucher.minOrderAmount,
          max_discount: newVoucher.maxDiscount,
          description: newVoucher.description,
          is_active: newVoucher.isActive,
          usage_count: 0,
        })
        .select()
        .single();

      if (!error && data) {
        newVoucher.id = data.id;
      }
    } catch {
      // Memory fallback
    }

    // Update memory
    setMemoryVouchers([newVoucher, ...getMemoryVouchers().filter((v) => v.code !== code)]);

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

    const updates: Partial<Voucher> = {};
    const dbUpdates: Record<string, any> = { updated_at: new Date().toISOString() };

    if (body.code) {
      updates.code = body.code.trim().toUpperCase();
      dbUpdates.code = updates.code;
    }
    if (body.discountType) {
      updates.discountType = body.discountType;
      dbUpdates.discount_type = updates.discountType;
    }
    if (body.discountValue !== undefined) {
      updates.discountValue = Number(body.discountValue);
      dbUpdates.discount_value = updates.discountValue;
    }
    if (body.minOrderAmount !== undefined) {
      updates.minOrderAmount = Number(body.minOrderAmount);
      dbUpdates.min_order_amount = updates.minOrderAmount;
    }
    if (body.maxDiscount !== undefined) {
      updates.maxDiscount = body.maxDiscount ? Number(body.maxDiscount) : null;
      dbUpdates.max_discount = updates.maxDiscount;
    }
    if (body.maxClaims !== undefined) {
      updates.maxClaims = body.maxClaims ? Number(body.maxClaims) : null;
    }
    if (body.claimsCount !== undefined) {
      updates.claimsCount = Number(body.claimsCount) || 0;
    }
    if (body.description !== undefined) {
      updates.description = body.description;
      dbUpdates.description = updates.description;
    }
    if (body.isActive !== undefined) {
      updates.isActive = Boolean(body.isActive);
      dbUpdates.is_active = updates.isActive;
    }

    try {
      const supabase = getSupabaseAdmin();
      let query = supabase.from("vouchers").update(dbUpdates);
      if (id) {
        query = query.eq("id", id);
      } else {
        query = query.eq("code", code);
      }
      await query;
    } catch {
      // Memory fallback
    }

    // Update memory
    const updatedMem = getMemoryVouchers().map((v) => {
      if ((id && v.id === id) || (code && v.code.toUpperCase() === code.toUpperCase())) {
        return { ...v, ...updates, updatedAt: new Date().toISOString() };
      }
      return v;
    });
    setMemoryVouchers(updatedMem);

    return NextResponse.json({ success: true, message: "Voucher updated." });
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
    const id = searchParams.get("id");
    const code = searchParams.get("code");

    if (!id && !code) {
      return NextResponse.json({ error: "ID or code is required." }, { status: 400 });
    }

    try {
      const supabase = getSupabaseAdmin();
      let query = supabase.from("vouchers").delete();
      if (id) {
        query = query.eq("id", id);
      } else if (code) {
        query = query.eq("code", code);
      }
      await query;
    } catch {
      // Memory fallback
    }

    const filteredMem = getMemoryVouchers().filter((v) => {
      if (id && v.id === id) return false;
      if (code && v.code.toUpperCase() === code.toUpperCase()) return false;
      return true;
    });
    setMemoryVouchers(filteredMem);

    return NextResponse.json({ success: true, message: "Voucher deleted." });
  } catch (error) {
    console.error("[DELETE /api/admin/vouchers] Error:", error);
    return NextResponse.json({ error: "Failed to delete voucher." }, { status: 500 });
  }
}

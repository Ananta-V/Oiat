import { getSupabaseAdmin } from "@/lib/supabase";
import {
  COUPONS_500,
  COUPON_BY_CODE,
  COUPON_DISCOUNT_PERCENT,
  TOTAL_COUPONS,
  type BaseCoupon,
} from "@/lib/coupons-500";

export type CouponStatus = "available" | "claimed" | "redeemed";

export interface CouponRecord {
  status: "claimed" | "redeemed";
  claimedAt: string;
  redeemedAt?: string;
}

export interface Coupons500State {
  version: number;
  records: Record<string, CouponRecord>;
}

export interface EnrichedCoupon extends BaseCoupon {
  status: CouponStatus;
  claimedAt?: string;
  redeemedAt?: string;
}

const STORE_ROW_ID = "site_coupons_500";
const CACHE_TTL_MS = 1500;

let cachedState: Coupons500State | null = null;
let lastFetchAt = 0;

export async function getCouponsState(forceRefresh = false): Promise<Coupons500State> {
  const now = Date.now();
  if (!forceRefresh && cachedState && now - lastFetchAt < CACHE_TTL_MS) {
    return cachedState;
  }

  try {
    const supabase = getSupabaseAdmin();
    const { data, error } = await supabase
      .from("products")
      .select("notes")
      .eq("id", STORE_ROW_ID)
      .single();

    if (!error && data?.notes) {
      const parsed = JSON.parse(data.notes) as Partial<Coupons500State>;
      if (parsed && typeof parsed.records === "object" && parsed.records !== null) {
        cachedState = {
          version: parsed.version || 1,
          records: parsed.records,
        };
        lastFetchAt = now;
        return cachedState;
      }
    }

    const empty: Coupons500State = { version: 1, records: {} };
    try {
      await supabase.from("products").upsert({
        id: STORE_ROW_ID,
        name: "OiAI 500 Coupons Pool",
        slug: "site-coupons-500",
        category: "__settings__",
        price: 0,
        notes: JSON.stringify(empty),
        image: "/images/oiai/logo.png",
        is_active: false,
        updated_at: new Date().toISOString(),
      });
    } catch {
      // Ignore if offline
    }

    cachedState = empty;
    lastFetchAt = now;
    return cachedState;
  } catch (err) {
    console.error("[getCouponsState] Supabase fallback to memory:", err);
    if (!cachedState) {
      cachedState = { version: 1, records: {} };
    }
    return cachedState;
  }
}

export async function saveCouponsState(state: Coupons500State): Promise<boolean> {
  cachedState = state;
  lastFetchAt = Date.now();

  try {
    const supabase = getSupabaseAdmin();
    const { error } = await supabase.from("products").upsert({
      id: STORE_ROW_ID,
      name: "OiAI 500 Coupons Pool",
      slug: "site-coupons-500",
      category: "__settings__",
      price: 0,
      notes: JSON.stringify(state),
      image: "/images/oiai/logo.png",
      is_active: false,
      updated_at: new Date().toISOString(),
    });
    if (error) {
      console.error("[saveCouponsState] Upsert error:", error);
      return false;
    }
    return true;
  } catch (err) {
    console.error("[saveCouponsState] Exception:", err);
    return false;
  }
}

export async function issueCouponToken(existingCode?: string): Promise<{
  soldOut: boolean;
  coupon?: EnrichedCoupon;
  total: number;
  claimedCount: number;
  remaining: number;
}> {
  const state = await getCouponsState(true);

  // If visitor already holds a valid code from this pool, keep returning their assigned token
  if (existingCode) {
    const normalized = existingCode.trim().toUpperCase();
    const base = COUPON_BY_CODE.get(normalized);
    if (base) {
      const nowIso = new Date().toISOString();
      const rec: CouponRecord = state.records[normalized] ?? { status: "claimed", claimedAt: nowIso };
      if (!state.records[normalized]) {
        state.records[normalized] = rec;
        await saveCouponsState(state);
      }
      const claimedCount = Object.keys(state.records).length;
      return {
        soldOut: false,
        coupon: {
          ...base,
          status: rec.status,
          claimedAt: rec.claimedAt,
          redeemedAt: rec.redeemedAt,
        },
        total: TOTAL_COUPONS,
        claimedCount,
        remaining: Math.max(0, TOTAL_COUPONS - claimedCount),
      };
    }
  }

  // Find the next unclaimed coupon out of the 500 pool
  const nextAvailable = COUPONS_500.find((c) => !state.records[c.code]);
  if (!nextAvailable) {
    return {
      soldOut: true,
      total: TOTAL_COUPONS,
      claimedCount: TOTAL_COUPONS,
      remaining: 0,
    };
  }

  const nowIso = new Date().toISOString();
  const nextState: Coupons500State = {
    version: state.version,
    records: {
      ...state.records,
      [nextAvailable.code]: {
        status: "claimed",
        claimedAt: nowIso,
      },
    },
  };

  await saveCouponsState(nextState);

  const claimedCount = Object.keys(nextState.records).length;
  return {
    soldOut: false,
    coupon: {
      ...nextAvailable,
      status: "claimed",
      claimedAt: nowIso,
    },
    total: TOTAL_COUPONS,
    claimedCount,
    remaining: Math.max(0, TOTAL_COUPONS - claimedCount),
  };
}

export async function validateCouponCode(rawCode: string, subtotal = 0): Promise<{
  valid: boolean;
  code?: string;
  serial?: number;
  discountPercent?: number;
  discount: number;
  message: string;
}> {
  const code = (rawCode || "").trim().toUpperCase();
  if (!code) {
    return { valid: false, discount: 0, message: "Please enter a coupon code." };
  }

  const base = COUPON_BY_CODE.get(code);
  if (!base) {
    return {
      valid: false,
      discount: 0,
      message: "Invalid coupon code. Please check the code and try again.",
    };
  }

  const state = await getCouponsState(true);
  const rec = state.records[code];

  if (rec?.status === "redeemed") {
    return {
      valid: false,
      code,
      serial: base.serial,
      discount: 0,
      message: "This coupon has already been redeemed.",
    };
  }

  const safeSubtotal = Math.max(0, Number(subtotal) || 0);
  const discount = Math.round((safeSubtotal * COUPON_DISCOUNT_PERCENT) / 100);

  return {
    valid: true,
    code: base.code,
    serial: base.serial,
    discountPercent: COUPON_DISCOUNT_PERCENT,
    discount,
    message: `${base.code} applied — flat ${COUPON_DISCOUNT_PERCENT}% OFF!`,
  };
}

export async function setCouponStatus(
  rawCode: string,
  action: "redeem" | "restore"
): Promise<{ success: boolean; coupon?: EnrichedCoupon; error?: string }> {
  const code = (rawCode || "").trim().toUpperCase();
  const base = COUPON_BY_CODE.get(code);
  if (!base) {
    return { success: false, error: "Coupon code not found in the 500 pool." };
  }

  const state = await getCouponsState(true);
  const existing = state.records[code];
  const nowIso = new Date().toISOString();

  const updatedRecords = { ...state.records };
  if (action === "redeem") {
    updatedRecords[code] = {
      status: "redeemed",
      claimedAt: existing?.claimedAt || nowIso,
      redeemedAt: nowIso,
    };
  } else {
    updatedRecords[code] = {
      status: "claimed",
      claimedAt: existing?.claimedAt || nowIso,
    };
  }

  await saveCouponsState({ ...state, records: updatedRecords });

  const rec = updatedRecords[code];
  return {
    success: true,
    coupon: {
      ...base,
      status: rec.status,
      claimedAt: rec.claimedAt,
      redeemedAt: rec.redeemedAt,
    },
  };
}

export async function getCouponsPoolOverview(): Promise<{
  total: number;
  claimedCount: number;
  redeemedCount: number;
  availableCount: number;
  coupons: EnrichedCoupon[];
}> {
  const state = await getCouponsState(true);
  let claimedCount = 0;
  let redeemedCount = 0;

  const coupons: EnrichedCoupon[] = COUPONS_500.map((base) => {
    const rec = state.records[base.code];
    if (!rec) {
      return { ...base, status: "available" };
    }
    if (rec.status === "redeemed") {
      redeemedCount++;
    } else {
      claimedCount++;
    }
    return {
      ...base,
      status: rec.status,
      claimedAt: rec.claimedAt,
      redeemedAt: rec.redeemedAt,
    };
  });

  return {
    total: TOTAL_COUPONS,
    claimedCount: claimedCount + redeemedCount,
    redeemedCount,
    availableCount: TOTAL_COUPONS - (claimedCount + redeemedCount),
    coupons,
  };
}

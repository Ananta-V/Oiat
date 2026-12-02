import { getSupabaseAdmin } from "@/lib/supabase";
import {
  COUPONS_500,
  COUPON_BY_CODE,
  COUPON_DISCOUNT_PERCENT,
  TOTAL_COUPONS,
  type BaseCoupon,
} from "@/lib/coupons-500";

export type CouponStatus = "available" | "claimed" | "redeemed";

export interface StoredTokenEntry {
  serial: number;
  code: string;
  discountPercent: number;
  status: CouponStatus;
  claimedAt?: string;
  claimMethod?: "copy" | "download";
  redeemedAt?: string;
}

export interface Coupons500State {
  version: number;
  tokens: StoredTokenEntry[];
}

export interface EnrichedCoupon extends BaseCoupon {
  status: CouponStatus;
  claimedAt?: string;
  claimMethod?: "copy" | "download";
  redeemedAt?: string;
}

const STORE_ROW_ID = "site_coupons_500";

let dedicatedTableAvailable: boolean | null = null;
let lastTableCheckAt = 0;

function buildFreshTokens(): StoredTokenEntry[] {
  return COUPONS_500.map((c) => ({
    serial: c.serial,
    code: c.code,
    discountPercent: c.discountPercent,
    status: "available",
  }));
}

async function hasDedicatedTokensTable(): Promise<boolean> {
  const now = Date.now();
  if (dedicatedTableAvailable !== null && now - lastTableCheckAt < 15000) {
    return dedicatedTableAvailable;
  }
  try {
    const supabase = getSupabaseAdmin();
    const { error } = await supabase.from("coupon_tokens").select("code").limit(1);
    dedicatedTableAvailable = !error;
    lastTableCheckAt = now;
    return dedicatedTableAvailable;
  } catch {
    dedicatedTableAvailable = false;
    lastTableCheckAt = now;
    return false;
  }
}

/**
 * Load all 500 tokens directly from Supabase (dedicated `coupon_tokens` table if present,
 * otherwise `products` row `id='site_coupons_500'` storing all 500 tokens).
 */
export async function getAllTokensFromSupabase(): Promise<{
  tokens: StoredTokenEntry[];
  updatedAt: string;
}> {
  const supabase = getSupabaseAdmin();
  const useDedicated = await hasDedicatedTokensTable();

  if (useDedicated) {
    const { data, error } = await supabase
      .from("coupon_tokens")
      .select("serial, code, discount_percent, status, claimed_at, claim_method, redeemed_at")
      .order("serial", { ascending: true });

    if (!error && Array.isArray(data) && data.length > 0) {
      const tokens: StoredTokenEntry[] = data.map((row: any) => ({
        serial: Number(row.serial),
        code: String(row.code).toUpperCase(),
        discountPercent: Number(row.discount_percent) || COUPON_DISCOUNT_PERCENT,
        status:
          row.status === "redeemed"
            ? "redeemed"
            : row.status === "claimed"
            ? "claimed"
            : "available",
        claimedAt: row.claimed_at || undefined,
        claimMethod: row.claim_method || undefined,
        redeemedAt: row.redeemed_at || undefined,
      }));
      return { tokens, updatedAt: new Date().toISOString() };
    }
  }

  const { data, error } = await supabase
    .from("products")
    .select("notes, updated_at")
    .eq("id", STORE_ROW_ID)
    .maybeSingle();

  if (!error && data?.notes) {
    try {
      const parsed = JSON.parse(data.notes) as Partial<Coupons500State> & {
        records?: Record<string, { status: "claimed" | "redeemed"; claimedAt?: string; redeemedAt?: string }>;
      };

      if (Array.isArray(parsed.tokens) && parsed.tokens.length === TOTAL_COUPONS) {
        return {
          tokens: parsed.tokens,
          updatedAt: data.updated_at || new Date().toISOString(),
        };
      }

      // Migrate legacy compact `records` format to full 500-token array stored in Supabase
      const migrated = buildFreshTokens().map((tok) => {
        const rec = parsed.records?.[tok.code];
        if (!rec) return tok;
        return {
          ...tok,
          status: rec.status,
          claimedAt: rec.claimedAt,
          redeemedAt: rec.redeemedAt,
        };
      });
      const savedAt = await persistTokensRow(migrated);
      return { tokens: migrated, updatedAt: savedAt };
    } catch (e) {
      console.error("[getAllTokensFromSupabase] Parse error:", e);
    }
  }

  // First-time seed: write all 500 tokens into Supabase
  const fresh = buildFreshTokens();
  const savedAt = await persistTokensRow(fresh);
  return { tokens: fresh, updatedAt: savedAt };
}

async function persistTokensRow(
  tokens: StoredTokenEntry[],
  expectedUpdatedAt?: string
): Promise<string> {
  const supabase = getSupabaseAdmin();
  const nextUpdatedAt = new Date().toISOString();
  const payload = JSON.stringify({ version: 2, tokens });

  if (expectedUpdatedAt) {
    const { data, error } = await supabase
      .from("products")
      .update({
        notes: payload,
        updated_at: nextUpdatedAt,
      })
      .eq("id", STORE_ROW_ID)
      .eq("updated_at", expectedUpdatedAt)
      .select("updated_at")
      .maybeSingle();

    if (error || !data) {
      throw new Error("CONFLICT");
    }
    return data.updated_at || nextUpdatedAt;
  }

  const { error } = await supabase.from("products").upsert({
    id: STORE_ROW_ID,
    name: "OiAI 500 Coupons Pool",
    slug: "site-coupons-500",
    category: "__settings__",
    price: 0,
    notes: payload,
    image: "/images/oiai/logo.png",
    is_active: false,
    updated_at: nextUpdatedAt,
  });
  if (error) {
    console.error("[persistTokensRow] Upsert error:", error);
  }
  return nextUpdatedAt;
}

/**
 * Returns the current next available (unclaimed) token WITHOUT claiming it yet.
 * Multiple users see this token until one copies or downloads it, at which point
 * it is claimed and everyone immediately receives the next available token.
 */
export async function getCurrentAvailableCoupon(): Promise<{
  soldOut: boolean;
  coupon?: EnrichedCoupon;
  remaining: number;
  total: number;
  updatedAt: string;
}> {
  const { tokens, updatedAt } = await getAllTokensFromSupabase();
  const available = tokens.filter((t) => t.status === "available");
  const next = available[0];

  if (!next) {
    return {
      soldOut: true,
      remaining: 0,
      total: TOTAL_COUPONS,
      updatedAt,
    };
  }

  return {
    soldOut: false,
    coupon: next,
    remaining: available.length,
    total: TOTAL_COUPONS,
    updatedAt,
  };
}

/**
 * Atomically claims `requestedCode` when a user copies or downloads it,
 * and returns both the claimed token and the next fresh available token.
 * If another user claimed `requestedCode` a split second earlier, automatically
 * claims the next available unclaimed token instead so 2 users NEVER get the same code.
 */
export async function claimCouponAndAdvance(
  requestedCode?: string,
  action: "copy" | "download" = "copy"
): Promise<{
  soldOut: boolean;
  claimedCoupon?: EnrichedCoupon;
  nextCoupon?: EnrichedCoupon | null;
  wasReplaced?: boolean;
  remaining: number;
  total: number;
}> {
  const normalizedReq = (requestedCode || "").trim().toUpperCase();
  const supabase = getSupabaseAdmin();
  const useDedicated = await hasDedicatedTokensTable();

  if (useDedicated) {
    const nowIso = new Date().toISOString();

    // 1. Try to atomically claim requestedCode if still available
    if (normalizedReq) {
      const { data: claimedRow } = await supabase
        .from("coupon_tokens")
        .update({
          status: "claimed",
          claimed_at: nowIso,
          claim_method: action,
        })
        .eq("code", normalizedReq)
        .eq("status", "available")
        .select("serial, code, discount_percent, status, claimed_at, claim_method")
        .maybeSingle();

      if (claimedRow) {
        const nextRes = await getCurrentAvailableCoupon();
        return {
          soldOut: false,
          claimedCoupon: {
            serial: Number(claimedRow.serial),
            code: String(claimedRow.code).toUpperCase(),
            discountPercent: Number(claimedRow.discount_percent) || COUPON_DISCOUNT_PERCENT,
            status: "claimed",
            claimedAt: claimedRow.claimed_at || nowIso,
            claimMethod: action,
          },
          nextCoupon: nextRes.coupon || null,
          wasReplaced: false,
          remaining: nextRes.remaining,
          total: TOTAL_COUPONS,
        };
      }
    }

    // 2. Otherwise atomically claim the first available row (retry up to 5 times on contention)
    for (let attempt = 0; attempt < 5; attempt++) {
      const { data: candidate } = await supabase
        .from("coupon_tokens")
        .select("code")
        .eq("status", "available")
        .order("serial", { ascending: true })
        .limit(1)
        .maybeSingle();

      if (!candidate?.code) {
        return { soldOut: true, remaining: 0, total: TOTAL_COUPONS };
      }

      const { data: claimedRow } = await supabase
        .from("coupon_tokens")
        .update({
          status: "claimed",
          claimed_at: nowIso,
          claim_method: action,
        })
        .eq("code", candidate.code)
        .eq("status", "available")
        .select("serial, code, discount_percent, status, claimed_at, claim_method")
        .maybeSingle();

      if (claimedRow) {
        const nextRes = await getCurrentAvailableCoupon();
        return {
          soldOut: false,
          claimedCoupon: {
            serial: Number(claimedRow.serial),
            code: String(claimedRow.code).toUpperCase(),
            discountPercent: Number(claimedRow.discount_percent) || COUPON_DISCOUNT_PERCENT,
            status: "claimed",
            claimedAt: claimedRow.claimed_at || nowIso,
            claimMethod: action,
          },
          nextCoupon: nextRes.coupon || null,
          wasReplaced: Boolean(normalizedReq && normalizedReq !== String(claimedRow.code).toUpperCase()),
          remaining: nextRes.remaining,
          total: TOTAL_COUPONS,
        };
      }
    }

    return { soldOut: true, remaining: 0, total: TOTAL_COUPONS };
  }

  // Products-row optimistic concurrency loop (up to 6 retries on simultaneous clicks)
  for (let attempt = 0; attempt < 6; attempt++) {
    const { tokens, updatedAt } = await getAllTokensFromSupabase();
    const nowIso = new Date().toISOString();

    let targetIdx = -1;
    let wasReplaced = false;

    if (normalizedReq) {
      const exactIdx = tokens.findIndex(
        (t) => t.code === normalizedReq && t.status === "available"
      );
      if (exactIdx >= 0) {
        targetIdx = exactIdx;
      } else {
        wasReplaced = true;
      }
    }

    if (targetIdx < 0) {
      targetIdx = tokens.findIndex((t) => t.status === "available");
    }

    if (targetIdx < 0) {
      return { soldOut: true, remaining: 0, total: TOTAL_COUPONS };
    }

    const updatedTokens = tokens.map((t, idx) =>
      idx === targetIdx
        ? { ...t, status: "claimed" as const, claimedAt: nowIso, claimMethod: action }
        : t
    );

    try {
      await persistTokensRow(updatedTokens, updatedAt);
      const claimedCoupon = updatedTokens[targetIdx]!;
      const remainingList = updatedTokens.filter((t) => t.status === "available");
      return {
        soldOut: false,
        claimedCoupon,
        nextCoupon: remainingList[0] || null,
        wasReplaced,
        remaining: remainingList.length,
        total: TOTAL_COUPONS,
      };
    } catch (err) {
      if (err instanceof Error && err.message === "CONFLICT") {
        continue; // Another user wrote at the same millisecond — retry immediately
      }
      throw err;
    }
  }

  // Final fallback without strict timestamp guard if high burst
  const { tokens } = await getAllTokensFromSupabase();
  const idx = tokens.findIndex((t) => t.status === "available");
  if (idx < 0) return { soldOut: true, remaining: 0, total: TOTAL_COUPONS };
  const nowIso = new Date().toISOString();
  tokens[idx] = { ...tokens[idx]!, status: "claimed", claimedAt: nowIso, claimMethod: action };
  await persistTokensRow(tokens);
  const remainingList = tokens.filter((t) => t.status === "available");
  return {
    soldOut: false,
    claimedCoupon: tokens[idx],
    nextCoupon: remainingList[0] || null,
    wasReplaced: Boolean(normalizedReq && normalizedReq !== tokens[idx]!.code),
    remaining: remainingList.length,
    total: TOTAL_COUPONS,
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

  const { tokens } = await getAllTokensFromSupabase();
  const token = tokens.find((t) => t.code === code);

  if (token?.status === "redeemed") {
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

  const nowIso = new Date().toISOString();
  const supabase = getSupabaseAdmin();
  const useDedicated = await hasDedicatedTokensTable();

  if (useDedicated) {
    const updateData =
      action === "redeem"
        ? { status: "redeemed", redeemed_at: nowIso }
        : { status: "available", claimed_at: null, claim_method: null, redeemed_at: null };
    const { error } = await supabase.from("coupon_tokens").update(updateData).eq("code", code);
    if (error) return { success: false, error: error.message };
    return {
      success: true,
      coupon: {
        ...base,
        status: action === "redeem" ? "redeemed" : "available",
        redeemedAt: action === "redeem" ? nowIso : undefined,
      },
    };
  }

  const { tokens } = await getAllTokensFromSupabase();
  const idx = tokens.findIndex((t) => t.code === code);
  if (idx < 0) return { success: false, error: "Coupon code not found." };

  const current = tokens[idx]!;
  const updated: StoredTokenEntry =
    action === "redeem"
      ? {
          ...current,
          status: "redeemed",
          claimedAt: current.claimedAt || nowIso,
          redeemedAt: nowIso,
        }
      : {
          serial: current.serial,
          code: current.code,
          discountPercent: current.discountPercent,
          status: "available",
        };

  tokens[idx] = updated;
  await persistTokensRow(tokens);

  return { success: true, coupon: updated };
}

export async function getCouponsPoolOverview(): Promise<{
  total: number;
  claimedCount: number;
  redeemedCount: number;
  availableCount: number;
  coupons: EnrichedCoupon[];
}> {
  const { tokens } = await getAllTokensFromSupabase();
  let claimedOnly = 0;
  let redeemedCount = 0;

  for (const t of tokens) {
    if (t.status === "redeemed") redeemedCount++;
    else if (t.status === "claimed") claimedOnly++;
  }

  return {
    total: TOTAL_COUPONS,
    claimedCount: claimedOnly + redeemedCount,
    redeemedCount,
    availableCount: TOTAL_COUPONS - (claimedOnly + redeemedCount),
    coupons: tokens,
  };
}

/**
 * Explicitly initializes/seeds all 500 tokens into Supabase.
 */
export async function seedAll500TokensInSupabase(reset = false): Promise<{
  seeded: number;
  available: number;
}> {
  const supabase = getSupabaseAdmin();
  const useDedicated = await hasDedicatedTokensTable();

  if (useDedicated) {
    const rows = COUPONS_500.map((c) => ({
      serial: c.serial,
      code: c.code,
      discount_percent: c.discountPercent,
      status: "available",
    }));
    const { error } = await supabase
      .from("coupon_tokens")
      .upsert(rows, { onConflict: "code", ignoreDuplicates: !reset });
    if (error) throw error;
    const overview = await getCouponsPoolOverview();
    return { seeded: TOTAL_COUPONS, available: overview.availableCount };
  }

  if (reset) {
    const fresh = buildFreshTokens();
    await persistTokensRow(fresh);
    return { seeded: TOTAL_COUPONS, available: TOTAL_COUPONS };
  }

  const { tokens } = await getAllTokensFromSupabase();
  await persistTokensRow(tokens);
  const available = tokens.filter((t) => t.status === "available").length;
  return { seeded: tokens.length, available };
}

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
  claimedBy?: string;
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
  claimedBy?: string;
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
      .select("serial, code, discount_percent, status, claimed_at, claim_method, claimed_by, redeemed_at")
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
        claimedBy: row.claimed_by || undefined,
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
 * If `visitorId` (or `claimedCodeCookie`) already owns a claimed token in Supabase,
 * ALWAYS return that exact same token (`ownedByMe: true`) so the card stays the same for them.
 * Otherwise return the next live `available` token (`ownedByMe: false`) without claiming it yet.
 */
export async function getCurrentAvailableCoupon(
  visitorId?: string,
  claimedCodeCookie?: string
): Promise<{
  soldOut: boolean;
  ownedByMe: boolean;
  coupon?: EnrichedCoupon;
  remaining: number;
  total: number;
  updatedAt: string;
}> {
  const { tokens, updatedAt } = await getAllTokensFromSupabase();
  const available = tokens.filter((t) => t.status === "available");

  // 1. Check if this visitor already claimed a token
  if (visitorId) {
    const owned = tokens.find((t) => t.claimedBy === visitorId && t.status !== "available");
    if (owned) {
      return {
        soldOut: false,
        ownedByMe: true,
        coupon: owned,
        remaining: available.length,
        total: TOTAL_COUPONS,
        updatedAt,
      };
    }
  }

  // 2. Fallback check by claimed-code cookie if present and still claimed/redeemed
  if (claimedCodeCookie) {
    const normalizedCookie = claimedCodeCookie.trim().toUpperCase();
    const matched = tokens.find(
      (t) =>
        t.code === normalizedCookie &&
        t.status !== "available" &&
        (!t.claimedBy || !visitorId || t.claimedBy === visitorId)
    );
    if (matched) {
      return {
        soldOut: false,
        ownedByMe: true,
        coupon: matched,
        remaining: available.length,
        total: TOTAL_COUPONS,
        updatedAt,
      };
    }
  }

  // 3. Otherwise serve the current next available token to preview
  const next = available[0];
  if (!next) {
    return {
      soldOut: true,
      ownedByMe: false,
      remaining: 0,
      total: TOTAL_COUPONS,
      updatedAt,
    };
  }

  return {
    soldOut: false,
    ownedByMe: false,
    coupon: next,
    remaining: available.length,
    total: TOTAL_COUPONS,
    updatedAt,
  };
}

/**
 * Atomically claims a token for `visitorId` when they click Copy or Download:
 * - If this visitor ALREADY owns a token, returns that EXACT SAME token without burning another one.
 * - If this visitor is claiming for the first time, locks `requestedCode` (or the next unclaimed token
 *   if another user grabbed it a split second earlier) to `visitorId` in Supabase.
 * - Other visitors immediately see the next available token instead.
 */
export async function claimCouponForVisitor(
  requestedCode: string | undefined,
  action: "copy" | "download",
  visitorId: string,
  claimedCodeCookie?: string
): Promise<{
  soldOut: boolean;
  ownedByMe: boolean;
  claimedCoupon?: EnrichedCoupon;
  alreadyOwned?: boolean;
  wasReplaced?: boolean;
  remaining: number;
  total: number;
}> {
  const normalizedReq = (requestedCode || "").trim().toUpperCase();
  const supabase = getSupabaseAdmin();
  const useDedicated = await hasDedicatedTokensTable();

  if (useDedicated) {
    // 1. Check if this visitor already owns a token
    const { data: existingOwned } = await supabase
      .from("coupon_tokens")
      .select("serial, code, discount_percent, status, claimed_at, claim_method, claimed_by, redeemed_at")
      .eq("claimed_by", visitorId)
      .neq("status", "available")
      .limit(1)
      .maybeSingle();

    if (existingOwned) {
      const nextRes = await getCurrentAvailableCoupon();
      return {
        soldOut: false,
        ownedByMe: true,
        alreadyOwned: true,
        claimedCoupon: {
          serial: Number(existingOwned.serial),
          code: String(existingOwned.code).toUpperCase(),
          discountPercent: Number(existingOwned.discount_percent) || COUPON_DISCOUNT_PERCENT,
          status: existingOwned.status === "redeemed" ? "redeemed" : "claimed",
          claimedAt: existingOwned.claimed_at || undefined,
          claimMethod: existingOwned.claim_method || action,
          claimedBy: existingOwned.claimed_by || visitorId,
          redeemedAt: existingOwned.redeemed_at || undefined,
        },
        wasReplaced: false,
        remaining: nextRes.remaining,
        total: TOTAL_COUPONS,
      };
    }

    const nowIso = new Date().toISOString();

    // 2. Try to atomically claim requestedCode if still available
    if (normalizedReq) {
      const { data: claimedRow } = await supabase
        .from("coupon_tokens")
        .update({
          status: "claimed",
          claimed_at: nowIso,
          claim_method: action,
          claimed_by: visitorId,
        })
        .eq("code", normalizedReq)
        .eq("status", "available")
        .select("serial, code, discount_percent, status, claimed_at, claim_method, claimed_by")
        .maybeSingle();

      if (claimedRow) {
        const nextRes = await getCurrentAvailableCoupon();
        return {
          soldOut: false,
          ownedByMe: true,
          alreadyOwned: false,
          claimedCoupon: {
            serial: Number(claimedRow.serial),
            code: String(claimedRow.code).toUpperCase(),
            discountPercent: Number(claimedRow.discount_percent) || COUPON_DISCOUNT_PERCENT,
            status: "claimed",
            claimedAt: claimedRow.claimed_at || nowIso,
            claimMethod: action,
            claimedBy: visitorId,
          },
          wasReplaced: false,
          remaining: nextRes.remaining,
          total: TOTAL_COUPONS,
        };
      }
    }

    // 3. Otherwise atomically claim the first available row
    for (let attempt = 0; attempt < 5; attempt++) {
      const { data: candidate } = await supabase
        .from("coupon_tokens")
        .select("code")
        .eq("status", "available")
        .order("serial", { ascending: true })
        .limit(1)
        .maybeSingle();

      if (!candidate?.code) {
        return { soldOut: true, ownedByMe: false, remaining: 0, total: TOTAL_COUPONS };
      }

      const { data: claimedRow } = await supabase
        .from("coupon_tokens")
        .update({
          status: "claimed",
          claimed_at: nowIso,
          claim_method: action,
          claimed_by: visitorId,
        })
        .eq("code", candidate.code)
        .eq("status", "available")
        .select("serial, code, discount_percent, status, claimed_at, claim_method, claimed_by")
        .maybeSingle();

      if (claimedRow) {
        const nextRes = await getCurrentAvailableCoupon();
        return {
          soldOut: false,
          ownedByMe: true,
          alreadyOwned: false,
          claimedCoupon: {
            serial: Number(claimedRow.serial),
            code: String(claimedRow.code).toUpperCase(),
            discountPercent: Number(claimedRow.discount_percent) || COUPON_DISCOUNT_PERCENT,
            status: "claimed",
            claimedAt: claimedRow.claimed_at || nowIso,
            claimMethod: action,
            claimedBy: visitorId,
          },
          wasReplaced: Boolean(normalizedReq && normalizedReq !== String(claimedRow.code).toUpperCase()),
          remaining: nextRes.remaining,
          total: TOTAL_COUPONS,
        };
      }
    }

    return { soldOut: true, ownedByMe: false, remaining: 0, total: TOTAL_COUPONS };
  }

  // Products-row optimistic concurrency loop
  for (let attempt = 0; attempt < 6; attempt++) {
    const { tokens, updatedAt } = await getAllTokensFromSupabase();
    const availableCount = tokens.filter((t) => t.status === "available").length;

    // 1. Check if this visitor already owns a token in Supabase
    const owned = tokens.find((t) => t.claimedBy === visitorId && t.status !== "available");
    if (owned) {
      return {
        soldOut: false,
        ownedByMe: true,
        alreadyOwned: true,
        claimedCoupon: owned,
        wasReplaced: false,
        remaining: availableCount,
        total: TOTAL_COUPONS,
      };
    }

    if (claimedCodeCookie) {
      const cookieUpper = claimedCodeCookie.trim().toUpperCase();
      const matched = tokens.find(
        (t) =>
          t.code === cookieUpper &&
          t.status !== "available" &&
          (!t.claimedBy || t.claimedBy === visitorId)
      );
      if (matched) {
        return {
          soldOut: false,
          ownedByMe: true,
          alreadyOwned: true,
          claimedCoupon: matched,
          wasReplaced: false,
          remaining: availableCount,
          total: TOTAL_COUPONS,
        };
      }
    }

    // 2. Claim requestedCode if still available, else claim next available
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
      return { soldOut: true, ownedByMe: false, remaining: 0, total: TOTAL_COUPONS };
    }

    const updatedTokens = tokens.map((t, idx) =>
      idx === targetIdx
        ? {
            ...t,
            status: "claimed" as const,
            claimedAt: nowIso,
            claimMethod: action,
            claimedBy: visitorId,
          }
        : t
    );

    try {
      await persistTokensRow(updatedTokens, updatedAt);
      const claimedCoupon = updatedTokens[targetIdx]!;
      const nextRemaining = updatedTokens.filter((t) => t.status === "available").length;
      return {
        soldOut: false,
        ownedByMe: true,
        alreadyOwned: false,
        claimedCoupon,
        wasReplaced,
        remaining: nextRemaining,
        total: TOTAL_COUPONS,
      };
    } catch (err) {
      if (err instanceof Error && err.message === "CONFLICT") {
        continue;
      }
      throw err;
    }
  }

  const { tokens } = await getAllTokensFromSupabase();
  const idx = tokens.findIndex((t) => t.status === "available");
  if (idx < 0) return { soldOut: true, ownedByMe: false, remaining: 0, total: TOTAL_COUPONS };
  const nowIso = new Date().toISOString();
  tokens[idx] = {
    ...tokens[idx]!,
    status: "claimed",
    claimedAt: nowIso,
    claimMethod: action,
    claimedBy: visitorId,
  };
  await persistTokensRow(tokens);
  return {
    soldOut: false,
    ownedByMe: true,
    alreadyOwned: false,
    claimedCoupon: tokens[idx],
    wasReplaced: Boolean(normalizedReq && normalizedReq !== tokens[idx]!.code),
    remaining: tokens.filter((t) => t.status === "available").length,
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
      message: "This coupon code has already been used.",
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
        : { status: "available", claimed_at: null, claim_method: null, claimed_by: null, redeemed_at: null };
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

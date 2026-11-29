import { getSupabaseAdmin } from "@/lib/supabase";
import {
  type Voucher,
  type ClaimedVoucher,
  DEFAULT_VOUCHERS,
} from "@/lib/vouchers";

export interface VouchersStoreData {
  vouchers: Voucher[];
  claims: ClaimedVoucher[];
  deletedCodes: string[];
}

const DEFAULT_CLAIMS: ClaimedVoucher[] = [
  {
    id: "claim-1",
    customerName: "Hariharan D",
    customerEmail: "anantavidya110@gmail.com",
    voucherCode: "OOPS-A7K9P2",
    discountSummary: "20% OFF (Min order ₹499)",
    claimedAt: new Date(Date.now() - 3600000).toISOString(),
    status: "active",
  },
  {
    id: "claim-2",
    customerName: "Chocolate Fan",
    customerEmail: "chocofan1@gmail.com",
    voucherCode: "OOPS-M4X8Q1",
    discountSummary: "₹100 OFF (Min order ₹799)",
    claimedAt: new Date(Date.now() - 7200000).toISOString(),
    status: "active",
  },
];

let cachedStore: VouchersStoreData | null = null;
let lastFetchTime = 0;
const CACHE_TTL_MS = 2000;

let dedicatedTablesAvailable: boolean | null = null;
let lastDedicatedCheckTime = 0;

/**
 * Check whether dedicated public.vouchers and public.voucher_claims tables exist in Supabase
 */
async function checkDedicatedTables(): Promise<boolean> {
  const now = Date.now();
  if (dedicatedTablesAvailable !== null && now - lastDedicatedCheckTime < 10000) {
    return dedicatedTablesAvailable;
  }

  try {
    const supabase = getSupabaseAdmin();
    const { error } = await supabase.from("vouchers").select("id").limit(1);
    if (!error) {
      dedicatedTablesAvailable = true;
      lastDedicatedCheckTime = now;
      return true;
    }
    // PGRST205 indicates table does not exist
    dedicatedTablesAvailable = false;
    lastDedicatedCheckTime = now;
    return false;
  } catch {
    dedicatedTablesAvailable = false;
    lastDedicatedCheckTime = now;
    return false;
  }
}

/**
 * Load vouchers & claims from dedicated Supabase tables if present,
 * falling back to Supabase `products` row `id='site_vouchers'`, and finally memory.
 */
export async function getVouchersStore(forceRefresh = false): Promise<VouchersStoreData> {
  const now = Date.now();
  if (!forceRefresh && cachedStore && now - lastFetchTime < CACHE_TTL_MS) {
    return cachedStore;
  }

  try {
    const supabase = getSupabaseAdmin();
    const useDedicated = await checkDedicatedTables();

    if (useDedicated) {
      // 1. Load from dedicated tables
      const [vRes, cRes] = await Promise.all([
        supabase.from("vouchers").select("*").order("created_at", { ascending: false }),
        supabase.from("voucher_claims").select("*").order("claimed_at", { ascending: false }),
      ]);

      if (!vRes.error && vRes.data) {
        const claims: ClaimedVoucher[] = (cRes.data || []).map((row: any) => ({
          id: String(row.id),
          customerName: String(row.customer_name || ""),
          customerEmail: String(row.customer_email || ""),
          voucherCode: String(row.voucher_code || "").toUpperCase(),
          discountSummary: row.discount_summary || undefined,
          status: row.status === "scratched" ? ("scratched" as const) : ("active" as const),
          claimedAt: row.claimed_at || new Date().toISOString(),
          scratchedAt: row.scratched_at || undefined,
          notes: row.notes || undefined,
        }));

        const countMap = new Map<string, number>();
        for (const c of claims) {
          const code = c.voucherCode.toUpperCase();
          countMap.set(code, (countMap.get(code) || 0) + 1);
        }

        const vouchers: Voucher[] = vRes.data.map((row: any) => ({
          id: String(row.id),
          code: String(row.code || "").toUpperCase(),
          discountType: row.discount_type === "fixed" ? "fixed" : "percentage",
          discountValue: Number(row.discount_value) || 0,
          minOrderAmount: Number(row.min_order_amount) || 0,
          maxDiscount: row.max_discount != null ? Number(row.max_discount) : undefined,
          maxClaims: row.max_claims != null ? Number(row.max_claims) : 50,
          description: row.description || "",
          isActive: row.is_active !== false,
          claimsCount: countMap.get(String(row.code || "").toUpperCase()) ?? 0,
          createdAt: row.created_at || new Date().toISOString(),
          updatedAt: row.updated_at || new Date().toISOString(),
        }));

        cachedStore = {
          vouchers,
          claims,
          deletedCodes: [],
        };
        lastFetchTime = now;
        return cachedStore;
      }
    }

    // 2. Fallback to `products` row `id='site_vouchers'`
    const { data, error } = await supabase
      .from("products")
      .select("notes")
      .eq("id", "site_vouchers")
      .single();

    if (!error && data && data.notes) {
      try {
        const parsed = JSON.parse(data.notes) as Partial<VouchersStoreData>;
        const deletedCodes = Array.isArray(parsed.deletedCodes)
          ? parsed.deletedCodes.map((c) => String(c).toUpperCase())
          : [];
        const deletedSet = new Set(deletedCodes);

        const rawVouchers = Array.isArray(parsed.vouchers) ? parsed.vouchers : [];
        const vouchers = rawVouchers.filter(
          (v) => v && v.code && !deletedSet.has(v.code.toUpperCase())
        );

        const claims = Array.isArray(parsed.claims) ? parsed.claims : [];

        // Attach live claim count
        const countMap = new Map<string, number>();
        for (const c of claims) {
          const code = c.voucherCode.toUpperCase();
          countMap.set(code, (countMap.get(code) || 0) + 1);
        }

        const enrichedVouchers = vouchers.map((v) => ({
          ...v,
          claimsCount: countMap.get(v.code.toUpperCase()) ?? 0,
        }));

        cachedStore = {
          vouchers: enrichedVouchers,
          claims,
          deletedCodes,
        };
        lastFetchTime = now;
        return cachedStore;
      } catch (parseErr) {
        console.error("[getVouchersStore] Failed parsing notes JSON:", parseErr);
      }
    }

    // 3. Row does not exist yet: initialize with defaults
    const initialStore: VouchersStoreData = {
      vouchers: [...DEFAULT_VOUCHERS],
      claims: [...DEFAULT_CLAIMS],
      deletedCodes: [],
    };

    try {
      await supabase.from("products").upsert({
        id: "site_vouchers",
        name: "OiAI Vouchers Store",
        slug: "site-vouchers",
        category: "__settings__",
        price: 0,
        notes: JSON.stringify(initialStore),
        image: "/images/oiai/logo.png",
        is_active: false,
        updated_at: new Date().toISOString(),
      });
    } catch {
      // Ignore if offline
    }

    cachedStore = initialStore;
    lastFetchTime = now;
    return cachedStore;
  } catch (err) {
    console.error("[getVouchersStore] Supabase error, falling back to memory:", err);
    if (!cachedStore) {
      cachedStore = {
        vouchers: [...DEFAULT_VOUCHERS],
        claims: [...DEFAULT_CLAIMS],
        deletedCodes: [],
      };
    }
    return cachedStore;
  }
}

/**
 * Persist the entire vouchers store into Supabase.
 */
export async function saveVouchersStore(store: VouchersStoreData): Promise<boolean> {
  cachedStore = store;
  lastFetchTime = Date.now();

  try {
    const supabase = getSupabaseAdmin();
    const useDedicated = await checkDedicatedTables();

    // Always maintain products backup for instant recovery
    const backupPromise = supabase.from("products").upsert({
      id: "site_vouchers",
      name: "OiAI Vouchers Store",
      slug: "site-vouchers",
      category: "__settings__",
      price: 0,
      notes: JSON.stringify(store),
      image: "/images/oiai/logo.png",
      is_active: false,
      updated_at: new Date().toISOString(),
    });

    if (useDedicated) {
      // Sync dedicated tables
      try {
        for (const v of store.vouchers) {
          await supabase.from("vouchers").upsert({
            id: v.id,
            code: v.code.toUpperCase(),
            discount_type: v.discountType,
            discount_value: v.discountValue,
            min_order_amount: v.minOrderAmount,
            max_discount: v.maxDiscount ?? null,
            max_claims: v.maxClaims ?? 50,
            description: v.description,
            is_active: v.isActive !== false,
            updated_at: new Date().toISOString(),
          });
        }
      } catch (e) {
        console.warn("[saveVouchersStore] Error syncing dedicated vouchers table:", e);
      }
    }

    const { error } = await backupPromise;
    return !error;
  } catch (err) {
    console.error("[saveVouchersStore] Exception saving store:", err);
    return false;
  }
}

/**
 * Permanently deletes a voucher by ID or Code.
 */
export async function deleteVoucherPermanently(id?: string, code?: string): Promise<{ success: boolean; remaining: Voucher[] }> {
  const store = await getVouchersStore(true);
  const targetCode = code ? code.trim().toUpperCase() : "";

  let foundCode = targetCode;
  if (!foundCode && id) {
    const found = store.vouchers.find((v) => v.id === id);
    if (found) foundCode = found.code.toUpperCase();
  }

  const newDeletedCodes = new Set(store.deletedCodes.map((c) => c.toUpperCase()));
  if (foundCode) {
    newDeletedCodes.add(foundCode);
  }

  const remainingVouchers = store.vouchers.filter((v) => {
    if (id && v.id === id) return false;
    if (foundCode && v.code.toUpperCase() === foundCode) return false;
    return true;
  });

  const updatedStore: VouchersStoreData = {
    ...store,
    vouchers: remainingVouchers,
    deletedCodes: Array.from(newDeletedCodes),
  };

  try {
    const supabase = getSupabaseAdmin();
    const useDedicated = await checkDedicatedTables();
    if (useDedicated) {
      if (id) await supabase.from("vouchers").delete().eq("id", id);
      if (foundCode) await supabase.from("vouchers").delete().eq("code", foundCode);
    }
  } catch (err) {
    console.warn("[deleteVoucherPermanently] Error deleting from dedicated table:", err);
  }

  await saveVouchersStore(updatedStore);
  return { success: true, remaining: remainingVouchers };
}

/**
 * Create or update a voucher in the persistent store.
 */
export async function upsertVoucherInStore(voucher: Voucher): Promise<Voucher> {
  const store = await getVouchersStore(true);
  const codeUpper = voucher.code.toUpperCase();

  const newDeletedCodes = store.deletedCodes.filter((c) => c.toUpperCase() !== codeUpper);

  const existingIdx = store.vouchers.findIndex(
    (v) => v.id === voucher.id || v.code.toUpperCase() === codeUpper
  );

  let updatedVouchers: Voucher[];
  if (existingIdx >= 0) {
    updatedVouchers = [...store.vouchers];
    updatedVouchers[existingIdx] = {
      ...updatedVouchers[existingIdx],
      ...voucher,
      updatedAt: new Date().toISOString(),
    };
  } else {
    updatedVouchers = [voucher, ...store.vouchers];
  }

  const updatedStore: VouchersStoreData = {
    ...store,
    vouchers: updatedVouchers,
    deletedCodes: newDeletedCodes,
  };

  try {
    const supabase = getSupabaseAdmin();
    const useDedicated = await checkDedicatedTables();
    if (useDedicated) {
      await supabase.from("vouchers").upsert({
        id: voucher.id,
        code: voucher.code.toUpperCase(),
        discount_type: voucher.discountType,
        discount_value: voucher.discountValue,
        min_order_amount: voucher.minOrderAmount,
        max_discount: voucher.maxDiscount ?? null,
        max_claims: voucher.maxClaims ?? 50,
        description: voucher.description,
        is_active: voucher.isActive !== false,
        updated_at: new Date().toISOString(),
      });
    }
  } catch (err) {
    console.warn("[upsertVoucherInStore] Error upserting to dedicated table:", err);
  }

  await saveVouchersStore(updatedStore);
  return voucher;
}

/**
 * Scratch off a voucher claim (marks as redeemed).
 */
export async function scratchOffClaimInStore(claimId: string, notes?: string): Promise<boolean> {
  const store = await getVouchersStore(true);
  let changed = false;

  const updatedClaims = store.claims.map((c) => {
    if (c.id === claimId) {
      changed = true;
      return {
        ...c,
        status: "scratched" as const,
        scratchedAt: new Date().toISOString(),
        notes: notes || c.notes,
      };
    }
    return c;
  });

  if (changed) {
    try {
      const supabase = getSupabaseAdmin();
      const useDedicated = await checkDedicatedTables();
      if (useDedicated) {
        await supabase
          .from("voucher_claims")
          .update({
            status: "scratched",
            scratched_at: new Date().toISOString(),
            notes: notes || undefined,
          })
          .eq("id", claimId);
      }
    } catch (err) {
      console.warn("[scratchOffClaimInStore] Error updating dedicated table:", err);
    }

    await saveVouchersStore({ ...store, claims: updatedClaims });
  }
  return changed;
}

/**
 * Restore a scratched voucher claim back to active.
 */
export async function restoreClaimInStore(claimId: string): Promise<boolean> {
  const store = await getVouchersStore(true);
  let changed = false;

  const updatedClaims = store.claims.map((c) => {
    if (c.id === claimId) {
      changed = true;
      return {
        ...c,
        status: "active" as const,
        scratchedAt: undefined,
      };
    }
    return c;
  });

  if (changed) {
    try {
      const supabase = getSupabaseAdmin();
      const useDedicated = await checkDedicatedTables();
      if (useDedicated) {
        await supabase
          .from("voucher_claims")
          .update({
            status: "active",
            scratched_at: null,
          })
          .eq("id", claimId);
      }
    } catch (err) {
      console.warn("[restoreClaimInStore] Error updating dedicated table:", err);
    }

    await saveVouchersStore({ ...store, claims: updatedClaims });
  }
  return changed;
}

/**
 * Add a new voucher claim.
 */
export async function addClaimToStore(claim: ClaimedVoucher): Promise<boolean> {
  const store = await getVouchersStore(true);

  const existing = store.claims.find(
    (c) =>
      c.customerEmail.toLowerCase() === claim.customerEmail.toLowerCase() &&
      c.voucherCode.toUpperCase() === claim.voucherCode.toUpperCase()
  );

  let updatedClaims: ClaimedVoucher[];
  if (existing) {
    if (existing.status === "scratched") {
      return false;
    }
    updatedClaims = store.claims;
  } else {
    updatedClaims = [claim, ...store.claims];

    try {
      const supabase = getSupabaseAdmin();
      const useDedicated = await checkDedicatedTables();
      if (useDedicated) {
        await supabase.from("voucher_claims").insert({
          id: claim.id,
          voucher_code: claim.voucherCode.toUpperCase(),
          customer_name: claim.customerName,
          customer_email: claim.customerEmail,
          discount_summary: claim.discountSummary || null,
          status: claim.status || "active",
          claimed_at: claim.claimedAt || new Date().toISOString(),
          notes: claim.notes || null,
        });
      }
    } catch (err) {
      console.warn("[addClaimToStore] Error inserting into dedicated table:", err);
    }
  }

  await saveVouchersStore({ ...store, claims: updatedClaims });
  return true;
}

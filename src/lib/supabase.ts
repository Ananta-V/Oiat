import { createClient, SupabaseClient } from "@supabase/supabase-js";

const supabaseUrl = process.env.NEXT_PUBLIC_SUPABASE_URL || "";
const supabaseAnonKey = process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY || "";
const supabaseServiceRoleKey = process.env.SUPABASE_SERVICE_ROLE_KEY;

// Public client for client-side interactions
export const supabase = createClient(supabaseUrl || "https://placeholder.supabase.co", supabaseAnonKey || "placeholder-anon-key");

// Server-side admin client with service_role privilege
let adminClient: SupabaseClient | null = null;

export function getSupabaseAdmin(): SupabaseClient {
  if (adminClient) return adminClient;

  const key = supabaseServiceRoleKey || supabaseAnonKey;
  if (!key) {
    throw new Error("Supabase key is missing. Please configure SUPABASE_SERVICE_ROLE_KEY or NEXT_PUBLIC_SUPABASE_ANON_KEY.");
  }

  adminClient = createClient(supabaseUrl, key, {
    auth: {
      persistSession: false,
      autoRefreshToken: false,
    },
  });

  return adminClient;
}

export type ProductVariant = {
  pieces: number;
  price: number;
  label?: string;
};

export function parseProductVariants(p: any): ProductVariant[] {
  if (Array.isArray(p?.variants) && p.variants.length > 0) {
    return p.variants.map((v: any) => ({
      pieces: Number(v.pieces) || 6,
      price: Number(v.price) || Number(p.price) || 0,
      label: v.label || `${v.pieces || 6} Pcs`,
    }));
  }

  if (p?.weight && typeof p.weight === "string" && p.weight.includes("~")) {
    const rawTiers = p.weight.split("~")[1].trim();
    const parsed = rawTiers.split(",").map((pair: string) => {
      const parts = pair.split(":");
      const pcs = parseInt(parts[0]?.trim() || "", 10);
      const prc = parseInt(parts[1]?.trim() || "", 10);
      if (!Number.isNaN(pcs) && !Number.isNaN(prc) && pcs > 0) {
        return { pieces: pcs, price: prc, label: `${pcs} Pcs` };
      }
      return null;
    }).filter(Boolean) as ProductVariant[];
    if (parsed.length > 0) return parsed;
  }

  const basePrice = Number(p?.price) || 349;
  return [
    { pieces: 3, price: Math.max(10, Math.round((basePrice * 0.55) / 10) * 10), label: "3 Pcs" },
    { pieces: 6, price: basePrice, label: "6 Pcs" },
    { pieces: 12, price: Math.max(20, Math.round((basePrice * 1.9) / 10) * 10), label: "12 Pcs" },
  ];
}

export type ProductRecord = {
  id: string;
  name: string;
  slug: string;
  price: number;
  category: string;
  kind?: string;
  tagline?: string;
  personality?: string;
  description?: string;
  ingredients?: string;
  notes?: string;
  badge?: string;
  image: string;
  weight?: string;
  rating?: number;
  review_count?: number;
  is_active?: boolean;
  variants?: ProductVariant[];
  created_at?: string;
  updated_at?: string;
};

export type FeedbackRecord = {
  id: string;
  name: string;
  email: string;
  context: string;
  rating: number;
  feelings: string[];
  message: string;
  product_id?: string | null;
  product_name?: string | null;
  page_url?: string | null;
  source: string;
  created_at: string;
};

export type OrderRecord = {
  id: string;
  customer_name: string;
  customer_phone: string;
  customer_email?: string | null;
  delivery_address: string;
  city?: string | null;
  pincode?: string | null;
  order_notes?: string | null;
  items: Array<{
    id: string | number;
    name: string;
    price: number;
    quantity: number;
    image?: string;
  }>;
  total_amount: number;
  payment_method: string;
  transaction_id?: string | null;
  screenshot_url?: string | null;
  status: "pending_verification" | "confirmed" | "dispatched" | "delivered" | "cancelled";
  created_at: string;
};

export type SubscriberRecord = {
  id: string;
  email: string;
  source: string;
  created_at: string;
};

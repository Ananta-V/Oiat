import { NextResponse } from "next/server";
import { getSupabaseAdmin, parseProductVariants } from "@/lib/supabase";
import { FALLBACK_PRODUCTS } from "@/data/fallback-products";

export const runtime = "nodejs";

export async function GET() {
  try {
    const supabase = getSupabaseAdmin();
    const { data, error } = await supabase
      .from("products")
      .select("*")
      .eq("is_active", true)
      .order("id", { ascending: true });

    if (error || !data || data.length === 0) {
      return NextResponse.json({
        products: FALLBACK_PRODUCTS.map((p) => ({
          ...p,
          variants: parseProductVariants(p),
        })),
        source: "default",
      });
    }

    // Filter out internal rows
    const cleanSupabase = data.filter(
      (p: any) =>
        p.category !== "__settings__" &&
        p.id !== "site_settings" &&
        p.id !== "site_vouchers" &&
        p.id !== "site_coupons_500"
    );

    // Give priority to canonical element definitions in FALLBACK_PRODUCTS
    // as Supabase data may be outdated or missing rich attributes.
    const fallbackMap = new Map(FALLBACK_PRODUCTS.map((p) => [String(p.id), p]));
    const fallbackSlugMap = new Map(FALLBACK_PRODUCTS.map((p) => [p.slug, p]));
    const seenFallbackIds = new Set<string>();

    const mergedProducts = cleanSupabase.map((sp: any) => {
      const fb = fallbackMap.get(String(sp.id)) || fallbackSlugMap.get(sp.slug);
      if (!fb) {
        return {
          ...sp,
          weight: (sp.weight || "").split("~")[0].trim() || "Box of 6 pieces",
          variants: parseProductVariants(sp),
        };
      }
      seenFallbackIds.add(String(fb.id));
      const combined = {
        ...fb, // Start with verified element defaults
        ...sp, // Apply Supabase updates (such as admin edits)
        // Ensure core media, descriptions and categories from local elements take priority if Supabase is stale or missing
        image: sp.image && sp.image.startsWith("/") ? sp.image : fb.image,
        description: sp.description || fb.description,
        ingredients: sp.ingredients || fb.ingredients,
        notes: sp.notes || fb.notes,
        personality: sp.personality || fb.personality,
        tagline: sp.tagline || fb.tagline,
        badge: sp.badge || fb.badge,
        category: sp.category || fb.category,
        weight: (sp.weight || fb.weight || "Box of 6 pieces").split("~")[0].trim(),
        price: Number(sp.price) || fb.price,
      };
      return {
        ...combined,
        variants: parseProductVariants(sp.weight && sp.weight.includes("~") ? sp : fb),
      };
    });

    // Ensure all canonical fallback chocolates are present even if missing in Supabase
    FALLBACK_PRODUCTS.forEach((fb) => {
      if (!seenFallbackIds.has(String(fb.id))) {
        mergedProducts.push({
          ...fb,
          variants: parseProductVariants(fb),
        });
      }
    });

    return NextResponse.json({ products: mergedProducts, source: "merged" });
  } catch {
    return NextResponse.json({
      products: FALLBACK_PRODUCTS.map((p) => ({
        ...p,
        variants: parseProductVariants(p),
      })),
      source: "fallback",
    });
  }
}

import { NextResponse } from "next/server";
import { getSupabaseAdmin, parseProductVariants } from "@/lib/supabase";
import { FALLBACK_PRODUCTS } from "@/data/fallback-products";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

function isValidImageUrl(url: unknown): url is string {
  if (typeof url !== "string") return false;
  const trimmed = url.trim();
  return (
    trimmed.startsWith("/") ||
    trimmed.startsWith("data:image/") ||
    trimmed.startsWith("https://") ||
    trimmed.startsWith("http://")
  );
}

export async function GET() {
  try {
    const supabase = getSupabaseAdmin();
    const { data, error } = await supabase
      .from("products")
      .select("*")
      .order("id", { ascending: true });

    if (error || !data || data.length === 0) {
      return NextResponse.json(
        {
          products: FALLBACK_PRODUCTS.map((p) => ({
            ...p,
            variants: parseProductVariants(p),
          })),
          source: "default",
        },
        { headers: { "Cache-Control": "no-store, no-cache, must-revalidate" } }
      );
    }

    // Filter out internal settings rows
    const nonSettingsRows = data.filter(
      (p: any) =>
        p.category !== "__settings__" &&
        p.id !== "site_settings" &&
        p.id !== "site_vouchers" &&
        p.id !== "site_coupons_500"
    );

    // Track ALL ids present in Supabase (including inactive ones so deactivated items stay hidden)
    const fallbackMap = new Map(FALLBACK_PRODUCTS.map((p) => [String(p.id), p]));
    const fallbackSlugMap = new Map(FALLBACK_PRODUCTS.map((p) => [p.slug, p]));
    const seenFallbackIds = new Set<string>();

    nonSettingsRows.forEach((sp: any) => {
      const fb = fallbackMap.get(String(sp.id)) || fallbackSlugMap.get(sp.slug);
      if (fb) seenFallbackIds.add(String(fb.id));
    });

    const activeSupabase = nonSettingsRows.filter((p: any) => p.is_active !== false);

    const mergedProducts = activeSupabase.map((sp: any) => {
      const fb = fallbackMap.get(String(sp.id)) || fallbackSlugMap.get(sp.slug);
      if (!fb) {
        return {
          ...sp,
          image: isValidImageUrl(sp.image) ? sp.image.trim() : "/images/oiai/photo-milkPralines-02cd3864aed0.jpg",
          weight: (sp.weight || "").split("~")[0].trim() || "Box of 6 pieces",
          variants: parseProductVariants(sp),
        };
      }
      const combined = {
        ...fb, // Start with verified element defaults
        ...sp, // Apply Supabase updates (admin edits always win!)
        image: isValidImageUrl(sp.image) ? sp.image.trim() : fb.image,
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

    // Only append canonical fallback chocolates that do not exist in Supabase at all
    FALLBACK_PRODUCTS.forEach((fb) => {
      if (!seenFallbackIds.has(String(fb.id))) {
        mergedProducts.push({
          ...fb,
          variants: parseProductVariants(fb),
        });
      }
    });

    return NextResponse.json(
      { products: mergedProducts, source: "merged" },
      { headers: { "Cache-Control": "no-store, no-cache, must-revalidate" } }
    );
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

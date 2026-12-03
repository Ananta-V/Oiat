import { NextResponse } from "next/server";
import { checkAdminAuth } from "@/lib/admin-auth";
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
  const isAuth = await checkAdminAuth();
  if (!isAuth) {
    return NextResponse.json({ error: "Unauthorized access." }, { status: 401 });
  }

  try {
    const supabase = getSupabaseAdmin();
    const { data, error } = await supabase
      .from("products")
      .select("*")
      .order("id", { ascending: true });

    if (error) {
      if (error.code === "PGRST205") {
        return NextResponse.json({
          products: FALLBACK_PRODUCTS.map((p) => ({
            ...p,
            variants: parseProductVariants(p),
          })),
          tableMissing: true,
          isDefault: true,
        });
      }
      return NextResponse.json({ error: error.message }, { status: 500 });
    }

    const cleanProducts = (data || []).filter(
      (p: any) =>
        p.category !== "__settings__" &&
        p.id !== "site_settings" &&
        p.id !== "site_vouchers" &&
        p.id !== "site_coupons_500"
    );

    // Merge fallback products with cleanProducts so canonical elements take priority
    // over outdated or missing fields in Supabase
    const fallbackMap = new Map(FALLBACK_PRODUCTS.map((p) => [String(p.id), p]));
    const fallbackSlugMap = new Map(FALLBACK_PRODUCTS.map((p) => [p.slug, p]));
    const seenFallbackIds = new Set<string>();

    const mergedProducts = cleanProducts.map((sp: any) => {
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
        ...fb,
        ...sp,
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

    FALLBACK_PRODUCTS.forEach((fb) => {
      if (!seenFallbackIds.has(String(fb.id))) {
        mergedProducts.push({
          ...fb,
          variants: parseProductVariants(fb),
        });
      }
    });

    return NextResponse.json({ products: mergedProducts, tableMissing: false, isDefault: false });
  } catch (error: any) {
    return NextResponse.json({ error: error.message }, { status: 500 });
  }
}

export async function POST(request: Request) {
  const isAuth = await checkAdminAuth();
  if (!isAuth) {
    return NextResponse.json({ error: "Unauthorized access." }, { status: 401 });
  }

  try {
    const body = await request.json();

    // Rename category across all products in Supabase
    if (body.renameCategory) {
      const { from, to } = body.renameCategory;
      if (!from || !to || !to.trim()) {
        return NextResponse.json({ error: "From and To category names required." }, { status: 400 });
      }
      const supabase = getSupabaseAdmin();
      const { data, error } = await supabase
        .from("products")
        .update({ category: to.trim(), updated_at: new Date().toISOString() })
        .eq("category", from)
        .select();

      if (error) {
        return NextResponse.json({ error: error.message }, { status: 500 });
      }

      return NextResponse.json({ success: true, count: data?.length || 0, updated: data });
    }

    if (!body.id || !body.name || body.price === undefined) {
      return NextResponse.json({ error: "Product ID, name, and price are required." }, { status: 400 });
    }

    const supabase = getSupabaseAdmin();

    // Sanitize payload to valid columns in Supabase
    const allowedColumns = [
      "id",
      "name",
      "slug",
      "price",
      "category",
      "kind",
      "tagline",
      "personality",
      "description",
      "ingredients",
      "notes",
      "badge",
      "image",
      "weight",
      "rating",
      "review_count",
      "is_active",
    ];

    const payload: Record<string, any> = {
      updated_at: new Date().toISOString(),
    };

    for (const col of allowedColumns) {
      if (body[col] !== undefined) {
        payload[col] = body[col];
      }
    }

    if (body.variants && Array.isArray(body.variants) && body.variants.length > 0) {
      const validTiers = body.variants
        .map((v: any) => ({
          pieces: Math.max(1, parseInt(String(v.pieces), 10) || 6),
          price: Math.max(0, parseInt(String(v.price), 10) || 0),
        }))
        .filter((v: any) => v.pieces > 0 && v.price >= 0);

      if (validTiers.length > 0) {
        const baseWeight = (body.weight || payload.weight || "Box of 6 pieces").split("~")[0].trim();
        payload.weight = `${baseWeight} ~ ${validTiers.map((v: any) => `${v.pieces}:${v.price}`).join(",")}`;
        if (!body.price || Number(body.price) <= 0) {
          payload.price = validTiers[0].price;
        }
      }
    }

    payload.price = Math.max(0, parseInt(String(payload.price), 10) || 0);
    payload.category = String(payload.category || "Filled Centres").trim();
    if (!payload.slug || !String(payload.slug).trim()) {
      payload.slug = String(body.name)
        .toLowerCase()
        .replace(/[^a-z0-9]+/g, "-")
        .replace(/^-|-$/g, "") || `chocolate-${Date.now()}`;
    }
    if (payload.is_active === undefined) {
      payload.is_active = true;
    }

    const { data, error } = await supabase
      .from("products")
      .upsert(payload)
      .select()
      .single();

    if (error) {
      return NextResponse.json({ error: error.message }, { status: 500 });
    }

    return NextResponse.json({
      success: true,
      product: {
        ...data,
        variants: parseProductVariants(data),
      },
    });
  } catch (error: any) {
    return NextResponse.json({ error: error.message }, { status: 500 });
  }
}

export async function DELETE(request: Request) {
  const isAuth = await checkAdminAuth();
  if (!isAuth) {
    return NextResponse.json({ error: "Unauthorized access." }, { status: 401 });
  }

  try {
    const { id } = await request.json();
    if (!id) {
      return NextResponse.json({ error: "Product ID required." }, { status: 400 });
    }

    const supabase = getSupabaseAdmin();
    const { error } = await supabase.from("products").delete().eq("id", id);

    if (error) {
      return NextResponse.json({ error: error.message }, { status: 500 });
    }

    return NextResponse.json({ success: true });
  } catch (error: any) {
    return NextResponse.json({ error: error.message }, { status: 500 });
  }
}


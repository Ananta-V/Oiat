import { NextResponse } from "next/server";
import { supabase, getSupabaseAdmin } from "@/lib/supabase";

export const runtime = "nodejs";

export async function POST(request: Request) {
  try {
    const body = await request.json();
    const email = typeof body.email === "string" ? body.email.trim().toLowerCase() : "";
    const password = typeof body.password === "string" ? body.password : "";

    if (!email || !password) {
      return NextResponse.json({ error: "Email and password are required." }, { status: 400 });
    }

    const { data, error } = await supabase.auth.signInWithPassword({
      email,
      password,
    });

    if (error) {
      if (error.message.toLowerCase().includes("email not confirmed")) {
        try {
          const admin = getSupabaseAdmin();
          const { data: usersData } = await admin.auth.admin.listUsers();
          const matchedUser = usersData?.users.find((u) => u.email?.toLowerCase() === email);
          if (matchedUser) {
            await admin.auth.admin.updateUserById(matchedUser.id, { email_confirm: true });
            const retry = await supabase.auth.signInWithPassword({ email, password });
            if (!retry.error) {
              return NextResponse.json({
                success: true,
                user: retry.data.user,
                session: retry.data.session,
                message: "Logged in successfully.",
              });
            }
          }
        } catch {
          // Fall through to error response
        }
      }
      return NextResponse.json({ error: error.message }, { status: 401 });
    }

    return NextResponse.json({
      success: true,
      user: data.user,
      session: data.session,
      message: "Logged in successfully.",
    });
  } catch (error) {
    console.error("[POST /api/auth/login] Error:", error);
    return NextResponse.json({ error: "Failed to sign in. Please try again." }, { status: 500 });
  }
}

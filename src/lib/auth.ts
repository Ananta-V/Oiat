import { supabase } from "./supabase";
import type { User, Session } from "@supabase/supabase-js";

export interface SignUpData {
  email: string;
  password: string;
  fullName: string;
  phone?: string;
}

export interface SignInData {
  email: string;
  password: string;
}

export interface AuthResponse {
  success: boolean;
  user?: User | null;
  session?: Session | null;
  error?: string;
  message?: string;
}

/**
 * Sign up a new customer with email, password, and profile metadata.
 */
export async function signUpUser({ email, password, fullName, phone }: SignUpData): Promise<AuthResponse> {
  try {
    const cleanEmail = email.trim().toLowerCase();
    const cleanName = fullName.trim();

    if (!cleanEmail || !password || !cleanName) {
      return { success: false, error: "Name, email and password are required." };
    }

    if (password.length < 6) {
      return { success: false, error: "Password must be at least 6 characters long." };
    }

    const { data, error } = await supabase.auth.signUp({
      email: cleanEmail,
      password,
      options: {
        data: {
          full_name: cleanName,
          phone: phone?.trim() || "",
        },
      },
    });

    if (error) {
      return { success: false, error: error.message };
    }

    return {
      success: true,
      user: data.user,
      session: data.session,
      message: data.session
        ? "Account created successfully!"
        : "Account created! Please check your email to confirm your account.",
    };
  } catch (err: unknown) {
    const msg = err instanceof Error ? err.message : "Failed to sign up. Please try again.";
    return { success: false, error: msg };
  }
}

/**
 * Sign in an existing customer with email and password.
 */
export async function signInUser({ email, password }: SignInData): Promise<AuthResponse> {
  try {
    const cleanEmail = email.trim().toLowerCase();

    if (!cleanEmail || !password) {
      return { success: false, error: "Please enter your email and password." };
    }

    const { data, error } = await supabase.auth.signInWithPassword({
      email: cleanEmail,
      password,
    });

    if (error) {
      return { success: false, error: error.message };
    }

    return {
      success: true,
      user: data.user,
      session: data.session,
      message: "Welcome back!",
    };
  } catch (err: unknown) {
    const msg = err instanceof Error ? err.message : "Failed to sign in. Please try again.";
    return { success: false, error: msg };
  }
}

/**
 * Sign out the current user session.
 */
export async function signOutUser(): Promise<{ success: boolean; error?: string }> {
  try {
    const { error } = await supabase.auth.signOut();
    if (error) return { success: false, error: error.message };
    return { success: true };
  } catch (err: unknown) {
    const msg = err instanceof Error ? err.message : "Failed to sign out.";
    return { success: false, error: msg };
  }
}

/**
 * Get current authenticated user on the client.
 */
export async function getCurrentUser(): Promise<User | null> {
  try {
    const { data: { user } } = await supabase.auth.getUser();
    return user;
  } catch {
    return null;
  }
}

/**
 * Get current session on the client.
 */
export async function getClientSession(): Promise<Session | null> {
  try {
    const { data: { session } } = await supabase.auth.getSession();
    return session;
  } catch {
    return null;
  }
}

/**
 * Subscribe to Supabase auth state changes.
 */
export function onAuthStateChange(callback: (user: User | null, session: Session | null) => void) {
  const { data: { subscription } } = supabase.auth.onAuthStateChange((_event, session) => {
    callback(session?.user ?? null, session);
  });
  return subscription;
}

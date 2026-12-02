"use client";

import React, { useState, useEffect, useMemo } from "react";
import Link from "next/link";
import "./admin.css";
import {
  Lock,
  Eye,
  EyeOff,
  LogOut,
  Store,
  Download,
  RefreshCw,
  Search,
  Trash2,
  MessageSquare,
  Check,
  Package,
  ShoppingBag,
  Plus,
  Edit,
  X,
  Phone,
  Tag,
  Upload,
  Layers,
  Settings,
  Menu,
} from "lucide-react";

type ProductVariant = {
  pieces: number;
  price: number;
  label?: string;
};

type ProductItem = {
  id: string;
  name: string;
  slug?: string;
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
};

type OrderItem = {
  id: string;
  customer_name: string;
  customer_phone: string;
  customer_email?: string | null;
  delivery_address: string;
  city?: string;
  pincode?: string | null;
  order_notes?: string | null;
  items: Array<{ id: string; name: string; quantity: number; price: number }>;
  total_amount: number;
  payment_method: string;
  transaction_id?: string | null;
  screenshot_url?: string | null;
  status: string;
  created_at: string;
};

type FeedbackItem = {
  id: string;
  name: string;
  email: string;
  context?: string | null;
  rating: number;
  feelings?: string[] | null;
  message: string;
  product_id?: string | null;
  product_name?: string | null;
  created_at: string;
};

type Stats = {
  totalProducts: number;
  totalOrders: number;
  totalFeedback: number;
  averageRating: string;
};

export default function AdminPage() {
  const [isAuthenticated, setIsAuthenticated] = useState<boolean | null>(null);
  const [passwordInput, setPasswordInput] = useState("");
  const [showPassword, setShowPassword] = useState(false);
  const [loginError, setLoginError] = useState("");
  const [isLoggingIn, setIsLoggingIn] = useState(false);

  // Data states
  const [products, setProducts] = useState<ProductItem[]>([]);
  const [orders, setOrders] = useState<OrderItem[]>([]);
  const [feedbacks, setFeedbacks] = useState<FeedbackItem[]>([]);
  const [stats, setStats] = useState<Stats | null>(null);
  const [tableMissing, setTableMissing] = useState(false);
  const [isLoadingData, setIsLoadingData] = useState(false);

  // Tabs & filters
  const [activeTab, setActiveTab] = useState<"products" | "orders" | "feedback" | "settings" | "vouchers">("products");
  const [searchQuery, setSearchQuery] = useState("");
  const [ratingFilter, setRatingFilter] = useState("all");
  const [contextFilter, setContextFilter] = useState("all");
  const [orderStatusFilter, setOrderStatusFilter] = useState("all");
  const [productSearch, setProductSearch] = useState("");
  const [isMobileNavOpen, setIsMobileNavOpen] = useState(false);

  // Vouchers state
  const [vouchers, setVouchers] = useState<{
    id: string;
    code: string;
    discountType: "percentage" | "fixed";
    discountValue: number;
    minOrderAmount: number;
    maxDiscount?: number | null;
    maxClaims?: number | null;
    claimsCount?: number;
    description?: string;
    isActive: boolean;
    usageCount?: number;
    createdAt?: string;
  }[]>([]);
  const [isVoucherModalOpen, setIsVoucherModalOpen] = useState(false);
  const [editingVoucher, setEditingVoucher] = useState<{
    id: string;
    code: string;
    discountType: "percentage" | "fixed";
    discountValue: number;
    minOrderAmount: number;
    maxDiscount?: number | null;
    maxClaims?: number | null;
    claimsCount?: number;
    description?: string;
    isActive: boolean;
  } | null>(null);
  const [isSavingVoucher, setIsSavingVoucher] = useState(false);
  const [voucherForm, setVoucherForm] = useState({
    code: "",
    discountType: "percentage" as "percentage" | "fixed",
    discountValue: 20,
    minOrderAmount: 499,
    maxDiscount: 200 as number | null,
    maxClaims: 30 as number | null,
    description: "",
    isActive: true,
  });

  // Claimed vouchers state
  const [claimedVouchers, setClaimedVouchers] = useState<{
    id: string;
    customerName: string;
    customerEmail: string;
    voucherCode: string;
    discountSummary: string;
    claimedAt: string;
    status: "active" | "scratched";
    scratchedAt?: string;
    notes?: string;
  }[]>([]);
  const [claimSearch, setClaimSearch] = useState("");
  const [isScratchingClaimId, setIsScratchingClaimId] = useState<string | null>(null);

  // 500 Golden Coupons Pool state (guest flat 20% OFF tokens)
  const [couponsPool, setCouponsPool] = useState<{
    total: number;
    claimedCount: number;
    redeemedCount: number;
    availableCount: number;
    coupons: {
      serial: number;
      code: string;
      discountPercent: number;
      status: "available" | "claimed" | "redeemed";
      claimedAt?: string;
      redeemedAt?: string;
    }[];
  }>({
    total: 500,
    claimedCount: 0,
    redeemedCount: 0,
    availableCount: 500,
    coupons: [],
  });
  const [couponPoolSearch, setCouponPoolSearch] = useState("");
  const [couponPoolFilter, setCouponPoolFilter] = useState<"all" | "claimed" | "redeemed" | "available">("claimed");
  const [updatingCouponCode, setUpdatingCouponCode] = useState<string | null>(null);

  // Site settings state (Footer contact links & sample dropdown options)
  const [siteSettings, setSiteSettings] = useState<{
    whatsapp: string;
    instagram: string;
    email: string;
    sampleOptions: string[];
  }>({
    whatsapp: "+91 63036 48554",
    instagram: "@oiai.chocolates",
    email: "hello@oiaichocolates.com",
    sampleOptions: [
      "A little of everything",
      "Secret Crush (Dark & Almond)",
      "Bad Habit (Dark & Cocoa Cashew)",
      "Sweet Surrender (Nutella Centre)",
      "Sugar Rush (Marshmallow & Crisps)",
      "Mixed Signals (White & Dark Marble)",
      "First Love (Plain Milk Chocolate)",
      "Dark Affair (70% Dark Chocolate)",
      "Pocket Mischief (Chocolate Almonds)",
      "Caught Snacking (Chocolate Cashews)",
      "Filled Centres (Filled-centre chocolate)",
      "Milk & Marble (Milk or marble chocolate)",
      "Crunch & Crisps (Crunch & crisps)",
      "Plain Dark (Plain dark chocolate)",
      "Nutty Packs (Chocolate-covered nuts)",
      "Chocolate I tried (A little sample)",
    ],
  });
  const [newSampleOptionInput, setNewSampleOptionInput] = useState("");
  const [isSavingSettings, setIsSavingSettings] = useState(false);
  const [settingsSavedMessage, setSettingsSavedMessage] = useState("");

  // Product edit modal state
  const [editingProduct, setEditingProduct] = useState<ProductItem | null>(null);
  const [productModalTab, setProductModalTab] = useState<"card" | "detail">("card");
  const [isSavingProduct, setIsSavingProduct] = useState(false);

  // Category management state
  const [showCategoryMgr, setShowCategoryMgr] = useState(false);
  const [newCatName, setNewCatName] = useState("");
  const [renameFromCat, setRenameFromCat] = useState("");
  const [renameToCat, setRenameToCat] = useState("");
  const [isRenamingCat, setIsRenamingCat] = useState(false);
  const [customCategories, setCustomCategories] = useState<string[]>([]);
  const [isNewCatMode, setIsNewCatMode] = useState(false);
  const [inlineNewCat, setInlineNewCat] = useState("");

  // Order viewing modal state
  const [viewingOrder, setViewingOrder] = useState<OrderItem | null>(null);

  // Load custom categories from local storage and site-settings
  useEffect(() => {
    try {
      const stored = localStorage.getItem("oiai-admin-categories");
      if (stored) {
        const parsed = JSON.parse(stored);
        if (Array.isArray(parsed)) setCustomCategories(parsed);
      }
    } catch (_) {}
  }, []);

  // Initial Auth Check
  // eslint-disable-next-line react-hooks/exhaustive-deps
  useEffect(() => { checkAuthAndLoad(); }, []);

  // Auto-refresh admin data every 5 seconds
  useEffect(() => {
    if (!isAuthenticated) return;
    const interval = setInterval(() => {
      loadProducts();
      loadOrders();
      loadFeedbacks();
      loadVouchers();
    }, 5000);
    return () => clearInterval(interval);
  }, [isAuthenticated]);

  async function checkAuthAndLoad() {
    setIsLoadingData(true);
    try {
      const res = await fetch("/api/admin/stats");
      if (res.status === 401) {
        setIsAuthenticated(false);
        setIsLoadingData(false);
        return;
      }
      setIsAuthenticated(true);
      const data = await res.json();
      if (data.tableMissing) {
        setTableMissing(true);
      } else {
        setStats(data.stats);
      }
      await Promise.all([loadProducts(), loadOrders(), loadFeedbacks(), loadSettings(), loadVouchers()]);
    } catch (err) {
      console.error(err);
      setIsAuthenticated(false);
    } finally {
      setIsLoadingData(false);
    }
  }

  async function loadSettings() {
    try {
      const res = await fetch("/api/site-settings");
      const data = await res.json();
      if (data) {
        setSiteSettings(prev => ({
          whatsapp: data.whatsapp || prev.whatsapp,
          instagram: data.instagram || prev.instagram,
          email: data.email || prev.email,
          sampleOptions: Array.isArray(data.sampleOptions) && data.sampleOptions.length > 0
            ? data.sampleOptions
            : prev.sampleOptions,
        }));
        if (Array.isArray(data.categories) && data.categories.length > 0) {
          setCustomCategories(prev => {
            const combined = Array.from(new Set([...prev, ...data.categories]));
            try { localStorage.setItem("oiai-admin-categories", JSON.stringify(combined)); } catch (_) {}
            return combined;
          });
        }
      }
    } catch (e) {
      console.error("Failed loading site settings", e);
    }
  }

  function handleAddSampleOption() {
    const trimmed = newSampleOptionInput.trim();
    if (!trimmed) return;
    const current = siteSettings.sampleOptions || [];
    if (current.includes(trimmed)) {
      alert("This option already exists in the list.");
      return;
    }
    setSiteSettings({
      ...siteSettings,
      sampleOptions: [...current, trimmed],
    });
    setNewSampleOptionInput("");
  }

  function handleRemoveSampleOption(index: number) {
    const current = siteSettings.sampleOptions || [];
    setSiteSettings({
      ...siteSettings,
      sampleOptions: current.filter((_, i) => i !== index),
    });
  }

  async function handleSaveSettings(e: React.FormEvent) {
    e.preventDefault();
    setIsSavingSettings(true);
    setSettingsSavedMessage("");
    try {
      const res = await fetch("/api/site-settings", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(siteSettings),
      });
      const data = await res.json();
      if (!res.ok) {
        alert("Failed to save settings: " + (data.error || "Unknown error"));
      } else {
        setSettingsSavedMessage("Settings and sample options updated successfully! They will appear immediately on the storefront.");
        setTimeout(() => setSettingsSavedMessage(""), 5000);
      }
    } catch (err: any) {
      alert("Error saving settings: " + err.message);
    } finally {
      setIsSavingSettings(false);
    }
  }

  async function loadProducts() {
    try {
      const res = await fetch("/api/admin/products");
      const data = await res.json();
      if (data.products) {
        setProducts(
          data.products.filter(
            (p: any) =>
              p.category !== "__settings__" &&
              p.id !== "site_settings" &&
              p.id !== "site_vouchers" &&
              p.id !== "site_coupons_500"
          )
        );
      }
    } catch (e) {
      console.error("Failed loading products", e);
    }
  }

  async function loadOrders() {
    try {
      const res = await fetch("/api/admin/orders");
      const data = await res.json();
      if (data.orders) {
        setOrders(data.orders);
      }
    } catch (e) {
      console.error("Failed loading orders", e);
    }
  }

  async function loadFeedbacks() {
    try {
      const res = await fetch("/api/admin/feedback");
      const data = await res.json();
      if (data.feedback) {
        setFeedbacks(data.feedback);
      }
    } catch (e) {
      console.error("Failed loading feedback", e);
    }
  }

  async function loadVouchers() {
    try {
      const res = await fetch("/api/admin/vouchers");
      const data = await res.json();
      if (data.vouchers) {
        setVouchers(data.vouchers);
      }
    } catch (e) {
      console.error("Failed loading vouchers", e);
    }
    loadClaimedVouchers();
    loadCoupons500();
  }

  async function loadCoupons500() {
    try {
      const res = await fetch("/api/admin/coupons");
      const data = await res.json();
      if (res.ok && Array.isArray(data.coupons)) {
        setCouponsPool(data);
      }
    } catch (e) {
      console.error("Failed loading 500 coupons pool", e);
    }
  }

  async function handleToggleCoupon500(code: string, action: "redeem" | "restore") {
    setUpdatingCouponCode(code);
    try {
      const res = await fetch("/api/admin/coupons", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ code, action }),
      });
      if (res.ok) {
        await loadCoupons500();
      }
    } catch (e) {
      console.error("Failed updating coupon status", e);
    } finally {
      setUpdatingCouponCode(null);
    }
  }

  function handleExportCoupons500Csv() {
    const header = "Serial,Code,Discount,Status,ClaimedAt,RedeemedAt";
    const rows = couponsPool.coupons.map(
      (c) =>
        `${String(c.serial).padStart(3, "0")},${c.code},${c.discountPercent}%,${c.status},${c.claimedAt || ""},${c.redeemedAt || ""}`
    );
    const csv = [header, ...rows].join("\n");
    const blob = new Blob([csv], { type: "text/csv;charset=utf-8;" });
    const url = URL.createObjectURL(blob);
    const a = document.createElement("a");
    a.href = url;
    a.download = "oiai-500-coupons.csv";
    document.body.appendChild(a);
    a.click();
    document.body.removeChild(a);
    URL.revokeObjectURL(url);
  }

  async function loadClaimedVouchers() {
    try {
      const res = await fetch("/api/admin/vouchers/claims");
      const data = await res.json();
      if (data.claims) {
        setClaimedVouchers(data.claims);
      }
    } catch (e) {
      console.error("Failed loading claimed vouchers", e);
    }
  }

  async function handleScratchClaim(claim: {
    id: string;
    customerName: string;
    customerEmail: string;
    voucherCode: string;
  }) {
    if (!confirm(`Scratch off voucher ${claim.voucherCode} for ${claim.customerName} (${claim.customerEmail})? This marks it as redeemed so it cannot be used again.`)) {
      return;
    }

    setIsScratchingClaimId(claim.id);
    // Optimistic UI update so numbers sync instantly
    setClaimedVouchers((prev) =>
      prev.map((c) =>
        c.id === claim.id
          ? { ...c, status: "scratched", scratchedAt: new Date().toISOString(), notes: `Scratched off for ${claim.customerName}` }
          : c
      )
    );

    try {
      const res = await fetch("/api/admin/vouchers/claims", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          id: claim.id,
          action: "scratch",
          notes: `Scratched off for ${claim.customerName}`,
        }),
      });

      if (!res.ok) {
        const err = await res.json();
        throw new Error(err.error || "Failed to scratch off voucher.");
      }

      await Promise.all([loadClaimedVouchers(), loadVouchers()]);
    } catch (err: unknown) {
      await loadClaimedVouchers();
      alert(err instanceof Error ? err.message : "Error scratching off voucher.");
    } finally {
      setIsScratchingClaimId(null);
    }
  }

  async function handleRestoreClaim(claim: {
    id: string;
    customerName: string;
    customerEmail: string;
    voucherCode: string;
  }) {
    setIsScratchingClaimId(claim.id);
    // Optimistic UI update
    setClaimedVouchers((prev) =>
      prev.map((c) => (c.id === claim.id ? { ...c, status: "active", scratchedAt: undefined } : c))
    );

    try {
      const res = await fetch("/api/admin/vouchers/claims", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ id: claim.id, action: "restore" }),
      });

      if (!res.ok) {
        const err = await res.json();
        throw new Error(err.error || "Failed to restore voucher.");
      }

      await Promise.all([loadClaimedVouchers(), loadVouchers()]);
    } catch (err: unknown) {
      await loadClaimedVouchers();
      alert(err instanceof Error ? err.message : "Error restoring voucher.");
    } finally {
      setIsScratchingClaimId(null);
    }
  }

  function handleOpenCreateVoucher() {
    setEditingVoucher(null);
    setVoucherForm({
      code: `OOPS-${Math.random().toString(36).substring(2, 8).toUpperCase()}`,
      discountType: "percentage",
      discountValue: 20,
      minOrderAmount: 499,
      maxDiscount: 200,
      maxClaims: 30,
      description: "20% OFF on handcrafted chocolates",
      isActive: true,
    });
    setIsVoucherModalOpen(true);
  }

  function handleOpenEditVoucher(v: any) {
    setEditingVoucher(v);
    setVoucherForm({
      code: v.code,
      discountType: v.discountType,
      discountValue: v.discountValue,
      minOrderAmount: v.minOrderAmount,
      maxDiscount: v.maxDiscount || null,
      maxClaims: v.maxClaims ?? 30,
      description: v.description || "",
      isActive: v.isActive,
    });
    setIsVoucherModalOpen(true);
  }

  async function handleSaveVoucher(e: React.FormEvent) {
    e.preventDefault();
    setIsSavingVoucher(true);

    try {
      const method = editingVoucher ? "PUT" : "POST";
      const payload = editingVoucher
        ? { id: editingVoucher.id, ...voucherForm }
        : voucherForm;

      const res = await fetch("/api/admin/vouchers", {
        method,
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(payload),
      });

      if (!res.ok) {
        const err = await res.json();
        throw new Error(err.error || "Failed to save voucher.");
      }

      await loadVouchers();
      setIsVoucherModalOpen(false);
    } catch (err: unknown) {
      const msg = err instanceof Error ? err.message : "Failed to save voucher.";
      alert(msg);
    } finally {
      setIsSavingVoucher(false);
    }
  }

  async function handleToggleVoucher(v: any) {
    try {
      await fetch("/api/admin/vouchers", {
        method: "PUT",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ id: v.id, isActive: !v.isActive }),
      });
      await loadVouchers();
    } catch (err) {
      console.error("Failed toggling voucher", err);
    }
  }

  async function handleDeleteVoucher(v: any) {
    if (!confirm(`Are you sure you want to delete voucher ${v.code}?`)) return;

    // Optimistically remove from state immediately
    setVouchers((prev) =>
      prev.filter((item) => item.id !== v.id && item.code.toUpperCase() !== v.code.toUpperCase())
    );

    try {
      await fetch(`/api/admin/vouchers?id=${encodeURIComponent(v.id)}&code=${encodeURIComponent(v.code)}`, {
        method: "DELETE",
      });
      await Promise.all([loadVouchers(), loadClaimedVouchers()]);
    } catch (err) {
      console.error("Failed deleting voucher", err);
      await loadVouchers();
    }
  }

  async function handleLogin(e: React.FormEvent) {
    e.preventDefault();
    setLoginError("");
    setIsLoggingIn(true);

    try {
      const res = await fetch("/api/admin/login", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ password: passwordInput }),
      });
      const data = await res.json();

      if (!res.ok) {
        setLoginError(data.error || "Incorrect admin password.");
        setIsLoggingIn(false);
        return;
      }

      setIsAuthenticated(true);
      setPasswordInput("");
      await checkAuthAndLoad();
    } catch {
      setLoginError("Could not verify password. Please try again.");
    } finally {
      setIsLoggingIn(false);
    }
  }

  async function handleLogout() {
    await fetch("/api/admin/logout", { method: "POST" });
    setIsAuthenticated(false);
  }

  async function handleSaveProduct(e: React.FormEvent) {
    e.preventDefault();
    if (!editingProduct) return;
    setIsSavingProduct(true);

    try {
      const trimmedCat = (editingProduct.category || "Filled Centres").trim();
      const safeSlug = (editingProduct.slug && editingProduct.slug.trim())
        ? editingProduct.slug.trim()
        : editingProduct.name.toLowerCase().replace(/[^a-z0-9]+/g, "-").replace(/^-|-$/g, "") || `chocolate-${Date.now()}`;

      // Automatically register new custom category to customCategories and persist
      if (trimmedCat && !allCategories.includes(trimmedCat)) {
        const updatedCats = Array.from(new Set([...customCategories, trimmedCat]));
        setCustomCategories(updatedCats);
        try { localStorage.setItem("oiai-admin-categories", JSON.stringify(updatedCats)); } catch (_) {}
        try {
          fetch("/api/site-settings", {
            method: "POST",
            headers: { "Content-Type": "application/json" },
            body: JSON.stringify({ ...siteSettings, categories: updatedCats }),
          }).catch(() => {});
        } catch (_) {}
      }

      const productToSave = {
        ...editingProduct,
        category: trimmedCat,
        slug: safeSlug,
      };

      const res = await fetch("/api/admin/products", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(productToSave),
      });

      if (!res.ok) {
        const data = await res.json();
        alert(data.error || "Failed to save product");
        return;
      }

      await loadProducts();
      setEditingProduct(null);
      setIsNewCatMode(false);
      setInlineNewCat("");
    } catch (err) {
      console.error(err);
      alert("Error saving product changes");
    } finally {
      setIsSavingProduct(false);
    }
  }

  async function handleUpdateOrderStatus(orderId: string, newStatus: string) {
    try {
      const res = await fetch("/api/admin/orders", {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ id: orderId, status: newStatus }),
      });
      if (res.ok) {
        setOrders((prev) =>
          prev.map((o) => (o.id === orderId ? { ...o, status: newStatus } : o))
        );
        if (viewingOrder && viewingOrder.id === orderId) {
          setViewingOrder({ ...viewingOrder, status: newStatus });
        }
      }
    } catch (e) {
      console.error("Failed to update status", e);
    }
  }

  async function handleDeleteFeedback(id: string) {
    if (!confirm("Permanently delete this taste note?")) return;
    try {
      const res = await fetch("/api/admin/feedback", {
        method: "DELETE",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ id }),
      });
      if (res.ok) {
        setFeedbacks((prev) => prev.filter((f) => f.id !== id));
      }
    } catch (e) {
      console.error("Failed deleting feedback", e);
    }
  }

  function handleDeviceImageUpload(e: React.ChangeEvent<HTMLInputElement>) {
    const file = e.target.files?.[0];
    if (file && editingProduct) {
      const reader = new FileReader();
      reader.onload = (event) => {
        const base64 = String(event.target?.result || "");
        setEditingProduct({ ...editingProduct, image: base64 });
      };
      reader.readAsDataURL(file);
    }
  }

  async function handleCreateCategory() {
    const trimmed = newCatName.trim();
    if (!trimmed) {
      alert("Please enter a category name");
      return;
    }
    if (allCategories.includes(trimmed)) {
      alert(`Category "${trimmed}" already exists.`);
      return;
    }
    const updated = [...customCategories, trimmed];
    setCustomCategories(updated);
    try {
      localStorage.setItem("oiai-admin-categories", JSON.stringify(updated));
    } catch (_) {}
    setNewCatName("");
    try {
      await fetch("/api/site-settings", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ ...siteSettings, categories: updated }),
      });
    } catch (_) {}
    alert(`Category "${trimmed}" created! You can now select it when adding or editing products.`);
  }

  async function handleDeleteCategory(catToDelete: string) {
    const inUse = products.filter((p) => p.category === catToDelete).length;
    if (inUse > 0) {
      alert(`Category "${catToDelete}" is currently assigned to ${inUse} product(s). Please reassign those products before removing it.`);
      return;
    }
    const updated = customCategories.filter((c) => c !== catToDelete);
    setCustomCategories(updated);
    try {
      localStorage.setItem("oiai-admin-categories", JSON.stringify(updated));
    } catch (_) {}
    try {
      await fetch("/api/site-settings", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ ...siteSettings, categories: updated }),
      });
    } catch (_) {}
  }

  async function handleRenameCategory() {
    const from = renameFromCat.trim();
    const to = renameToCat.trim();
    if (!from || !to) {
      alert("Please select a category and enter the new name.");
      return;
    }
    if (from === to) {
      alert("Old and new category names are the same.");
      return;
    }
    setIsRenamingCat(true);
    try {
      const res = await fetch("/api/admin/products", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          renameCategory: { from, to },
        }),
      });
      const data = await res.json();
      if (!res.ok || data.error) {
        throw new Error(data.error || "Failed renaming category");
      }

      // Update customCategories in state, local storage, and site-settings
      const updatedCats = customCategories.map((c) => (c === from ? to : c));
      if (!updatedCats.includes(to)) updatedCats.push(to);
      setCustomCategories(updatedCats);
      try {
        localStorage.setItem("oiai-admin-categories", JSON.stringify(updatedCats));
      } catch (_) {}
      try {
        fetch("/api/site-settings", {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({ ...siteSettings, categories: updatedCats }),
        }).catch(() => {});
      } catch (_) {}

      await loadProducts();
      setRenameFromCat("");
      setRenameToCat("");
      alert(`Renamed category "${from}" to "${to}" across ${data.count || 0} product(s).`);
    } catch (e: any) {
      console.error("Rename failed", e);
      alert(e.message || "Could not rename category.");
    } finally {
      setIsRenamingCat(false);
    }
  }

  function exportFeedbacksCsv() {
    if (!feedbacks.length) return;
    const headers = ["ID", "Name", "Email", "Context", "Rating", "Feelings", "Message", "Product", "Date"];
    const rows = feedbacks.map((f) => [
      f.id,
      `"${f.name.replace(/"/g, '""')}"`,
      `"${f.email.replace(/"/g, '""')}"`,
      `"${(f.context || "").replace(/"/g, '""')}"`,
      f.rating,
      `"${(f.feelings || []).join(", ").replace(/"/g, '""')}"`,
      `"${(f.message || "").replace(/"/g, '""')}"`,
      `"${(f.product_name || "").replace(/"/g, '""')}"`,
      `"${new Date(f.created_at).toLocaleString()}"`,
    ]);
    const csvContent = "data:text/csv;charset=utf-8," + [headers.join(","), ...rows.map((e) => e.join(","))].join("\n");
    const encodedUri = encodeURI(csvContent);
    const link = document.createElement("a");
    link.setAttribute("href", encodedUri);
    link.setAttribute("download", `oiai-feedback-${new Date().toISOString().slice(0, 10)}.csv`);
    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);
  }

  // All distinct categories (products + standard menu + custom categories)
  const allCategories = useMemo(() => {
    const cats = new Set<string>();
    products.forEach((p) => {
      if (p.category) cats.add(p.category.trim());
    });
    ["Filled Centres", "Crunch & Crisps", "Milk & Marble", "Plain Dark", "Nutty Packs"].forEach((c) => cats.add(c));
    customCategories.forEach((c) => {
      if (c && c.trim()) cats.add(c.trim());
    });
    return Array.from(cats);
  }, [products, customCategories]);

  // Filtered products
  const filteredProducts = useMemo(() => {
    return products.filter((p) => {
      if (!productSearch) return true;
      const q = productSearch.toLowerCase();
      return (
        p.name.toLowerCase().includes(q) ||
        (p.category && p.category.toLowerCase().includes(q)) ||
        (p.description && p.description.toLowerCase().includes(q))
      );
    });
  }, [products, productSearch]);

  // Filtered orders
  const filteredOrders = useMemo(() => {
    return orders.filter((o) => {
      const matchStatus = orderStatusFilter === "all" || o.status === orderStatusFilter;
      if (!matchStatus) return false;
      if (!searchQuery) return true;
      const q = searchQuery.toLowerCase();
      return (
        o.id.toLowerCase().includes(q) ||
        o.customer_name.toLowerCase().includes(q) ||
        o.customer_phone.includes(q) ||
        (o.customer_email && o.customer_email.toLowerCase().includes(q)) ||
        (o.transaction_id && o.transaction_id.toLowerCase().includes(q))
      );
    });
  }, [orders, orderStatusFilter, searchQuery]);

  // Filtered feedbacks
  const filteredFeedbacks = useMemo(() => {
    return feedbacks.filter((f) => {
      const matchRating = ratingFilter === "all" || String(f.rating) === ratingFilter;
      const matchContext = contextFilter === "all" || (f.context || "general") === contextFilter;
      if (!matchRating || !matchContext) return false;
      if (!searchQuery) return true;
      const q = searchQuery.toLowerCase();
      return (
        f.name.toLowerCase().includes(q) ||
        f.email.toLowerCase().includes(q) ||
        f.message.toLowerCase().includes(q) ||
        (f.product_name && f.product_name.toLowerCase().includes(q))
      );
    });
  }, [feedbacks, ratingFilter, contextFilter, searchQuery]);

  // Loading Screen
  if (isAuthenticated === null || isLoadingData) {
    return (
      <div className="admin-login-wrapper">
        <div style={{ textAlign: "center" }}>
          <div className="admin-login-brand" style={{ animation: "pulse 1.5s infinite" }}>
            OiAI
          </div>
          <p style={{ marginTop: 16, color: "#dfc58b", fontSize: 14 }}>Connecting to OiAI Studio…</p>
        </div>
      </div>
    );
  }

  // Login Screen
  if (!isAuthenticated) {
    return (
      <div className="admin-login-wrapper">
        <div className="admin-login-card">
          <div className="admin-login-brand">OiAI</div>
          <h1 className="admin-login-title">Atelier Admin Access</h1>
          <p className="admin-login-subtitle">
            Manage your homemade chocolate catalogue, view customer orders &amp; verify payments.
          </p>

          <form onSubmit={handleLogin} className="admin-login-form">
            <div className="admin-form-group">
              <label>Admin Passcode</label>
              <div className="admin-input-wrap">
                <input
                  type={showPassword ? "text" : "password"}
                  className="admin-input"
                  placeholder="Enter admin password…"
                  value={passwordInput}
                  onChange={(e) => setPasswordInput(e.target.value)}
                  autoFocus
                  required
                />
                <button
                  type="button"
                  className="admin-input-btn"
                  onClick={() => setShowPassword(!showPassword)}
                >
                  {showPassword ? <EyeOff size={16} /> : <Eye size={16} />}
                </button>
              </div>
            </div>

            {loginError && <div className="admin-error-box">{loginError}</div>}

            <button type="submit" className="admin-btn-gold" disabled={isLoggingIn}>
              {isLoggingIn ? (
                <>
                  <RefreshCw size={15} className="admin-spin" />
                  <span>Verifying…</span>
                </>
              ) : (
                <>
                  <Lock size={15} />
                  <span>Unlock Studio Dashboard</span>
                </>
              )}
            </button>
          </form>

          <div className="admin-login-hint">
            Protected by <code style={{ color: "#c6a15b" }}>ADMIN_PASSWORD</code>. Configure your password in <code>.env.local</code> or Vercel environment variables.
          </div>
        </div>
      </div>
    );
  }

  return (
    <div className="admin-root">
      {/* HEADER */}
      <header className="admin-header">
        <div className="admin-header-left">
          <div className="admin-header-title">
            <span>OiAI Atelier Studio</span>
            <h2>Products, Orders &amp; Operations</h2>
          </div>
          <div className="admin-badges-row">
            <span className={`admin-badge ${tableMissing ? "admin-badge-warning" : "admin-badge-success"}`}>
              <span className="admin-dot" />
              {tableMissing ? "Supabase (Tables Pending)" : "Supabase Live"}
            </span>
            <span className="admin-badge admin-badge-neutral">
              <Lock size={11} /> Password Secured
            </span>
          </div>
        </div>

        <div className="admin-header-actions">
          <button
            type="button"
            className="admin-mobile-menu-btn"
            onClick={() => setIsMobileNavOpen(true)}
            aria-label="Open navigation sidebar"
          >
            <Menu size={16} />
            <span>Menu</span>
          </button>
          <Link href="/" className="admin-btn-outline" target="_blank">
            <Store size={14} /> Storefront
          </Link>
          <button onClick={handleLogout} className="admin-btn-danger" type="button">
            <LogOut size={14} /> Log out
          </button>
        </div>
      </header>

      {/* MOBILE SIDEBAR DRAWER */}
      <div
        className={`admin-mobile-drawer ${isMobileNavOpen ? "open" : ""}`}
        role="dialog"
        aria-modal="true"
        aria-label="Admin Navigation"
      >
        <div className="admin-drawer-header">
          <div className="admin-drawer-brand">
            <div className="admin-drawer-logo">🍫</div>
            <div>
              <h3 style={{ margin: 0, fontSize: 16, color: "#f6f0e6" }}>OiAI Studio</h3>
              <p style={{ margin: 0, fontSize: 11, color: "#a89a8c" }}>Admin &amp; Operations</p>
            </div>
          </div>
          <button
            type="button"
            className="admin-drawer-close"
            onClick={() => setIsMobileNavOpen(false)}
            aria-label="Close menu"
          >
            <X size={18} />
          </button>
        </div>

        <div className="admin-drawer-nav">
          <button
            type="button"
            className={`admin-drawer-item ${activeTab === "products" ? "active" : ""}`}
            onClick={() => {
              setActiveTab("products");
              setIsMobileNavOpen(false);
            }}
          >
            <Package size={17} />
            <span>Products</span>
            <span className="admin-drawer-badge">{products.length}</span>
          </button>

          <button
            type="button"
            className={`admin-drawer-item ${activeTab === "orders" ? "active" : ""}`}
            onClick={() => {
              setActiveTab("orders");
              setIsMobileNavOpen(false);
            }}
          >
            <ShoppingBag size={17} />
            <span>Orders</span>
            <span className="admin-drawer-badge">{orders.length}</span>
          </button>

          <button
            type="button"
            className={`admin-drawer-item ${activeTab === "feedback" ? "active" : ""}`}
            onClick={() => {
              setActiveTab("feedback");
              setIsMobileNavOpen(false);
            }}
          >
            <MessageSquare size={17} />
            <span>Taste Notes &amp; Feedback</span>
            <span className="admin-drawer-badge">{feedbacks.length}</span>
          </button>

          <button
            type="button"
            className={`admin-drawer-item ${activeTab === "settings" ? "active" : ""}`}
            onClick={() => {
              setActiveTab("settings");
              setIsMobileNavOpen(false);
            }}
          >
            <Settings size={17} />
            <span>Settings &amp; Samples</span>
          </button>

          <button
            type="button"
            className={`admin-drawer-item ${activeTab === "vouchers" ? "active" : ""}`}
            onClick={() => {
              setActiveTab("vouchers");
              setIsMobileNavOpen(false);
            }}
          >
            <Tag size={17} />
            <span>Vouchers &amp; Claims</span>
            <span className="admin-drawer-badge">{vouchers.length}</span>
          </button>
        </div>

        <div className="admin-drawer-footer">
          <Link
            href="/"
            target="_blank"
            className="admin-drawer-footer-link"
            onClick={() => setIsMobileNavOpen(false)}
          >
            <Store size={15} /> Storefront
          </Link>
          <button
            type="button"
            className="admin-drawer-logout-btn"
            onClick={() => {
              setIsMobileNavOpen(false);
              handleLogout();
            }}
          >
            <LogOut size={15} /> Log out
          </button>
        </div>
      </div>

      {/* BACKDROP OVERLAY */}
      {isMobileNavOpen && (
        <div
          className="admin-mobile-backdrop"
          onClick={() => setIsMobileNavOpen(false)}
        />
      )}

      <main className="admin-container">
        {/* METRICS / STATS CARDS */}
        <div className="admin-stats-grid">
          <div className="admin-stat-card">
            <div className="admin-stat-label">
              <span>Orders Placed</span>
              <ShoppingBag size={16} />
            </div>
            <div className="admin-stat-value">{orders.length}</div>
            <div className="admin-stat-sub">Customer UPI orders</div>
          </div>

          <div className="admin-stat-card">
            <div className="admin-stat-label">
              <span>Total Revenue</span>
              <span style={{ color: "#c6a15b", fontWeight: 700 }}>₹</span>
            </div>
            <div className="admin-stat-value">
              ₹{orders.reduce((acc, o) => acc + (o.total_amount || 0), 0).toLocaleString("en-IN")}
            </div>
            <div className="admin-stat-sub">Received &amp; pending</div>
          </div>

          <div className="admin-stat-card">
            <div className="admin-stat-label">
              <span>Chocolate Menu</span>
              <Package size={16} />
            </div>
            <div className="admin-stat-value">{products.length}</div>
            <div className="admin-stat-sub">Items in catalogue</div>
          </div>

          <div className="admin-stat-card">
            <div className="admin-stat-label">
              <span>Taste Notes</span>
              <MessageSquare size={16} />
            </div>
            <div className="admin-stat-value">{stats ? stats.totalFeedback : feedbacks.length}</div>
            <div className="admin-stat-sub">Customer reviews</div>
          </div>
        </div>

        {/* TABS - Strictly 3 Tabs */}
        <div className="admin-tabs" role="tablist">
          <button
            type="button"
            className={`admin-tab ${activeTab === "products" ? "active" : ""}`}
            onClick={() => setActiveTab("products")}
          >
            <Package size={15} />
            <span>Products</span>
            <span className="admin-tab-count">{products.length}</span>
          </button>

          <button
            type="button"
            className={`admin-tab ${activeTab === "orders" ? "active" : ""}`}
            onClick={() => setActiveTab("orders")}
          >
            <ShoppingBag size={15} />
            <span>Orders</span>
            <span className="admin-tab-count">{orders.length}</span>
          </button>

          <button
            type="button"
            className={`admin-tab ${activeTab === "feedback" ? "active" : ""}`}
            onClick={() => setActiveTab("feedback")}
          >
            <MessageSquare size={15} />
            <span>Customer Feedback</span>
            <span className="admin-tab-count">{feedbacks.length}</span>
          </button>

          <button
            type="button"
            className={`admin-tab ${activeTab === "settings" ? "active" : ""}`}
            onClick={() => setActiveTab("settings")}
          >
            <Settings size={15} />
            <span>Settings &amp; Samples</span>
          </button>

          <button
            type="button"
            className={`admin-tab ${activeTab === "vouchers" ? "active" : ""}`}
            onClick={() => setActiveTab("vouchers")}
          >
            <Tag size={15} />
            <span>Vouchers</span>
            <span className="admin-tab-count">{vouchers.length}</span>
          </button>
        </div>

        {/* ================= TAB 1: PRODUCTS ================= */}
        {activeTab === "products" && (
          <section>
            <div className="admin-toolbar">
              <div className="admin-toolbar-left">
                <div className="admin-search-wrap">
                  <Search size={14} className="admin-search-icon" />
                  <input
                    type="text"
                    className="admin-search-input"
                    placeholder="Search chocolate items…"
                    value={productSearch}
                    onChange={(e) => setProductSearch(e.target.value)}
                  />
                </div>

                <button
                  type="button"
                  className={`admin-btn-outline ${showCategoryMgr ? "active" : ""}`}
                  onClick={() => setShowCategoryMgr(!showCategoryMgr)}
                >
                  <Tag size={13} />
                  <span>Manage Categories ({allCategories.length})</span>
                </button>
              </div>

              <div className="admin-toolbar-right">
                <button
                  onClick={() => {
                    setIsNewCatMode(false);
                    setInlineNewCat("");
                    setEditingProduct({
                      id: String(Date.now()),
                      name: "",
                      slug: "",
                      price: 349,
                      category: allCategories[0] || "Filled Centres",
                      kind: "DARK CHOCOLATE",
                      tagline: "",
                      personality: "",
                      description: "",
                      ingredients: "",
                      notes: "",
                      badge: "SMALL BATCH",
                      image: "/images/oiai/photo-milkPralines-02cd3864aed0.jpg",
                      weight: "Box of 6 pieces (120g)",
                      is_active: true,
                      variants: [
                        { pieces: 3, price: 180 },
                        { pieces: 6, price: 349 },
                        { pieces: 12, price: 680 },
                      ],
                    });
                    setProductModalTab("card");
                  }}
                  className="admin-btn-gold"
                  type="button"
                >
                  <Plus size={15} />
                  <span>Add New Chocolate</span>
                </button>
              </div>
            </div>

            {/* CATEGORY MANAGER BAR */}
            {showCategoryMgr && (
              <div className="admin-category-mgr">
                <div style={{ flex: 1, minWidth: 260 }}>
                  <label style={{ fontSize: 11, fontWeight: 700, color: "#dfc58b", display: "block", marginBottom: 6 }}>
                    + Create New Category
                  </label>
                  <div style={{ display: "flex", gap: 8 }}>
                    <input
                      type="text"
                      className="admin-input"
                      style={{ height: 34 }}
                      placeholder="e.g. Seasonal Gift Hampers"
                      value={newCatName}
                      onChange={(e) => setNewCatName(e.target.value)}
                      onKeyDown={(e) => {
                        if (e.key === "Enter") {
                          e.preventDefault();
                          handleCreateCategory();
                        }
                      }}
                    />
                    <button
                      type="button"
                      className="admin-btn-gold"
                      style={{ padding: "0 14px", height: 34, fontSize: 12, whiteSpace: "nowrap" }}
                      onClick={handleCreateCategory}
                    >
                      + Create Category
                    </button>
                  </div>
                </div>

                <div style={{ flex: 1.2, minWidth: 300, borderLeft: "1px solid rgba(198, 161, 91, 0.2)", paddingLeft: 16 }}>
                  <label style={{ fontSize: 11, fontWeight: 700, color: "#dfc58b", display: "block", marginBottom: 6 }}>
                    Rename Category (across all products)
                  </label>
                  <div style={{ display: "flex", gap: 8 }}>
                    <select
                      className="admin-select"
                      style={{ height: 34, fontSize: 12 }}
                      value={renameFromCat}
                      onChange={(e) => setRenameFromCat(e.target.value)}
                    >
                      <option value="">Select Category…</option>
                      {allCategories.map((c) => (
                        <option key={c} value={c}>{c}</option>
                      ))}
                    </select>
                    <input
                      type="text"
                      className="admin-input"
                      style={{ height: 34 }}
                      placeholder="New Name…"
                      value={renameToCat}
                      onChange={(e) => setRenameToCat(e.target.value)}
                      onKeyDown={(e) => {
                        if (e.key === "Enter") {
                          e.preventDefault();
                          handleRenameCategory();
                        }
                      }}
                    />
                    <button
                      type="button"
                      className="admin-btn-outline"
                      style={{ height: 34, fontSize: 12, whiteSpace: "nowrap" }}
                      disabled={isRenamingCat}
                      onClick={handleRenameCategory}
                    >
                      {isRenamingCat ? "Renaming…" : "Rename"}
                    </button>
                  </div>
                </div>

                <div style={{ width: "100%", marginTop: 12, paddingTop: 10, borderTop: "1px solid rgba(198, 161, 91, 0.15)", display: "flex", flexWrap: "wrap", alignItems: "center", gap: 8 }}>
                  <span style={{ fontSize: 11, color: "rgba(223, 197, 139, 0.8)", fontWeight: 600 }}>Active Categories:</span>
                  {allCategories.map((cat) => {
                    const pCount = products.filter((p) => p.category === cat).length;
                    const isCustom = customCategories.includes(cat);
                    return (
                      <span
                        key={cat}
                        style={{
                          display: "inline-flex",
                          alignItems: "center",
                          gap: 6,
                          background: "rgba(198, 161, 91, 0.1)",
                          border: "1px solid rgba(198, 161, 91, 0.25)",
                          padding: "3px 8px",
                          borderRadius: 12,
                          fontSize: 11,
                          color: "#f4e7cc",
                        }}
                      >
                        <span>{cat}</span>
                        <span style={{ fontSize: 10, background: "rgba(0,0,0,0.3)", padding: "1px 5px", borderRadius: 8, color: "#dfc58b" }}>{pCount}</span>
                        {isCustom && pCount === 0 && (
                          <button
                            type="button"
                            onClick={() => handleDeleteCategory(cat)}
                            style={{ background: "none", border: "none", color: "#e57373", cursor: "pointer", padding: "0 2px", fontSize: 12, lineHeight: 1 }}
                            title={`Remove unused category "${cat}"`}
                          >
                            ×
                          </button>
                        )}
                      </span>
                    );
                  })}
                </div>
              </div>
            )}

            {/* PRODUCT GRID (COMPACT ROWS & COLUMNS) */}
            {filteredProducts.length === 0 ? (
              <div className="admin-empty-state">
                <Package size={40} />
                <h4>No chocolate items found</h4>
                <p>Add custom chocolate pieces using the button above.</p>
              </div>
            ) : (
              <div className="admin-product-grid">
                {filteredProducts.map((p) => (
                  <div className="admin-product-card" key={p.id}>
                    <div className="admin-product-img-box">
                      {/* eslint-disable-next-line @next/next/no-img-element */}
                      <img
                        src={p.image}
                        alt={p.name}
                        className="admin-product-thumb"
                        onError={(e) => {
                          (e.target as HTMLImageElement).src = "/images/oiai/photo-milkPralines-02cd3864aed0.jpg";
                        }}
                      />
                    </div>
                    <div className="admin-product-body">
                      <div className="admin-product-header-row">
                        <span className="admin-product-cat-tag">{p.category}</span>
                        {p.is_active === false && (
                          <span className="admin-badge" style={{ background: "rgba(139,32,16,0.3)", color: "#ff8c7a", fontSize: 9, padding: "2px 6px" }}>
                            Inactive
                          </span>
                        )}
                      </div>
                      <div className="admin-product-header-row" style={{ marginTop: 2 }}>
                        <h4>{p.name}</h4>
                        <span className="admin-badge admin-badge-gold" style={{ fontSize: 9 }}>{p.badge || "SMALL BATCH"}</span>
                      </div>
                      {p.tagline && <p className="admin-product-tagline">“{p.tagline}”</p>}

                      <div className="admin-product-footer" style={{ alignItems: "flex-start" }}>
                        <div>
                          <div className="admin-product-price">
                            ₹{p.price}
                            <small>{p.weight ? `· ${p.weight}` : ""}</small>
                          </div>
                          {p.variants && p.variants.length > 0 && (
                            <div style={{ display: "flex", flexWrap: "wrap", gap: 4, marginTop: 4 }}>
                              {p.variants.map((v, i) => (
                                <span
                                  key={i}
                                  style={{
                                    fontSize: 10,
                                    padding: "2px 6px",
                                    borderRadius: 6,
                                    background: "rgba(223,197,139,0.12)",
                                    color: "#dfc58b",
                                    border: "1px solid rgba(223,197,139,0.25)",
                                  }}
                                >
                                  {v.pieces} Pcs: ₹{v.price}
                                </span>
                              ))}
                            </div>
                          )}
                        </div>
                        <button
                          type="button"
                          className="admin-btn-outline"
                          style={{ padding: "4px 10px", fontSize: 11 }}
                          onClick={() => {
                            setIsNewCatMode(false);
                            setInlineNewCat("");
                            setEditingProduct({
                              ...p,
                              variants: p.variants && p.variants.length > 0
                                ? p.variants
                                : [
                                    { pieces: 3, price: Math.max(10, Math.round((p.price * 0.55) / 10) * 10) },
                                    { pieces: 6, price: p.price },
                                    { pieces: 12, price: Math.max(20, Math.round((p.price * 1.9) / 10) * 10) },
                                  ],
                            });
                            setProductModalTab("card");
                          }}
                        >
                          <Edit size={12} />
                          <span>Edit</span>
                        </button>
                      </div>
                    </div>
                  </div>
                ))}
              </div>
            )}
          </section>
        )}

        {/* ================= TAB 2: ORDERS (LINE-BY-LINE) ================= */}
        {activeTab === "orders" && (
          <section>
            <div className="admin-toolbar">
              <div className="admin-toolbar-left">
                <div className="admin-search-wrap">
                  <Search size={14} className="admin-search-icon" />
                  <input
                    type="text"
                    className="admin-search-input"
                    placeholder="Search by customer name, email, order ID, UTR…"
                    value={searchQuery}
                    onChange={(e) => setSearchQuery(e.target.value)}
                  />
                </div>
                <select
                  className="admin-select"
                  value={orderStatusFilter}
                  onChange={(e) => setOrderStatusFilter(e.target.value)}
                >
                  <option value="all">All Statuses ({orders.length})</option>
                  <option value="pending_verification">Pending Verification</option>
                  <option value="verified">Verified</option>
                  <option value="dispatched">Dispatched</option>
                  <option value="delivered">Delivered</option>
                  <option value="cancelled">Cancelled</option>
                </select>
              </div>
              <div className="admin-toolbar-right">
                <button onClick={loadOrders} className="admin-btn-outline" type="button">
                  <RefreshCw size={13} />
                  <span>Refresh</span>
                </button>
              </div>
            </div>

            {filteredOrders.length === 0 ? (
              <div className="admin-empty-state">
                <ShoppingBag size={40} />
                <h4>No orders found</h4>
                <p>When customers order chocolates through UPI checkout, they will appear here line by line.</p>
              </div>
            ) : (
              <div className="admin-orders-table-wrap">
                <table className="admin-orders-table">
                  <thead>
                    <tr>
                      <th>Order ID &amp; Time</th>
                      <th>Customer Name</th>
                      <th>Customer Email</th>
                      <th>Total</th>
                      <th>Status</th>
                      <th style={{ textAlign: "right" }}>Actions</th>
                    </tr>
                  </thead>
                  <tbody>
                    {filteredOrders.map((o) => (
                      <tr key={o.id}>
                        <td>
                          <span style={{ fontWeight: 800, color: "#dfc58b" }}>{o.id}</span>
                          <span className="admin-order-date-small">
                            {new Date(o.created_at).toLocaleString("en-IN", {
                              day: "numeric",
                              month: "short",
                              hour: "2-digit",
                              minute: "2-digit",
                            })}
                          </span>
                        </td>
                        <td style={{ fontWeight: 600, color: "#f6f0e6" }}>{o.customer_name}</td>
                        <td style={{ color: "#ad9a89" }}>{o.customer_email || "—"}</td>
                        <td style={{ fontWeight: 700, color: "#e8c39e" }}>₹{o.total_amount}</td>
                        <td>
                          <span className={`admin-order-status-badge admin-status-${o.status}`}>
                            {o.status.replace(/_/g, " ")}
                          </span>
                        </td>
                        <td style={{ textAlign: "right" }}>
                          <button
                            type="button"
                            className="admin-btn-gold"
                            style={{ padding: "6px 14px", fontSize: 12, display: "inline-flex", alignItems: "center", gap: 6 }}
                            onClick={() => setViewingOrder(o)}
                          >
                            <Eye size={13} />
                            <span>View Details</span>
                          </button>
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            )}
          </section>
        )}

        {/* ================= TAB 3: CUSTOMER FEEDBACK ================= */}
        {activeTab === "feedback" && (
          <section>
            <div className="admin-toolbar">
              <div className="admin-toolbar-left">
                <div className="admin-search-wrap">
                  <Search size={14} className="admin-search-icon" />
                  <input
                    type="text"
                    className="admin-search-input"
                    placeholder="Search notes, names, emails, products…"
                    value={searchQuery}
                    onChange={(e) => setSearchQuery(e.target.value)}
                  />
                </div>

                <select
                  className="admin-select"
                  value={ratingFilter}
                  onChange={(e) => setRatingFilter(e.target.value)}
                >
                  <option value="all">All Ratings</option>
                  <option value="5">★★★★★ (5 Stars)</option>
                  <option value="4">★★★★☆ (4 Stars)</option>
                  <option value="3">★★★☆☆ (3 Stars)</option>
                  <option value="2">★★☆☆☆ (2 Stars)</option>
                  <option value="1">★☆☆☆☆ (1 Star)</option>
                </select>

                <select
                  className="admin-select"
                  value={contextFilter}
                  onChange={(e) => setContextFilter(e.target.value)}
                >
                  <option value="all">All Contexts</option>
                  <option value="general">General Feedback</option>
                  <option value="sample">Sample Tasting</option>
                  <option value="order">Order Experience</option>
                </select>
              </div>

              <div className="admin-toolbar-right">
                <button onClick={exportFeedbacksCsv} className="admin-btn-outline" type="button">
                  <Download size={14} />
                  <span>Export CSV</span>
                </button>
              </div>
            </div>

            {filteredFeedbacks.length === 0 ? (
              <div className="admin-empty-state">
                <MessageSquare size={40} />
                <h4>No customer notes found</h4>
                <p>When customers submit feedback through the storefront modals, notes will appear here.</p>
              </div>
            ) : (
              <div className="admin-feedback-grid">
                {filteredFeedbacks.map((f) => (
                  <article className="admin-feedback-card" key={f.id}>
                    <div className="admin-feedback-header">
                      <div>
                        <h4 className="admin-feedback-name">{f.name}</h4>
                        <span className="admin-feedback-email">{f.email}</span>
                      </div>
                      <div className="admin-feedback-rating">
                        {"★".repeat(f.rating)}
                        {"☆".repeat(5 - f.rating)}
                      </div>
                    </div>

                    {f.feelings && f.feelings.length > 0 && (
                      <div className="admin-feelings-row">
                        {f.feelings.map((feeling) => (
                          <span className="admin-feeling-tag" key={feeling}>
                            {feeling}
                          </span>
                        ))}
                      </div>
                    )}

                    <p className="admin-feedback-msg">{f.message}</p>

                    <div className="admin-feedback-footer">
                      <span className="admin-feedback-date">
                        {new Date(f.created_at).toLocaleDateString("en-IN", {
                          year: "numeric",
                          month: "short",
                          day: "numeric",
                        })}
                      </span>

                      <button
                        type="button"
                        className="admin-btn-icon-danger"
                        onClick={() => handleDeleteFeedback(f.id)}
                        title="Delete note"
                      >
                        <Trash2 size={15} />
                      </button>
                    </div>
                  </article>
                ))}
              </div>
            )}
          </section>
        )}

        {/* ================= TAB 4: FOOTER & CONTACT SETTINGS ================= */}
        {activeTab === "settings" && (
          <section className="admin-settings-container">
            <div className="admin-settings-card">
              <div className="admin-settings-header">
                <h3>Storefront Footer &amp; Contact Links</h3>
                <p>
                  These contact links appear in the footer on the main storefront. Customers can tap WhatsApp to chat directly, visit your Instagram profile, or send you an email.
                </p>
              </div>

              {settingsSavedMessage && (
                <div className="admin-settings-success">
                  <Check size={16} />
                  <span>{settingsSavedMessage}</span>
                </div>
              )}

              <form onSubmit={handleSaveSettings} style={{ display: "flex", flexDirection: "column", gap: 20 }}>
                <div className="admin-form-group">
                  <label style={{ display: "block", fontSize: 12, fontWeight: 700, color: "#dfc58b", marginBottom: 6, letterSpacing: 0.5 }}>
                    WHATSAPP NUMBER *
                  </label>
                  <div style={{ position: "relative" }}>
                    <span style={{ position: "absolute", left: 14, top: 12, fontSize: 14 }}>💬</span>
                    <input
                      type="text"
                      className="admin-input"
                      style={{ paddingLeft: 42 }}
                      value={siteSettings.whatsapp}
                      onChange={(e) => setSiteSettings({ ...siteSettings, whatsapp: e.target.value })}
                      placeholder="e.g. +91 63036 48554"
                      required
                    />
                  </div>
                  <small style={{ color: "#8c7662", fontSize: 11, marginTop: 4, display: "block" }}>
                    Include country code (e.g. +91 63036 48554). Clicking opens a WhatsApp conversation.
                  </small>
                </div>

                <div className="admin-form-group">
                  <label style={{ display: "block", fontSize: 12, fontWeight: 700, color: "#dfc58b", marginBottom: 6, letterSpacing: 0.5 }}>
                    INSTAGRAM HANDLE / PROFILE *
                  </label>
                  <div style={{ position: "relative" }}>
                    <span style={{ position: "absolute", left: 14, top: 12, fontSize: 14 }}>📸</span>
                    <input
                      type="text"
                      className="admin-input"
                      style={{ paddingLeft: 42 }}
                      value={siteSettings.instagram}
                      onChange={(e) => setSiteSettings({ ...siteSettings, instagram: e.target.value })}
                      placeholder="e.g. @oiai.chocolates"
                      required
                    />
                  </div>
                  <small style={{ color: "#8c7662", fontSize: 11, marginTop: 4, display: "block" }}>
                    Your Instagram handle (e.g. @oiai.chocolates). Clicking opens your Instagram profile page.
                  </small>
                </div>

                <div className="admin-form-group">
                  <label style={{ display: "block", fontSize: 12, fontWeight: 700, color: "#dfc58b", marginBottom: 6, letterSpacing: 0.5 }}>
                    CONTACT EMAIL *
                  </label>
                  <div style={{ position: "relative" }}>
                    <span style={{ position: "absolute", left: 14, top: 12, fontSize: 14 }}>✉</span>
                    <input
                      type="email"
                      className="admin-input"
                      style={{ paddingLeft: 42 }}
                      value={siteSettings.email}
                      onChange={(e) => setSiteSettings({ ...siteSettings, email: e.target.value })}
                      placeholder="e.g. hello@oiaichocolates.com"
                      required
                    />
                  </div>
                  <small style={{ color: "#8c7662", fontSize: 11, marginTop: 4, display: "block" }}>
                    Kitchen or customer care email. Clicking opens the visitor&apos;s email client.
                  </small>
                </div>

                {/* Visualized WHICH SAMPLE DID YOU TRY? Options */}
                <div style={{ marginTop: 32, paddingTop: 24, borderTop: "1px solid rgba(223, 197, 139, 0.2)" }}>
                  <div style={{ marginBottom: 14 }}>
                    <h4 style={{ fontSize: 15, color: "#dfc58b", margin: "0 0 5px", display: "flex", alignItems: "center", gap: 8 }}>
                      <span>&ldquo;WHICH SAMPLE DID YOU TRY?&rdquo; Dropdown Options</span>
                      <span style={{ fontSize: 11, background: "#2a1b14", color: "#dfc58b", padding: "2px 8px", borderRadius: 10 }}>
                        {siteSettings.sampleOptions?.length || 0} options
                      </span>
                    </h4>
                    <p style={{ fontSize: 12, color: "#ad9a89", margin: 0, lineHeight: 1.5 }}>
                      These are the chocolate and sample choices displayed in the feedback form dropdown on the storefront. Add new varieties or remove old ones, then click Save below.
                    </p>
                  </div>

                  <div style={{ display: "flex", gap: 10, marginBottom: 16 }}>
                    <input
                      type="text"
                      className="admin-input"
                      style={{ flex: 1 }}
                      value={newSampleOptionInput}
                      onChange={(e) => setNewSampleOptionInput(e.target.value)}
                      placeholder="e.g. Pistachio Ganache (Dark &amp; Pistachio)"
                      onKeyDown={(e) => {
                        if (e.key === "Enter") {
                          e.preventDefault();
                          handleAddSampleOption();
                        }
                      }}
                    />
                    <button
                      type="button"
                      className="admin-btn-gold"
                      onClick={handleAddSampleOption}
                      style={{ whiteSpace: "nowrap" }}
                    >
                      <Plus size={14} />
                      <span>Add Option</span>
                    </button>
                  </div>

                  <div style={{
                    display: "flex",
                    flexDirection: "column",
                    gap: 8,
                    maxHeight: 280,
                    overflowY: "auto",
                    paddingRight: 4,
                    marginBottom: 10,
                  }}>
                    {(siteSettings.sampleOptions || []).map((opt, idx) => (
                      <div
                        key={`${opt}-${idx}`}
                        style={{
                          display: "flex",
                          alignItems: "center",
                          justifyContent: "space-between",
                          padding: "8px 12px",
                          background: "#140c08",
                          border: "1px solid rgba(223, 197, 139, 0.15)",
                          borderRadius: 6,
                          fontSize: 12.5,
                          color: "#e6d5bc",
                        }}
                      >
                        <span>{opt}</span>
                        <button
                          type="button"
                          onClick={() => handleRemoveSampleOption(idx)}
                          className="admin-btn-icon-danger"
                          title="Remove option"
                          style={{ width: 26, height: 26, padding: 0 }}
                        >
                          <Trash2 size={13} />
                        </button>
                      </div>
                    ))}
                  </div>
                </div>

                <div style={{ display: "flex", gap: 12, marginTop: 20 }}>
                  <button
                    type="submit"
                    className="admin-btn-gold"
                    disabled={isSavingSettings}
                    style={{ padding: "12px 28px", fontSize: 13 }}
                  >
                    {isSavingSettings ? (
                      <>
                        <RefreshCw size={15} className="admin-spin" />
                        <span>Saving All Changes…</span>
                      </>
                    ) : (
                      <>
                        <Check size={15} />
                        <span>Save Settings &amp; Dropdown Options</span>
                      </>
                    )}
                  </button>
                </div>
              </form>
            </div>
          </section>
        )}

        {/* ================= TAB 5: VOUCHERS ================= */}
        {activeTab === "vouchers" && (
          <section>
            {/* 500 Golden Coupons Pool (Guest Flat 20% OFF) */}
            <div className="admin-card" style={{ marginBottom: 24, padding: 20 }}>
              <div style={{ display: "flex", justifyContent: "space-between", alignItems: "flex-start", gap: 14, flexWrap: "wrap", marginBottom: 16 }}>
                <div>
                  <h2 style={{ margin: 0, fontSize: 18, color: "#dfc58b" }}>500 Golden Coupons Pool (20% OFF)</h2>
                  <p style={{ margin: "4px 0 0", fontSize: 12.5, color: "#ad9a89" }}>
                    Guest visitors at <code>/voucher</code> automatically receive a numbered token from this 500-coupon pool. Entering any valid code in the bag applies a flat 20% discount.
                  </p>
                </div>
                <button
                  type="button"
                  className="admin-btn-gold"
                  onClick={handleExportCoupons500Csv}
                  style={{ whiteSpace: "nowrap" }}
                >
                  <Download size={14} />
                  <span>Export All 500 CSV</span>
                </button>
              </div>

              <div style={{ display: "grid", gridTemplateColumns: "repeat(auto-fit, minmax(120px, 1fr))", gap: 10, marginBottom: 16 }}>
                <div style={{ padding: "12px 14px", borderRadius: 10, background: "#140c08", border: "1px solid rgba(223,197,139,0.18)" }}>
                  <div style={{ fontSize: 11, color: "#ad9a89", textTransform: "uppercase" }}>Total Pool</div>
                  <div style={{ fontSize: 22, fontWeight: 800, color: "#f6f0e6", marginTop: 2 }}>{couponsPool.total}</div>
                </div>
                <div style={{ padding: "12px 14px", borderRadius: 10, background: "#140c08", border: "1px solid rgba(223,197,139,0.18)" }}>
                  <div style={{ fontSize: 11, color: "#ad9a89", textTransform: "uppercase" }}>Issued / Claimed</div>
                  <div style={{ fontSize: 22, fontWeight: 800, color: "#dfc58b", marginTop: 2 }}>{couponsPool.claimedCount}</div>
                </div>
                <div style={{ padding: "12px 14px", borderRadius: 10, background: "#140c08", border: "1px solid rgba(223,197,139,0.18)" }}>
                  <div style={{ fontSize: 11, color: "#ad9a89", textTransform: "uppercase" }}>Redeemed</div>
                  <div style={{ fontSize: 22, fontWeight: 800, color: "#4abd76", marginTop: 2 }}>{couponsPool.redeemedCount}</div>
                </div>
                <div style={{ padding: "12px 14px", borderRadius: 10, background: "#140c08", border: "1px solid rgba(223,197,139,0.18)" }}>
                  <div style={{ fontSize: 11, color: "#ad9a89", textTransform: "uppercase" }}>Remaining</div>
                  <div style={{ fontSize: 22, fontWeight: 800, color: "#e6d5bc", marginTop: 2 }}>{couponsPool.availableCount}</div>
                </div>
              </div>

              <div style={{ display: "flex", gap: 10, flexWrap: "wrap", alignItems: "center", marginBottom: 14 }}>
                <input
                  type="text"
                  className="admin-input"
                  style={{ flex: "1 1 220px", maxWidth: 320 }}
                  value={couponPoolSearch}
                  onChange={(e) => setCouponPoolSearch(e.target.value)}
                  placeholder="Search coupon code (e.g. OIAI-...) or #001"
                />
                <div style={{ display: "flex", gap: 6, flexWrap: "wrap" }}>
                  {(["claimed", "redeemed", "available", "all"] as const).map((tabKey) => (
                    <button
                      key={tabKey}
                      type="button"
                      onClick={() => setCouponPoolFilter(tabKey)}
                      style={{
                        padding: "6px 12px",
                        borderRadius: 999,
                        fontSize: 12,
                        fontWeight: 700,
                        cursor: "pointer",
                        border: couponPoolFilter === tabKey ? "1px solid #dfc58b" : "1px solid rgba(223,197,139,0.22)",
                        background: couponPoolFilter === tabKey ? "rgba(223,197,139,0.2)" : "#140c08",
                        color: couponPoolFilter === tabKey ? "#f6f0e6" : "#ad9a89",
                        textTransform: "capitalize",
                      }}
                    >
                      {tabKey}
                    </button>
                  ))}
                </div>
              </div>

              <div className="admin-table-wrapper" style={{ maxHeight: 340, overflowY: "auto" }}>
                <table className="admin-table">
                  <thead>
                    <tr>
                      <th>Token #</th>
                      <th>Coupon Code</th>
                      <th>Discount</th>
                      <th>Status</th>
                      <th>Issued At</th>
                      <th style={{ textAlign: "right" }}>Action</th>
                    </tr>
                  </thead>
                  <tbody>
                    {(() => {
                      const q = couponPoolSearch.trim().toUpperCase();
                      const filtered = couponsPool.coupons.filter((c) => {
                        if (couponPoolFilter !== "all" && c.status !== couponPoolFilter) return false;
                        if (!q) return true;
                        const serialStr = `#${String(c.serial).padStart(3, "0")}`;
                        return c.code.includes(q) || serialStr.includes(q) || String(c.serial) === q;
                      });
                      const visible = filtered.slice(0, 60);
                      if (visible.length === 0) {
                        return (
                          <tr>
                            <td colSpan={6} style={{ textAlign: "center", padding: "28px 0", color: "#ad9a89" }}>
                              {q ? "No coupon matches your search." : `No ${couponPoolFilter} coupons yet.`}
                            </td>
                          </tr>
                        );
                      }
                      return visible.map((c) => (
                        <tr key={c.code}>
                          <td style={{ fontFamily: "monospace", color: "#ad9a89" }}>
                            #{String(c.serial).padStart(3, "0")}
                          </td>
                          <td>
                            <strong style={{ color: "#dfc58b", fontFamily: "monospace", letterSpacing: "0.06em" }}>
                              {c.code}
                            </strong>
                          </td>
                          <td style={{ color: "#00e676", fontWeight: 700 }}>{c.discountPercent}% OFF</td>
                          <td>
                            <span
                              style={{
                                display: "inline-block",
                                padding: "3px 9px",
                                borderRadius: 999,
                                fontSize: 11,
                                fontWeight: 700,
                                textTransform: "uppercase",
                                background:
                                  c.status === "redeemed"
                                    ? "rgba(239, 68, 68, 0.16)"
                                    : c.status === "claimed"
                                    ? "rgba(223, 197, 139, 0.16)"
                                    : "rgba(74, 189, 118, 0.14)",
                                color:
                                  c.status === "redeemed"
                                    ? "#f87171"
                                    : c.status === "claimed"
                                    ? "#dfc58b"
                                    : "#4abd76",
                              }}
                            >
                              {c.status}
                            </span>
                          </td>
                          <td style={{ fontSize: 12, color: "#ad9a89" }}>
                            {c.claimedAt ? new Date(c.claimedAt).toLocaleString() : "—"}
                          </td>
                          <td style={{ textAlign: "right" }}>
                            {c.status === "redeemed" ? (
                              <button
                                type="button"
                                className="admin-btn-secondary"
                                disabled={updatingCouponCode === c.code}
                                onClick={() => handleToggleCoupon500(c.code, "restore")}
                                style={{ padding: "5px 10px", fontSize: 11.5 }}
                              >
                                Restore
                              </button>
                            ) : (
                              <button
                                type="button"
                                className="admin-btn-gold"
                                disabled={updatingCouponCode === c.code}
                                onClick={() => handleToggleCoupon500(c.code, "redeem")}
                                style={{ padding: "5px 10px", fontSize: 11.5 }}
                              >
                                Mark Redeemed
                              </button>
                            )}
                          </td>
                        </tr>
                      ));
                    })()}
                  </tbody>
                </table>
              </div>
            </div>

            <div className="admin-toolbar">
              <div className="admin-toolbar-left">
                <div>
                  <h2 style={{ margin: 0, fontSize: 18, color: "#f6f0e6" }}>Promotions &amp; Vouchers</h2>
                  <p style={{ margin: "2px 0 0", fontSize: 13, color: "#ad9a89" }}>
                    Create and manage discount codes for your customers
                  </p>
                </div>
              </div>

              <div className="admin-toolbar-right">
                <button
                  type="button"
                  className="admin-btn-primary"
                  onClick={handleOpenCreateVoucher}
                >
                  <Plus size={15} />
                  <span>New Voucher</span>
                </button>
              </div>
            </div>

            <div className="admin-card">
              <div className="admin-table-wrapper">
                <table className="admin-table">
                  <thead>
                    <tr>
                      <th>Voucher Code</th>
                      <th>Type &amp; Discount</th>
                      <th>Min Order</th>
                      <th>Max Cap</th>
                      <th>Claim Limit</th>
                      <th>Description</th>
                      <th>Status</th>
                      <th style={{ textAlign: "right" }}>Actions</th>
                    </tr>
                  </thead>
                  <tbody>
                    {vouchers.length === 0 ? (
                      <tr>
                        <td colSpan={8} style={{ textAlign: "center", padding: "40px 0", color: "#ad9a89" }}>
                          No vouchers created yet. Click "New Voucher" above to add one.
                        </td>
                      </tr>
                    ) : (
                      vouchers.map((v) => (
                        <tr key={v.id || v.code}>
                          <td>
                            <strong style={{ color: "#dfc58b", letterSpacing: "0.05em", fontFamily: "monospace", fontSize: 14 }}>
                              {v.code}
                            </strong>
                          </td>
                          <td>
                            <span
                              style={{
                                color: v.discountType === "percentage" ? "#00e676" : "#f6f0e6",
                                fontWeight: 700,
                              }}
                            >
                              {v.discountType === "percentage" ? `${v.discountValue}% OFF` : `₹${v.discountValue} OFF`}
                            </span>
                          </td>
                          <td>₹{v.minOrderAmount}</td>
                          <td>{v.maxDiscount ? `₹${v.maxDiscount}` : "None"}</td>
                          <td>
                            {(() => {
                              const limit = v.maxClaims;
                              const matching = claimedVouchers.filter(
                                (c) => c.voucherCode.toUpperCase() === v.code.toUpperCase()
                              );
                              const count = matching.length;
                              const activeCount = matching.filter((c) => c.status === "active").length;
                              const isExhausted = Boolean(limit && count >= limit);
                              return (
                                <div style={{ display: "inline-flex", flexDirection: "column", gap: 2 }}>
                                  <div style={{ display: "inline-flex", alignItems: "center", gap: 6 }}>
                                    <span
                                      style={{
                                        fontFamily: "monospace",
                                        fontWeight: 700,
                                        fontSize: 12,
                                        color: isExhausted ? "#ff8b8b" : "#dfc58b",
                                      }}
                                    >
                                      {count} / {limit ?? "∞"}
                                    </span>
                                    {isExhausted && (
                                      <span
                                        style={{
                                          fontSize: 10,
                                          padding: "1px 6px",
                                          borderRadius: 4,
                                          background: "rgba(220, 53, 69, 0.2)",
                                          color: "#ff8b8b",
                                          fontWeight: 600,
                                        }}
                                      >
                                        Full
                                      </span>
                                    )}
                                  </div>
                                  {count > 0 && (
                                    <span style={{ fontSize: 10, color: "#8a7d70" }}>
                                      {activeCount} active · {count - activeCount} redeemed
                                    </span>
                                  )}
                                </div>
                              );
                            })()}
                          </td>
                          <td style={{ color: "#ad9a89", fontSize: 12, maxWidth: 220, overflow: "hidden", textOverflow: "ellipsis", whiteSpace: "nowrap" }}>
                            {v.description || "—"}
                          </td>
                          <td>
                            <button
                              type="button"
                              onClick={() => handleToggleVoucher(v)}
                              className={`admin-badge ${v.isActive ? "admin-badge-success" : "admin-badge-neutral"}`}
                              style={{ cursor: "pointer", border: "none" }}
                            >
                              {v.isActive ? "Active" : "Inactive"}
                            </button>
                          </td>
                          <td style={{ textAlign: "right" }}>
                            <div style={{ display: "inline-flex", gap: 8 }}>
                              <button
                                type="button"
                                className="admin-btn-secondary"
                                style={{ padding: "6px 10px", height: "auto" }}
                                onClick={() => handleOpenEditVoucher(v)}
                                title="Edit voucher"
                              >
                                <Edit size={13} />
                              </button>
                              <button
                                type="button"
                                className="admin-btn-danger"
                                style={{ padding: "6px 10px", height: "auto" }}
                                onClick={() => handleDeleteVoucher(v)}
                                title="Delete voucher"
                              >
                                <Trash2 size={13} />
                              </button>
                            </div>
                          </td>
                        </tr>
                      ))
                    )}
                  </tbody>
                </table>
              </div>
            </div>

            {/* ================= SECTION: CLAIMED VOUCHERS ================= */}
            <div className="admin-card" style={{ marginTop: 24 }}>
              <div
                className="admin-card-header"
                style={{
                  display: "flex",
                  justifyContent: "space-between",
                  alignItems: "center",
                  flexWrap: "wrap",
                  gap: 12,
                }}
              >
                <div>
                  <div style={{ display: "flex", alignItems: "center", gap: 10 }}>
                    <h3 style={{ margin: 0, fontSize: 16, color: "#f6f0e6" }}>Claimed Vouchers 🎟️</h3>
                    <span className="admin-badge-gold">
                      {claimedVouchers.filter((c) => c.status === "active").length} active claims
                    </span>
                  </div>
                  <p style={{ margin: "4px 0 0", fontSize: 12, color: "#ad9a89" }}>
                    Active customer claims showing customer name, email, voucher code, and claimed date. Review their WhatsApp message and click <strong>&quot;Scratch Off ✂️&quot;</strong> to mark the voucher as redeemed so it cannot be used again.
                  </p>
                </div>

                <div style={{ display: "flex", gap: 8, alignItems: "center", width: "100%", maxWidth: 360 }}>
                  <input
                    type="text"
                    className="admin-search-input"
                    placeholder="Search by name, email or code…"
                    value={claimSearch}
                    onChange={(e) => setClaimSearch(e.target.value)}
                    style={{ width: "100%", height: 38 }}
                  />
                </div>
              </div>

              {/* TABLE OF CLAIMED VOUCHERS */}
              <div className="admin-table-wrapper" style={{ marginTop: 14 }}>
                <table className="admin-table">
                  <thead>
                    <tr>
                      <th>Customer Name</th>
                      <th>Email</th>
                      <th>Voucher Code</th>
                      <th>Discount Terms</th>
                      <th>Claimed Date</th>
                      <th>Status</th>
                      <th style={{ textAlign: "right" }}>Action</th>
                    </tr>
                  </thead>
                  <tbody>
                    {(() => {
                      const filtered = claimedVouchers.filter((c) => {
                        if (!claimSearch.trim()) return true;
                        const q = claimSearch.toLowerCase();
                        return (
                          c.customerName.toLowerCase().includes(q) ||
                          c.customerEmail.toLowerCase().includes(q) ||
                          c.voucherCode.toLowerCase().includes(q)
                        );
                      });

                      if (filtered.length === 0) {
                        return (
                          <tr>
                            <td colSpan={7} style={{ textAlign: "center", padding: "28px 0", color: "#ad9a89" }}>
                              {claimSearch ? "No claimed vouchers match your search." : "No customer claims yet. When users claim vouchers on /voucher, they will appear here."}
                            </td>
                          </tr>
                        );
                      }

                      return filtered.map((c) => {
                        const isScratched = c.status === "scratched";

                        return (
                          <tr key={c.id}>
                            <td>
                              <strong style={{ color: "#f6f0e6", fontSize: 13 }}>{c.customerName}</strong>
                            </td>
                            <td>
                              <span style={{ color: "#dfc58b", fontFamily: "monospace", fontSize: 12 }}>
                                {c.customerEmail}
                              </span>
                            </td>
                            <td>
                              <span
                                style={{
                                  display: "inline-block",
                                  padding: "3px 8px",
                                  borderRadius: 4,
                                  fontFamily: "monospace",
                                  fontWeight: 800,
                                  fontSize: 12,
                                  letterSpacing: 0.5,
                                  background: isScratched ? "rgba(220, 53, 69, 0.15)" : "rgba(0, 200, 83, 0.15)",
                                  color: isScratched ? "#ff8b8b" : "#00e676",
                                  textDecoration: isScratched ? "line-through" : "none",
                                }}
                              >
                                {c.voucherCode}
                              </span>
                            </td>
                            <td style={{ color: "#ad9a89", fontSize: 12 }}>
                              {c.discountSummary}
                            </td>
                            <td style={{ color: "#ad9a89", fontSize: 12 }}>
                              {new Date(c.claimedAt).toLocaleString("en-IN", {
                                dateStyle: "short",
                                timeStyle: "short",
                              })}
                            </td>
                            <td>
                              {isScratched ? (
                                <span className="admin-badge-scratched">
                                  ✂️ Scratched Off
                                </span>
                              ) : (
                                <span className="admin-badge-gold">
                                  Active Claim
                                </span>
                              )}
                            </td>
                            <td style={{ textAlign: "right" }}>
                              <div style={{ display: "flex", gap: 8, justifyContent: "flex-end" }}>
                                {!isScratched ? (
                                  <button
                                    type="button"
                                    className="admin-btn-scratch"
                                    onClick={() => handleScratchClaim(c)}
                                    disabled={isScratchingClaimId === c.id}
                                    title="Scratch off this customer's voucher so it cannot be used again"
                                  >
                                    <span>{isScratchingClaimId === c.id ? "Scratching…" : "Scratch Off ✂️"}</span>
                                  </button>
                                ) : (
                                  <button
                                    type="button"
                                    className="admin-btn-secondary"
                                    style={{ padding: "5px 10px", fontSize: 11, height: "auto" }}
                                    onClick={() => handleRestoreClaim(c)}
                                    disabled={isScratchingClaimId === c.id}
                                    title="Restore voucher back to active"
                                  >
                                    ↺ Restore
                                  </button>
                                )}
                              </div>
                            </td>
                          </tr>
                        );
                      });
                    })()}
                  </tbody>
                </table>
              </div>
            </div>
          </section>
        )}
      </main>

      {/* ================= 2-PANEL ORDER DETAILS & VERIFICATION MODAL ================= */}
      {viewingOrder && (
        <div className="admin-modal-backdrop" onClick={() => setViewingOrder(null)}>
          <div className="admin-modal-card admin-order-modal-wide" onClick={(e) => e.stopPropagation()}>
            <div className="admin-modal-header">
              <div>
                <h3>Order Details &amp; Verification</h3>
                <span style={{ fontSize: 13, color: "#ad9a89" }}>
                  Order: <strong style={{ color: "#dfc58b" }}>{viewingOrder.id}</strong> · {new Date(viewingOrder.created_at).toLocaleString("en-IN")}
                </span>
              </div>
              <button
                type="button"
                className="admin-input-btn"
                onClick={() => setViewingOrder(null)}
                style={{ position: "static" }}
              >
                <X size={20} />
              </button>
            </div>

            <div className="admin-order-modal-grid">
              {/* LEFT PANEL: All Details */}
              <div className="admin-order-modal-left">
                <div className="admin-detail-section">
                  <h4>Customer Information</h4>
                  <p><strong>Name:</strong> {viewingOrder.customer_name}</p>
                  <p>
                    <strong>Phone:</strong> {viewingOrder.customer_phone}
                    <a
                      href={`https://wa.me/${viewingOrder.customer_phone.replace(/\D/g, "").startsWith("91") ? viewingOrder.customer_phone.replace(/\D/g, "") : `91${viewingOrder.customer_phone.replace(/\D/g, "")}`}?text=${encodeURIComponent(`Hi ${viewingOrder.customer_name}! 🍫 This is OiAI Homemade Chocolates regarding your order ${viewingOrder.id}.`)}`}
                      target="_blank"
                      rel="noreferrer"
                      style={{ marginLeft: 10, color: "#25D366", fontSize: 12, fontWeight: 700 }}
                    >
                      <Phone size={11} style={{ display: "inline", marginRight: 3 }} />
                      WhatsApp Chat ↗
                    </a>
                  </p>
                  <p><strong>Email:</strong> {viewingOrder.customer_email || "Not provided"}</p>
                  <p><strong>Delivery Address:</strong> {viewingOrder.delivery_address}</p>
                </div>

                <div className="admin-detail-section">
                  <h4>Chocolates Ordered</h4>
                  {(Array.isArray(viewingOrder.items) ? viewingOrder.items : []).map((it, idx) => (
                    <div key={idx} style={{ display: "flex", justifyContent: "space-between", margin: "6px 0", borderBottom: "1px dashed rgba(198, 161, 91, 0.2)", paddingBottom: 4 }}>
                      <span>{it.name} × {it.quantity}</span>
                      <strong>₹{it.price}</strong>
                    </div>
                  ))}
                  <div style={{ display: "flex", justifyContent: "space-between", marginTop: 12, fontSize: 16, fontWeight: 800, color: "#dfc58b" }}>
                    <span>Total Amount:</span>
                    <span>₹{viewingOrder.total_amount}</span>
                  </div>
                </div>

                <div className="admin-detail-section">
                  <h4>Payment Information</h4>
                  <p><strong>Payment Method:</strong> {viewingOrder.payment_method}</p>
                  <p>
                    <strong>UTR / UPI Transaction ID:</strong>{" "}
                    <code style={{ background: "#120c09", color: "#dfc58b", padding: "3px 8px", borderRadius: 4, fontWeight: 700, fontSize: 13, border: "1px solid rgba(198, 161, 91, 0.3)" }}>
                      {viewingOrder.transaction_id || "None provided by customer"}
                    </code>
                  </p>
                  <p style={{ marginTop: 8 }}>
                    <strong>Current Status:</strong>{" "}
                    <span className={`admin-order-status-badge admin-status-${viewingOrder.status}`}>
                      {viewingOrder.status.replace(/_/g, " ")}
                    </span>
                  </p>
                </div>
              </div>

              {/* RIGHT PANEL: Payment Screenshot & Verification */}
              <div className="admin-order-modal-right">
                <h4>Payment Screenshot / Proof</h4>
                {viewingOrder.screenshot_url ? (
                  <div className="admin-screenshot-box">
                    <a href={viewingOrder.screenshot_url} target="_blank" rel="noreferrer" title="Click to view full image in new tab">
                      {/* eslint-disable-next-line @next/next/no-img-element */}
                      <img
                        src={viewingOrder.screenshot_url}
                        alt="Customer Payment Screenshot"
                        className="admin-screenshot-img"
                      />
                    </a>
                    <small style={{ display: "block", marginTop: 8, color: "#ad9a89" }}>
                      Click screenshot to expand in new tab
                    </small>
                  </div>
                ) : (
                  <div className="admin-screenshot-empty">
                    <p style={{ margin: "0 0 8px", fontWeight: 700, color: "#dfc58b" }}>No Screenshot Attached</p>
                    <p style={{ fontSize: 12, margin: 0 }}>
                      Customer did not attach a screenshot. Verify the transaction in your UPI app using UTR ID:
                    </p>
                    <code style={{ display: "inline-block", marginTop: 8, background: "#120c09", padding: "4px 8px", color: "#dfc58b" }}>
                      {viewingOrder.transaction_id || "N/A"}
                    </code>
                  </div>
                )}

                <div style={{ marginTop: "auto", paddingTop: 16 }}>
                  <button
                    type="button"
                    className="admin-btn-gold"
                    style={{ width: "100%", padding: "14px", fontSize: 15, fontWeight: 800, display: "flex", alignItems: "center", justifyContent: "center", gap: 8 }}
                    onClick={async () => {
                      await handleUpdateOrderStatus(viewingOrder.id, "verified");
                    }}
                  >
                    <Check size={18} />
                    <span>{viewingOrder.status === "verified" ? "Status: VERIFIED ✓" : "Mark as Verified ✓"}</span>
                  </button>

                  <div style={{ display: "flex", gap: 8, marginTop: 10 }}>
                    <button
                      type="button"
                      className="admin-btn-outline"
                      style={{ flex: 1, fontSize: 12 }}
                      onClick={() => handleUpdateOrderStatus(viewingOrder.id, "dispatched")}
                    >
                      Dispatched
                    </button>
                    <button
                      type="button"
                      className="admin-btn-outline"
                      style={{ flex: 1, fontSize: 12 }}
                      onClick={() => handleUpdateOrderStatus(viewingOrder.id, "delivered")}
                    >
                      Delivered
                    </button>
                    <button
                      type="button"
                      className="admin-btn-danger"
                      style={{ flex: 1, fontSize: 12 }}
                      onClick={() => handleUpdateOrderStatus(viewingOrder.id, "cancelled")}
                    >
                      Cancel
                    </button>
                  </div>
                </div>
              </div>
            </div>
          </div>
        </div>
      )}

      {/* ================= PRODUCT EDIT MODAL (2 SECTIONS) ================= */}
      {editingProduct && (
        <div className="admin-modal-backdrop" onClick={() => setEditingProduct(null)}>
          <div className="admin-modal-card" onClick={(e) => e.stopPropagation()}>
            <div className="admin-modal-header">
              <div>
                <h3>{editingProduct.id ? `Edit ${editingProduct.name || "Chocolate Item"}` : "New Chocolate Piece"}</h3>
                <span style={{ fontSize: 12, color: "#ad9a89" }}>Customize both the home card and detail page</span>
              </div>
              <button
                type="button"
                className="admin-input-btn"
                onClick={() => setEditingProduct(null)}
                style={{ position: "static" }}
              >
                <X size={20} />
              </button>
            </div>

            {/* MODAL SECTION TABS */}
            <div className="admin-section-tabs">
              <button
                type="button"
                className={`admin-section-tab ${productModalTab === "card" ? "active" : ""}`}
                onClick={() => setProductModalTab("card")}
              >
                <Layers size={13} style={{ display: "inline", marginRight: 6 }} />
                1. Storefront Card Content
              </button>
              <button
                type="button"
                className={`admin-section-tab ${productModalTab === "detail" ? "active" : ""}`}
                onClick={() => setProductModalTab("detail")}
              >
                <Tag size={13} style={{ display: "inline", marginRight: 6 }} />
                2. Detail Page &amp; Settings
              </button>
            </div>

            <form onSubmit={handleSaveProduct} className="admin-login-form">
              {/* SECTION 1: STOREFRONT CARD CONTENT */}
              {productModalTab === "card" && (
                <div>
                  <div className="admin-form-row">
                    <div className="admin-form-group">
                      <label>Chocolate Name *</label>
                      <input
                        type="text"
                        className="admin-input"
                        value={editingProduct.name}
                        onChange={(e) => setEditingProduct({ ...editingProduct, name: e.target.value })}
                        placeholder="e.g. Sugar Rush"
                        required
                      />
                    </div>
                    <div className="admin-form-group">
                      <label>Price (INR ₹) *</label>
                      <input
                        type="text"
                        inputMode="numeric"
                        pattern="[0-9]*"
                        className="admin-input"
                        value={editingProduct.price === 0 ? '' : String(editingProduct.price)}
                        onChange={(e) => {
                          const raw = e.target.value.replace(/[^0-9]/g, '');
                          setEditingProduct({ ...editingProduct, price: raw === '' ? 0 : parseInt(raw, 10) });
                        }}
                        onFocus={(e) => e.target.select()}
                        placeholder="399"
                        required
                      />
                    </div>
                  </div>

                  <div className="admin-form-row">
                    <div className="admin-form-group">
                      <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", marginBottom: 4 }}>
                        <label style={{ margin: 0 }}>Category *</label>
                        <button
                          type="button"
                          onClick={() => {
                            const next = !isNewCatMode;
                            setIsNewCatMode(next);
                            if (next) {
                              setInlineNewCat("");
                            } else {
                              setEditingProduct({ ...editingProduct, category: allCategories[0] || "Filled Centres" });
                            }
                          }}
                          style={{
                            background: "none",
                            border: "none",
                            color: "#dfc58b",
                            fontSize: 11,
                            cursor: "pointer",
                            textDecoration: "underline",
                            padding: 0,
                          }}
                        >
                          {isNewCatMode ? "← Choose from existing" : "+ Enter new category"}
                        </button>
                      </div>
                      {isNewCatMode ? (
                        <input
                          type="text"
                          className="admin-input"
                          placeholder="e.g. Seasonal Bonbons"
                          value={inlineNewCat}
                          onChange={(e) => {
                            setInlineNewCat(e.target.value);
                            setEditingProduct({ ...editingProduct, category: e.target.value });
                          }}
                          autoFocus
                          required
                        />
                      ) : (
                        <select
                          className="admin-input"
                          value={editingProduct.category}
                          onChange={(e) => {
                            if (e.target.value === "__new_inline__") {
                              setIsNewCatMode(true);
                              setInlineNewCat("");
                            } else {
                              setEditingProduct({ ...editingProduct, category: e.target.value });
                            }
                          }}
                          required
                        >
                          {allCategories.map((cat) => (
                            <option key={cat} value={cat}>{cat}</option>
                          ))}
                          <option value="__new_inline__">+ Add New Category…</option>
                        </select>
                      )}
                    </div>
                    <div className="admin-form-group">
                      <label>Sub-Kind / Headline</label>
                      <input
                        type="text"
                        className="admin-input"
                        value={editingProduct.kind || ""}
                        onChange={(e) => setEditingProduct({ ...editingProduct, kind: e.target.value })}
                        placeholder="e.g. CRUNCH & CRISPS, DARK CHOCOLATE"
                      />
                    </div>
                  </div>

                  <div className="admin-form-row">
                    <div className="admin-form-group">
                      <label>Card Badge / Batch Label</label>
                      <input
                        type="text"
                        className="admin-input"
                        value={editingProduct.badge || ""}
                        onChange={(e) => setEditingProduct({ ...editingProduct, badge: e.target.value })}
                        placeholder="e.g. THE HAPPY CRUNCH or SMALL BATCH"
                      />
                    </div>
                    <div className="admin-form-group">
                      <label>Weight / Packaging</label>
                      <input
                        type="text"
                        className="admin-input"
                        value={editingProduct.weight || ""}
                        onChange={(e) => setEditingProduct({ ...editingProduct, weight: e.target.value })}
                        placeholder="Box of 6 pieces (120g)"
                      />
                    </div>
                  </div>

                  {/* PIECE & PRICE TIERS (BOX PACKAGING VARIANTS) */}
                  <div
                    className="admin-form-group"
                    style={{
                      background: "rgba(223,197,139,0.05)",
                      padding: "14px 16px",
                      borderRadius: 10,
                      border: "1px solid rgba(223,197,139,0.25)",
                      marginTop: 6,
                      marginBottom: 16,
                    }}
                  >
                    <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", marginBottom: 10 }}>
                      <div>
                        <label style={{ fontSize: 13, fontWeight: 700, color: "#dfc58b", margin: 0 }}>
                          Piece &amp; Price Tiers (e.g. 3 Pcs ₹60, 6 Pcs ₹110, 12 Pcs ₹220)
                        </label>
                        <p style={{ margin: "2px 0 0", fontSize: 11, color: "#ad9a89" }}>
                          Customers can select piece counts on the card and the price will update dynamically.
                        </p>
                      </div>
                      <button
                        type="button"
                        className="admin-btn-gold"
                        style={{ padding: "4px 10px", fontSize: 11, height: 28 }}
                        onClick={() => {
                          const cur = editingProduct.variants && editingProduct.variants.length > 0
                            ? editingProduct.variants
                            : [
                                { pieces: 3, price: 180 },
                                { pieces: 6, price: editingProduct.price || 349 },
                              ];
                          const lastTier = cur[cur.length - 1];
                          const nextPieces = lastTier ? (lastTier.pieces >= 12 ? lastTier.pieces + 6 : lastTier.pieces * 2) : 12;
                          const nextPrice = lastTier ? Math.round((lastTier.price * 1.85) / 10) * 10 : 680;
                          setEditingProduct({
                            ...editingProduct,
                            variants: [...cur, { pieces: nextPieces, price: nextPrice }],
                          });
                        }}
                      >
                        <Plus size={12} />
                        <span>Add Tier</span>
                      </button>
                    </div>

                    <div style={{ display: "flex", flexDirection: "column", gap: 8 }}>
                      {(editingProduct.variants && editingProduct.variants.length > 0
                        ? editingProduct.variants
                        : [
                            { pieces: 3, price: Math.max(10, Math.round(((editingProduct.price || 349) * 0.55) / 10) * 10) },
                            { pieces: 6, price: editingProduct.price || 349 },
                            { pieces: 12, price: Math.max(20, Math.round(((editingProduct.price || 349) * 1.9) / 10) * 10) },
                          ]
                      ).map((tier, idx) => (
                        <div
                          key={idx}
                          style={{
                            display: "grid",
                            gridTemplateColumns: "1fr 1fr auto",
                            gap: 10,
                            alignItems: "center",
                            background: "rgba(0,0,0,0.3)",
                            padding: "8px 12px",
                            borderRadius: 8,
                            border: "1px solid rgba(255,255,255,0.08)",
                          }}
                        >
                          <div>
                            <label style={{ fontSize: 10, color: "#ad9a89", display: "block", marginBottom: 3 }}>
                              Pieces Count
                            </label>
                            <div style={{ display: "flex", alignItems: "center", gap: 6 }}>
                              <input
                                type="text"
                                inputMode="numeric"
                                pattern="[0-9]*"
                                className="admin-input"
                                style={{ height: 32, padding: "4px 8px", fontSize: 12 }}
                                value={tier.pieces === 0 ? "" : tier.pieces}
                                onChange={(e) => {
                                  const val = parseInt(e.target.value.replace(/[^0-9]/g, ""), 10) || 0;
                                  const cur = editingProduct.variants && editingProduct.variants.length > 0
                                    ? [...editingProduct.variants]
                                    : [
                                        { pieces: 3, price: 180 },
                                        { pieces: 6, price: editingProduct.price || 349 },
                                        { pieces: 12, price: 680 },
                                      ];
                                  if (!cur[idx]) return;
                                  cur[idx] = { ...cur[idx], pieces: val };
                                  setEditingProduct({ ...editingProduct, variants: cur });
                                }}
                                placeholder="6"
                              />
                              <span style={{ fontSize: 11, color: "#dfc58b", fontWeight: 600 }}>Pcs</span>
                            </div>
                          </div>

                          <div>
                            <label style={{ fontSize: 10, color: "#ad9a89", display: "block", marginBottom: 3 }}>
                              Price (INR ₹)
                            </label>
                            <div style={{ display: "flex", alignItems: "center", gap: 6 }}>
                              <span style={{ fontSize: 12, color: "#dfc58b", fontWeight: 700 }}>₹</span>
                              <input
                                type="text"
                                inputMode="numeric"
                                pattern="[0-9]*"
                                className="admin-input"
                                style={{ height: 32, padding: "4px 8px", fontSize: 12 }}
                                value={tier.price === 0 ? "" : tier.price}
                                onChange={(e) => {
                                  const val = parseInt(e.target.value.replace(/[^0-9]/g, ""), 10) || 0;
                                  const cur = editingProduct.variants && editingProduct.variants.length > 0
                                    ? [...editingProduct.variants]
                                    : [
                                        { pieces: 3, price: 180 },
                                        { pieces: 6, price: editingProduct.price || 349 },
                                        { pieces: 12, price: 680 },
                                      ];
                                  if (!cur[idx]) return;
                                  cur[idx] = { ...cur[idx], price: val };
                                  setEditingProduct({ ...editingProduct, variants: cur });
                                }}
                                placeholder="110"
                              />
                            </div>
                          </div>

                          <button
                            type="button"
                            onClick={() => {
                              const cur = editingProduct.variants || [];
                              const updated = cur.filter((_, i) => i !== idx);
                              setEditingProduct({ ...editingProduct, variants: updated });
                            }}
                            disabled={(editingProduct.variants || []).length <= 1}
                            style={{
                              background: "rgba(220,53,69,0.15)",
                              border: "1px solid rgba(220,53,69,0.3)",
                              color: "#ff8c7a",
                              borderRadius: 6,
                              height: 32,
                              padding: "0 10px",
                              fontSize: 11,
                              cursor: (editingProduct.variants || []).length <= 1 ? "not-allowed" : "pointer",
                              opacity: (editingProduct.variants || []).length <= 1 ? 0.35 : 1,
                              marginTop: 15,
                            }}
                            title="Remove Tier"
                          >
                            ✕ Remove
                          </button>
                        </div>
                      ))}
                    </div>
                  </div>

                  <div className="admin-form-group">
                    <label>Personality (Displayed on card)</label>
                    <input
                      type="text"
                      className="admin-input"
                      value={editingProduct.personality || ""}
                      onChange={(e) => setEditingProduct({ ...editingProduct, personality: e.target.value })}
                      placeholder="e.g. Chaotic, bubbly, the life of the party"
                    />
                  </div>

                  <div className="admin-form-group">
                    <label>Tagline / Motto Quote</label>
                    <input
                      type="text"
                      className="admin-input"
                      value={editingProduct.tagline || ""}
                      onChange={(e) => setEditingProduct({ ...editingProduct, tagline: e.target.value })}
                      placeholder="e.g. Soft on the inside. Chaos on the outside."
                    />
                  </div>

                  <div className="admin-form-group">
                    <label>Card Description</label>
                    <textarea
                      className="admin-input"
                      style={{ height: 65, padding: "8px 12px", resize: "vertical" }}
                      value={editingProduct.description || ""}
                      onChange={(e) => setEditingProduct({ ...editingProduct, description: e.target.value })}
                      placeholder="Marshmallows and silk-chip crisps tucked under a chocolate coat."
                    />
                  </div>

                  <div className="admin-form-group">
                    <label>Ingredients Line</label>
                    <input
                      type="text"
                      className="admin-input"
                      value={editingProduct.ingredients || ""}
                      onChange={(e) => setEditingProduct({ ...editingProduct, ingredients: e.target.value })}
                      placeholder="Marshmallows and Silk chocolate-chip crisps covered in chocolate"
                    />
                  </div>

                  {/* IMAGE UPLOAD & URL */}
                  <div className="admin-form-group">
                    <label>Chocolate Photograph *</label>
                    <div style={{ display: "flex", gap: 10, alignItems: "center" }}>
                      <label className="admin-upload-device-btn">
                        <Upload size={14} />
                        <span>Upload from Device</span>
                        <input
                          type="file"
                          accept="image/*"
                          style={{ display: "none" }}
                          onChange={handleDeviceImageUpload}
                        />
                      </label>
                      <span style={{ fontSize: 11, color: "#ad9a89" }}>or paste image URL:</span>
                    </div>

                    <input
                      type="text"
                      className="admin-input"
                      style={{ marginTop: 8 }}
                      value={editingProduct.image || ""}
                      onChange={(e) => setEditingProduct({ ...editingProduct, image: e.target.value })}
                      placeholder="https://... or data:image/..."
                      required
                    />

                    {editingProduct.image && (
                      <div className="admin-img-preview-box">
                        {/* eslint-disable-next-line @next/next/no-img-element */}
                        <img
                          src={editingProduct.image}
                          alt="Preview"
                          className="admin-img-preview"
                          onError={(e) => {
                            (e.target as HTMLImageElement).src = "/images/oiai/photo-milkPralines-02cd3864aed0.jpg";
                          }}
                        />
                        <span style={{ fontSize: 12, color: "#dfc58b" }}>Live Image Preview</span>
                      </div>
                    )}
                  </div>
                </div>
              )}

              {/* SECTION 2: DETAIL PAGE & SETTINGS */}
              {productModalTab === "detail" && (
                <div>
                  <div className="admin-form-group">
                    <label>Tasting Notes (Shown in Detail View)</label>
                    <input
                      type="text"
                      className="admin-input"
                      value={editingProduct.notes || ""}
                      onChange={(e) => setEditingProduct({ ...editingProduct, notes: e.target.value })}
                      placeholder="e.g. Marshmallows · silk-chip crisps · chocolate"
                    />
                  </div>

                  <div className="admin-form-group">
                    <label>URL Slug</label>
                    <input
                      type="text"
                      className="admin-input"
                      value={editingProduct.slug || ""}
                      onChange={(e) => setEditingProduct({ ...editingProduct, slug: e.target.value })}
                      placeholder="e.g. sugar-rush"
                    />
                  </div>

                  <div className="admin-form-group" style={{ marginTop: 16 }}>
                    <label style={{ display: "flex", alignItems: "center", gap: 10, cursor: "pointer" }}>
                      <input
                        type="checkbox"
                        checked={editingProduct.is_active !== false}
                        onChange={(e) => setEditingProduct({ ...editingProduct, is_active: e.target.checked })}
                      />
                      <span style={{ fontWeight: 600, color: "#f6f0e6" }}>Active &amp; Visible in Storefront</span>
                    </label>
                    <p style={{ margin: "4px 0 0 24px", fontSize: 11, color: "#ad9a89" }}>
                      Uncheck to temporarily hide this chocolate from the home shelf without deleting it.
                    </p>
                  </div>
                </div>
              )}

              <div style={{ display: "flex", gap: 12, marginTop: 20 }}>
                <button type="submit" className="admin-btn-gold" style={{ flex: 1 }} disabled={isSavingProduct}>
                  {isSavingProduct ? "Saving Changes…" : "Save Product ✓"}
                </button>
                <button
                  type="button"
                  className="admin-btn-outline"
                  onClick={() => setEditingProduct(null)}
                >
                  Cancel
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
      {/* ================= VOUCHER CREATE / EDIT MODAL ================= */}
      {isVoucherModalOpen && (
        <div className="admin-modal-backdrop" onClick={() => setIsVoucherModalOpen(false)}>
          <div className="admin-modal-card" style={{ maxWidth: 480 }} onClick={(e) => e.stopPropagation()}>
            <div className="admin-modal-header">
              <div>
                <h3>{editingVoucher ? "Edit Voucher" : "Create New Voucher"}</h3>
                <span style={{ fontSize: 13, color: "#ad9a89" }}>Configure customer discount terms</span>
              </div>
              <button
                type="button"
                className="admin-modal-close"
                onClick={() => setIsVoucherModalOpen(false)}
                style={{ position: "static" }}
              >
                <X size={20} />
              </button>
            </div>

            <form onSubmit={handleSaveVoucher} className="admin-login-form" style={{ marginTop: 16 }}>
              <div className="admin-form-group">
                <label>Voucher Code *</label>
                <div style={{ display: "flex", gap: 8 }}>
                  <input
                    type="text"
                    className="admin-input"
                    value={voucherForm.code}
                    onChange={(e) => setVoucherForm({ ...voucherForm, code: e.target.value.toUpperCase() })}
                    placeholder="e.g. OOPS-SPECIAL20"
                    required
                    style={{ textTransform: "uppercase" }}
                  />
                  <button
                    type="button"
                    className="admin-btn-secondary"
                    style={{ whiteSpace: "nowrap", height: 46 }}
                    onClick={() =>
                      setVoucherForm({
                        ...voucherForm,
                        code: `OOPS-${Math.random().toString(36).substring(2, 8).toUpperCase()}`,
                      })
                    }
                  >
                    Generate
                  </button>
                </div>
              </div>

              <div className="admin-form-row" style={{ display: "grid", gridTemplateColumns: "1fr 1fr", gap: 14 }}>
                <div className="admin-form-group">
                  <label>Discount Type</label>
                  <select
                    className="admin-input"
                    value={voucherForm.discountType}
                    onChange={(e) =>
                      setVoucherForm({
                        ...voucherForm,
                        discountType: e.target.value as "percentage" | "fixed",
                      })
                    }
                  >
                    <option value="percentage">Percentage (%)</option>
                    <option value="fixed">Fixed Amount (₹)</option>
                  </select>
                </div>

                <div className="admin-form-group">
                  <label>
                    {voucherForm.discountType === "percentage" ? "Discount % *" : "Discount ₹ *"}
                  </label>
                  <input
                    type="number"
                    className="admin-input"
                    min="1"
                    value={voucherForm.discountValue}
                    onChange={(e) => setVoucherForm({ ...voucherForm, discountValue: Number(e.target.value) })}
                    required
                  />
                </div>
              </div>

              <div className="admin-form-row" style={{ display: "grid", gridTemplateColumns: "1fr 1fr", gap: 14 }}>
                <div className="admin-form-group">
                  <label>Min. Order Amount (₹)</label>
                  <input
                    type="number"
                    className="admin-input"
                    min="0"
                    value={voucherForm.minOrderAmount}
                    onChange={(e) => setVoucherForm({ ...voucherForm, minOrderAmount: Number(e.target.value) })}
                    placeholder="0"
                  />
                </div>

                <div className="admin-form-group">
                  <label>Max. Discount Cap (₹)</label>
                  <input
                    type="number"
                    className="admin-input"
                    min="0"
                    value={voucherForm.maxDiscount ?? ""}
                    onChange={(e) =>
                      setVoucherForm({
                        ...voucherForm,
                        maxDiscount: e.target.value ? Number(e.target.value) : null,
                      })
                    }
                    placeholder="Optional (e.g. 200)"
                    disabled={voucherForm.discountType === "fixed"}
                  />
                </div>
              </div>

              <div className="admin-form-group">
                <label>Claim Limit (Max People who can claim) *</label>
                <input
                  type="number"
                  className="admin-input"
                  min="1"
                  value={voucherForm.maxClaims ?? ""}
                  onChange={(e) =>
                    setVoucherForm({
                      ...voucherForm,
                      maxClaims: e.target.value ? Number(e.target.value) : null,
                    })
                  }
                  placeholder="e.g. 30"
                  required
                />
                <small style={{ fontSize: 11, color: "#ad9a89", marginTop: 4 }}>
                  Total claim limit (e.g. 30). Once 30 people claim it, it automatically goes off.
                </small>
              </div>

              <div className="admin-form-group">
                <label>Description / Note</label>
                <input
                  type="text"
                  className="admin-input"
                  value={voucherForm.description}
                  onChange={(e) => setVoucherForm({ ...voucherForm, description: e.target.value })}
                  placeholder="e.g. 20% OFF on handcrafted chocolates"
                />
              </div>

              <div className="admin-form-group" style={{ flexDirection: "row", alignItems: "center", gap: 10 }}>
                <input
                  type="checkbox"
                  id="voucher-active-toggle"
                  checked={voucherForm.isActive}
                  onChange={(e) => setVoucherForm({ ...voucherForm, isActive: e.target.checked })}
                  style={{ width: 18, height: 18, cursor: "pointer" }}
                />
                <label htmlFor="voucher-active-toggle" style={{ margin: 0, cursor: "pointer", textTransform: "none" }}>
                  Active and claimable by customers
                </label>
              </div>

              <div style={{ display: "flex", justifyContent: "flex-end", gap: 10, marginTop: 16 }}>
                <button
                  type="button"
                  className="admin-btn-secondary"
                  onClick={() => setIsVoucherModalOpen(false)}
                >
                  Cancel
                </button>
                <button type="submit" className="admin-login-btn" style={{ width: "auto", padding: "0 24px" }} disabled={isSavingVoucher}>
                  {isSavingVoucher ? "Saving..." : editingVoucher ? "Update Voucher" : "Create Voucher"}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
}

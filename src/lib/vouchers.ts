export interface Voucher {
  id: string;
  code: string;
  discountType: "percentage" | "fixed";
  discountValue: number;
  minOrderAmount: number;
  maxDiscount?: number | null;
  maxClaims?: number | null; // Limit on how many people can claim this voucher (e.g. 30)
  claimsCount?: number;      // How many people have claimed it so far
  description?: string;
  isActive: boolean;
  usageCount?: number;
  createdAt?: string;
  updatedAt?: string;
}

export const DEFAULT_VOUCHERS: Voucher[] = [
  {
    id: "voucher-1",
    code: "OOPS-A7K9P2",
    discountType: "percentage",
    discountValue: 20,
    minOrderAmount: 499,
    maxDiscount: 200,
    maxClaims: 30,
    claimsCount: 1,
    description: "20% OFF on handcrafted chocolates",
    isActive: true,
  },
  {
    id: "voucher-2",
    code: "OOPS-M4X8Q1",
    discountType: "fixed",
    discountValue: 100,
    minOrderAmount: 799,
    maxDiscount: null,
    maxClaims: 50,
    claimsCount: 1,
    description: "Flat ₹100 OFF on orders above ₹799",
    isActive: true,
  },
];

let memoryVouchers: Voucher[] = [...DEFAULT_VOUCHERS];

export function getMemoryVouchers(): Voucher[] {
  return memoryVouchers;
}

export function setMemoryVouchers(vouchers: Voucher[]): void {
  memoryVouchers = vouchers;
}

export function calculateVoucherDiscount(voucher: Voucher, subtotal: number): {
  eligible: boolean;
  discount: number;
  message?: string;
} {
  if (!voucher.isActive) {
    return { eligible: false, discount: 0, message: "This voucher is inactive or expired." };
  }

  if (voucher.maxClaims && (voucher.claimsCount || 0) >= voucher.maxClaims) {
    return { eligible: false, discount: 0, message: "This voucher has reached its claim limit and is no longer available." };
  }

  if (subtotal < voucher.minOrderAmount) {
    const remaining = voucher.minOrderAmount - subtotal;
    return {
      eligible: false,
      discount: 0,
      message: `Add ₹${remaining} more to your bag to unlock ${voucher.code} (Min order ₹${voucher.minOrderAmount}).`,
    };
  }

  let discount = 0;
  if (voucher.discountType === "percentage") {
    discount = Math.round((subtotal * voucher.discountValue) / 100);
    if (voucher.maxDiscount && discount > voucher.maxDiscount) {
      discount = voucher.maxDiscount;
    }
  } else {
    discount = Math.min(voucher.discountValue, subtotal);
  }

  return { eligible: true, discount };
}

export interface ClaimedVoucher {
  id: string;
  customerName: string;
  customerEmail: string;
  voucherCode: string;
  discountSummary: string;
  claimedAt: string;
  status: "active" | "scratched";
  scratchedAt?: string;
  notes?: string;
}

// In-memory claims store with persistence fallback
let memoryClaims: ClaimedVoucher[] = [
  {
    id: "claim-1",
    customerName: "Hariharan D",
    customerEmail: "anantavidya110@gmail.com",
    voucherCode: "OOPS-A7K9P2",
    discountSummary: "20% OFF (Min order ₹499)",
    claimedAt: new Date(Date.now() - 15 * 60000).toISOString(),
    status: "active",
  },
  {
    id: "claim-2",
    customerName: "Chocolate Fan",
    customerEmail: "chocofan1@gmail.com",
    voucherCode: "OOPS-M4X8Q1",
    discountSummary: "₹100 OFF (Min order ₹799)",
    claimedAt: new Date(Date.now() - 45 * 60000).toISOString(),
    status: "active",
  },
];

export function getMemoryClaims(): ClaimedVoucher[] {
  return memoryClaims;
}

export function setMemoryClaims(claims: ClaimedVoucher[]): void {
  memoryClaims = claims;
}

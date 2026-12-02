export interface BaseCoupon {
  serial: number; // 1..500
  code: string; // e.g. OIAI-7K3M9
  discountPercent: number; // 20
}

export const TOTAL_COUPONS = 500;
export const COUPON_DISCOUNT_PERCENT = 20;

const ALPHABET = "ABCDEFGHJKLMNPQRSTUVWXYZ23456789"; // 32 unambiguous chars (no 0/O/1/I)

function createPrng(seed: number) {
  let state = seed >>> 0;
  return function next(): number {
    state = (state + 0x6d2b79f5) >>> 0;
    let t = Math.imul(state ^ (state >>> 15), 1 | state);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

function generateDeterministicCoupons(count: number): BaseCoupon[] {
  const rand = createPrng(20260500);
  const used = new Set<string>();
  const list: BaseCoupon[] = [];

  while (list.length < count) {
    let suffix = "";
    for (let i = 0; i < 5; i++) {
      const idx = Math.floor(rand() * ALPHABET.length);
      suffix += ALPHABET[idx];
    }
    const code = `OIAI-${suffix}`;
    if (!used.has(code)) {
      used.add(code);
      list.push({
        serial: list.length + 1,
        code,
        discountPercent: COUPON_DISCOUNT_PERCENT,
      });
    }
  }

  return list;
}

export const COUPONS_500: readonly BaseCoupon[] = generateDeterministicCoupons(TOTAL_COUPONS);

export const COUPON_BY_CODE: ReadonlyMap<string, BaseCoupon> = new Map(
  COUPONS_500.map((c) => [c.code, c])
);

export function formatCouponSerial(serial: number): string {
  return String(serial).padStart(3, "0");
}

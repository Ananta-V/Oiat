export type ProductCategory =
  | "Filled Centres"
  | "Milk & Marble"
  | "Crunch & Crisps"
  | "Plain Dark"
  | "Nutty Packs"
  | "Pralines"
  | "Truffles"
  | "Dark Chocolate"
  | "Gift Boxes"
  | (string & {});

export type Product = {
  id: string;
  slug: string;
  name: string;
  description: string;
  image: string;
  imageAlt: string;
  category: ProductCategory;
  featured?: boolean;
  rating: number;
  reviewCount: number;
  note?: string;
};

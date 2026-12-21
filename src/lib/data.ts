/** Product data shared by the page markup and the 3D scene. */

export type Colorway = {
  id: string;
  name: string;
  swatch: string;
  frame: string;
  back: string;
  hinge: string;
};

export const COLORWAYS: Colorway[] = [
  { id: "starWhite", name: "Star White", swatch: "#ecebe7", frame: "#d9d8d4", back: "#ecebe7", hinge: "#c7c6c1" },
  { id: "nightSky", name: "Night Sky", swatch: "#1e2433", frame: "#4a5161", back: "#1c2232", hinge: "#3c4251" },
];

export type AccessoryColor = { id: string; name: string; hex: string };

export const ACCESSORY_COLORS: Record<"case" | "folio", AccessoryColor[]> = {
  case: [
    { id: "navy", name: "Navy Blue", hex: "#1f2b45" },
    { id: "sand", name: "Sand", hex: "#d6c6a9" },
  ],
  folio: [
    { id: "navy", name: "Navy Blue", hex: "#1f2b45" },
    { id: "taupe", name: "Taupe", hex: "#8a7c6d" },
  ],
};

export const PRICING = [
  { capacity: "256GB", price: "$1,999", monthly: "$83.29/mo. for 24 mo." },
  { capacity: "512GB", price: null, monthly: null },
  { capacity: "1TB", price: null, monthly: null },
  { capacity: "2TB", price: null, monthly: null },
] as const;

export const PRICE_TBC = "Price to be confirmed";

export const LINKS = {
  buy: "#",
  learnMore: "#story",
  specs: "#specs",
  tutorial: "#",
} as const;

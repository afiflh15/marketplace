// Fixed category list used by the create form and the browse tabs.
export const CATEGORIES = [
  "Electronics",
  "Vehicles",
  "Apparel",
  "Home Goods",
  "Hobbies",
  "Sporting Goods",
  "Toys & Games",
  "Garden & Outdoor",
  "Pet Supplies",
  "Musical Instruments",
  "Free Stuff",
  "Other",
] as const;

export type Category = (typeof CATEGORIES)[number];

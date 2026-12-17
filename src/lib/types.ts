export type Listing = {
  id: string;
  title: string;
  description: string | null;
  price: number;
  category: string;
  seller_email: string;
  image_url: string | null;
  location: string | null;
  // "active" by default; set to "sold" by the Stripe webhook when stock hits 0.
  status: "active" | "sold";
  // Units available. Each purchase decrements it; "sold" when it reaches 0.
  stock: number;
  created_at: string;
  updated_at: string;
};

export type Message = {
  id: string;
  listing_id: string;
  buyer_email: string;
  seller_email: string;
  message: string;
  created_at: string;
};

// A seller, identified by the email on their listings, mapped to their Stripe
// connected account.
export type Seller = {
  email: string;
  stripe_account_id: string;
  // True once Stripe onboarding is complete and the account can accept charges.
  charges_enabled: boolean;
  created_at: string;
  updated_at: string;
};

// One checkout. Created as "pending" when Checkout starts and flipped to "paid"
// by the Stripe webhook once payment succeeds.
export type Order = {
  id: string;
  listing_id: string | null;
  seller_email: string;
  seller_account_id: string;
  buyer_email: string | null;
  amount: number; // total, in cents
  platform_fee: number; // platform fee kept by the marketplace, in cents
  currency: string;
  stripe_session_id: string;
  stripe_payment_intent: string | null;
  status: "pending" | "paid";
  created_at: string;
};

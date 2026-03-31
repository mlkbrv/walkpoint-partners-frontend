export type UserRole = "PARTNER" | string;

export type UserProfile = {
  id: number;
  email: string;
  role: UserRole;
  first_name?: string;
  last_name?: string;
  phone?: string;
  avatar?: string | null;
  bio?: string;
  gender?: string;
  height_cm?: number | null;
  weight_kg?: number | null;
  referral_code?: string;
  date_joined?: string;
};

export type PartnerProfile = {
  id: number;
  brand_name: string;
  logo: string | null;
  description: string;
  created_at: string;
};

export type Story = {
  id: number;
  partner: number;
  partner_name: string;
  media_url: string;
  reward_amount: string;
  is_active: boolean;
  is_viewed: boolean;
  created_at: string;
  expires_at: string | null;
};

export type CouponTemplate = {
  id: number;
  partner: number;
  partner_name: string;
  title: string;
  description: string;
  price: string;
  image: string | null;
  expiry_date: string | null;
  quantity: number;
  is_available: boolean;
  created_at: string;
};

export type Paginated<T> = {
  count: number;
  next: string | null;
  previous: string | null;
  results: T[];
};

export type ApiErrorBody = {
  detail?: string;
  [key: string]: unknown;
};

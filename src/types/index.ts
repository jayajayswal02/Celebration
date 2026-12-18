export type RoleName = "CUSTOMER" | "ADMIN" | "MODERATOR";

export type TemplateType = "WEBSITE" | "INVITATION" | "GIFT" | "EXPERIENCE";

export type FieldType =
  | "TEXT"
  | "TEXTAREA"
  | "DATE"
  | "COLOR"
  | "IMAGE"
  | "VIDEO"
  | "SELECT"
  | "TOGGLE"
  | "JSON";

export interface OccasionItem {
  id: string;
  name: string;
  slug: string;
  shortTagline: string;
  description: string;
  imageUrl: string;
  displayOrder: number;
}

export interface ProductCardDTO {
  id: string;
  title: string;
  slug: string;
  shortDescription: string;
  description: string;
  price: number;
  discountPrice: number | null;
  currency: string;
  categoryName: string;
  categorySlug: string;
  templateType: TemplateType;
  templateKey: string;
  badge: string | null;
  imageUrl: string;
  galleryImages: string[];
  features: string[];
  tags: string[];
  isFeatured: boolean;
  ratingAvg: number;
  reviewCount: number;
  salesCount: number;
}

export interface CustomizationFieldDTO {
  id: string;
  fieldKey: string;
  label: string;
  fieldType: FieldType;
  placeholder?: string | null;
  defaultValue?: string | null;
  options?: string[] | null;
  isRequired: boolean;
  displayOrder: number;
}

export interface ReviewDTO {
  id: string;
  authorName: string;
  rating: number;
  title: string | null;
  comment: string;
  isVerifiedPurchase: boolean;
  createdAt: string;
}

export interface CelebrationTheme {
  key: string;
  name: string;
  primaryHex: string;
  accentHex: string;
  bgHex: string;
}

export interface CelebrationCustomData {
  headline?: string;
  subheadline?: string;
  partnerOneName?: string;
  partnerTwoName?: string;
  honoreeName?: string;
  senderName?: string;
  eventDate?: string;
  eventTime?: string;
  venue?: string;
  loveMessage?: string;
  storyMilestones?: Array<{
    year: string;
    title: string;
    description: string;
  }>;
  musicTrack?: string;
  coverImageUrl?: string;
  enableRsvp?: boolean;
  enableGuestbook?: boolean;
  enableQuiz?: boolean;
  enableCountdown?: boolean;
  enableRegistry?: boolean;
  registryItems?: Array<{
    id: string;
    title: string;
    price: string;
    claimedBy?: string;
  }>;
  quizQuestions?: Array<{
    question: string;
    options: string[];
    correctIndex: number;
  }>;
  [key: string]: unknown;
}

export interface AuthUserDTO {
  id: string;
  email: string;
  name: string;
  phone: string | null;
  avatarUrl: string | null;
  role: RoleName;
  emailVerified: boolean;
}

export interface CartItemDTO {
  id: string;
  productId: string;
  slug: string;
  title: string;
  imageUrl: string;
  unitPrice: number;
  originalPrice: number;
  quantity: number;
  categoryName: string;
}

export interface CartSummaryDTO {
  items: CartItemDTO[];
  subtotal: number;
  discountAmount: number;
  taxAmount: number;
  totalAmount: number;
  couponCode: string | null;
  itemCount: number;
}

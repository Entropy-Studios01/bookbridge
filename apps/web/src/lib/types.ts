export type UserRole = 'BUYER' | 'SELLER' | 'DONOR' | 'RECEIVER' | 'ADMIN' | 'SUPER_ADMIN';
export type ListingType = 'SALE' | 'DONATION' | 'EXCHANGE';
export type BookCondition = 'LIKE_NEW' | 'VERY_GOOD' | 'GOOD' | 'ACCEPTABLE';
export type ListingStatus = 'AVAILABLE' | 'RESERVED' | 'COMPLETED' | 'REMOVED';
export type FulfilmentMethod = 'PICKUP' | 'SHIPPING';
export type OrderRequestStatus =
  | 'REQUESTED'
  | 'ACCEPTED'
  | 'CONFIRMED'
  | 'READY_FOR_PICKUP'
  | 'SHIPPED'
  | 'COMPLETED'
  | 'CANCELLED'
  | 'DISPUTED';

export type ExchangeProposalStatus =
  | 'PENDING'
  | 'ACCEPTED'
  | 'DECLINED'
  | 'CANCELLED'
  | 'COMPLETED';

export type ReportTargetType = 'LISTING' | 'USER' | 'MESSAGE' | 'ORDER';
export type ReportStatus = 'OPEN' | 'UNDER_REVIEW' | 'RESOLVED' | 'DISMISSED';

export interface AuthUserSummary {
  id: string;
  name: string;
  email: string;
  roles: UserRole[];
  preferredLanguage: string;
  emailVerified: boolean;
}

export interface AuthResponse {
  accessToken: string;
  refreshToken: string;
  user: AuthUserSummary;
}

export interface PrivateUserProfile {
  id: string;
  name: string;
  bio: string | null;
  email: string;
  phone: string | null;
  avatarUrl: string | null;
  preferredLanguage: string;
  interests: string[];
  city: string | null;
  state: string | null;
  roles: UserRole[];
  emailVerified: boolean;
  phoneVerified: boolean;
  createdAt: string;
}

export interface PublicUserProfile {
  id: string;
  name: string;
  avatarUrl: string | null;
  city: string | null;
  state: string | null;
  emailVerified: boolean;
  memberSince: string;
}

export interface ListingImage {
  id: string;
  imageUrl: string;
  sortOrder: number;
}

export interface ListingOwnerPublic {
  id: string;
  name: string;
  avatarUrl: string | null;
  city: string | null;
  state: string | null;
  emailVerified: boolean;
}

export interface Listing {
  id: string;
  listingType: ListingType;
  status: ListingStatus;
  bookId: string | null;
  title: string;
  author: string;
  publisher: string | null;
  isbn: string | null;
  edition: string | null;
  language: string;
  subject: string;
  courseOrExam: string | null;
  description: string;
  condition: BookCondition;
  priceInr: number | null;
  negotiable: boolean;
  quantity: number;
  city: string;
  state: string;
  pickupAvailable: boolean;
  shippingAvailable: boolean;
  wantedExchangeNotes: string | null;
  images: ListingImage[];
  owner: ListingOwnerPublic;
  createdAt: string;
  updatedAt: string;
}

export interface PaginatedResponse<T> {
  items: T[];
  total: number;
  page: number;
  limit: number;
}

export interface Book {
  id: string;
  title: string;
  author: string;
  publisher: string | null;
  isbn: string | null;
  edition: string | null;
  language: string;
  subject: string;
  courseOrExam: string | null;
  publicationYear: number | null;
  metadataSource: string;
  createdAt: string;
}

export interface OrderRequestItem {
  id: string;
  listingId: string;
  requesterId: string;
  ownerId: string;
  requestType: 'PURCHASE' | 'DONATION';
  status: OrderRequestStatus;
  fulfilmentMethod: FulfilmentMethod;
  note: string | null;
  createdAt: string;
  updatedAt: string;
  listing?: {
    id: string;
    title: string;
    listingType: ListingType;
    priceInr: number | null;
    city?: string;
    state?: string;
    status: ListingStatus;
  };
  owner?: { id: string; name: string; city: string | null; state: string | null };
  requester?: { id: string; name: string; city: string | null; state: string | null };
}

export interface ExchangeProposalItem {
  id: string;
  listingId: string;
  proposerId: string;
  offeredListingId: string;
  message: string | null;
  status: ExchangeProposalStatus;
  proposerConfirmed: boolean;
  ownerConfirmed: boolean;
  createdAt: string;
  listing?: {
    id: string;
    title: string;
    ownerId: string;
    condition: BookCondition;
    city: string;
    state: string;
  };
  offeredListing?: {
    id: string;
    title: string;
    ownerId: string;
    condition: BookCondition;
    city: string;
    state: string;
  };
  proposer?: { id: string; name: string; city: string | null; state: string | null };
}

export interface ConversationItem {
  id: string;
  listingId: string;
  buyerOrRequesterId: string;
  ownerId: string;
  updatedAt: string;
  listing: {
    id: string;
    title: string;
    listingType: ListingType;
    priceInr: number | null;
    status: ListingStatus;
  };
  buyerOrRequester: { id: string; name: string; avatarUrl: string | null };
  owner: { id: string; name: string; avatarUrl: string | null };
  messages: MessageItem[];
}

export interface MessageItem {
  id: string;
  conversationId: string;
  senderId: string;
  messageText: string;
  createdAt: string;
  readAt: string | null;
}

export interface WishlistItem {
  id: string;
  listingId: string;
  createdAt: string;
  listing: Listing;
}

export interface NotificationItem {
  id: string;
  type: string;
  payload: Record<string, unknown>;
  readAt: string | null;
  createdAt: string;
}

export interface UserReviewsSummary {
  averageRating: number | null;
  totalReviews: number;
  items: Array<{
    id: string;
    rating: number;
    comment: string | null;
    createdAt: string;
    reviewer: { id: string; name: string; avatarUrl: string | null };
  }>;
}

export interface HealthReadiness {
  status: 'ready' | 'not_ready';
  service: string;
  timestamp: string;
  checks: {
    database: {
      status: 'up' | 'down';
      configured: boolean;
      reason?: string;
    };
  };
}

export interface CollegeItem {
  id: string;
  name: string;
  shortName: string | null;
  city: string;
  state: string;
  domain: string | null;
  verified: boolean;
}

export interface StudentVerificationItem {
  id: string;
  userId: string;
  collegeId: string | null;
  studentEmail: string | null;
  enrollmentNumber: string | null;
  documentUrl: string | null;
  status: 'PENDING' | 'APPROVED' | 'REJECTED';
  reviewNote: string | null;
  verifiedAt: string | null;
  createdAt: string;
  college?: { id: string; name: string; shortName: string | null } | null;
  user?: {
    id: string;
    email: string;
    profile?: { name: string } | null;
  };
}

export interface UserDashboardSummary {
  myActiveListings: number;
  totalListingViews: number;
  incomingOrdersPending: number;
  outgoingOrdersActive: number;
  unreadNotifications: number;
  wishlistCount: number;
  activeConversations: number;
}

export interface PlatformAnalytics {
  users: { totalActive: number; verifiedEmails: number; studentVerified: number };
  listings: {
    totalAvailable: number;
    byType: Record<string, number>;
    byCondition: Record<string, number>;
  };
  orders: {
    total: number;
    byStatus: Record<string, number>;
    capturedRevenueInr: number;
  };
  exchanges: { total: number; completed: number };
  moderation: { openReports: number; resolvedReports: number; totalAuditLogs: number };
  colleges: { totalColleges: number };
}

export interface PaymentTransactionItem {
  id: string;
  orderId: string;
  provider: string;
  providerOrderId: string;
  providerPaymentId: string | null;
  amountInr: number;
  currency: string;
  status: string;
  createdAt: string;
}

export interface IsbnLookupResult {
  isbn: string;
  source: 'LOCAL_CATALOG' | 'OPEN_LIBRARY' | 'NOT_FOUND';
  title: string | null;
  author: string | null;
  publisher: string | null;
  edition: string | null;
  language: string | null;
  subject: string | null;
  publicationYear: number | null;
  bookId: string | null;
}

export interface MetadataSuggestionResult {
  suggestedSubject: string | null;
  suggestedCourseOrExam: string | null;
  suggestedPriceRangeInr: {
    min: number;
    median: number;
    max: number;
    sampleSize: number;
  } | null;
  conditionChecklist: string[];
}

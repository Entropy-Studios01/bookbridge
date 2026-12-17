import type {
  AuthResponse,
  Book,
  CollegeItem,
  ExchangeProposalItem,
  HealthReadiness,
  IsbnLookupResult,
  Listing,
  ListingImage,
  MetadataSuggestionResult,
  OrderRequestItem,
  PaginatedResponse,
  PaymentTransactionItem,
  PlatformAnalytics,
  PrivateUserProfile,
  PublicUserProfile,
  ReportStatus,
  ReportTargetType,
  StudentVerificationItem,
  UserDashboardSummary,
  UserReviewsSummary,
  WishlistItem,
  ConversationItem,
  MessageItem,
  NotificationItem,
} from './types';

export const API_BASE_URL =
  process.env.NEXT_PUBLIC_API_BASE_URL || 'http://localhost:4000/api/v1';

export const API_ORIGIN =
  process.env.NEXT_PUBLIC_API_ORIGIN || 'http://localhost:4000';

const ACCESS_TOKEN_KEY = 'bb_access_token';
const REFRESH_TOKEN_KEY = 'bb_refresh_token';

export class ApiClientError extends Error {
  public readonly statusCode: number;
  public readonly isNetworkError: boolean;

  constructor(
    message: string,
    statusCode: number,
    isNetworkError = false,
  ) {
    super(message);
    this.name = 'ApiClientError';
    this.statusCode = statusCode;
    this.isNetworkError = isNetworkError;
  }
}

export function resolveMediaUrl(url: string | null | undefined): string | null {
  if (!url) return null;
  if (url.startsWith('http://') || url.startsWith('https://')) {
    return url;
  }
  return `${API_ORIGIN}${url.startsWith('/') ? '' : '/'}${url}`;
}

export function getStoredTokens(): { accessToken: string | null; refreshToken: string | null } {
  if (typeof window === 'undefined') {
    return { accessToken: null, refreshToken: null };
  }
  return {
    accessToken: window.localStorage.getItem(ACCESS_TOKEN_KEY),
    refreshToken: window.localStorage.getItem(REFRESH_TOKEN_KEY),
  };
}

export function setStoredTokens(accessToken: string, refreshToken: string): void {
  if (typeof window === 'undefined') return;
  window.localStorage.setItem(ACCESS_TOKEN_KEY, accessToken);
  window.localStorage.setItem(REFRESH_TOKEN_KEY, refreshToken);
}

export function clearStoredTokens(): void {
  if (typeof window === 'undefined') return;
  window.localStorage.removeItem(ACCESS_TOKEN_KEY);
  window.localStorage.removeItem(REFRESH_TOKEN_KEY);
}

let refreshPromise: Promise<string | null> | null = null;

async function tryRefreshAccessToken(): Promise<string | null> {
  const { refreshToken } = getStoredTokens();
  if (!refreshToken) return null;

  if (!refreshPromise) {
    refreshPromise = (async () => {
      try {
        const res = await fetch(`${API_BASE_URL}/auth/refresh`, {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({ refreshToken }),
        });
        if (!res.ok) {
          clearStoredTokens();
          return null;
        }
        const data = (await res.json()) as AuthResponse;
        setStoredTokens(data.accessToken, data.refreshToken);
        return data.accessToken;
      } catch {
        return null;
      } finally {
        refreshPromise = null;
      }
    })();
  }

  return refreshPromise;
}

async function request<T>(
  path: string,
  options: RequestInit & { auth?: boolean; skipRefresh?: boolean } = {},
): Promise<T> {
  const { auth = false, skipRefresh = false, headers: customHeaders, ...fetchOptions } = options;

  const headers = new Headers(customHeaders);
  if (!(fetchOptions.body instanceof FormData) && !headers.has('Content-Type')) {
    headers.set('Content-Type', 'application/json');
  }

  if (auth) {
    const { accessToken } = getStoredTokens();
    if (accessToken) {
      headers.set('Authorization', `Bearer ${accessToken}`);
    }
  }

  let response: Response;
  try {
    response = await fetch(`${API_BASE_URL}${path}`, {
      ...fetchOptions,
      headers,
      cache: 'no-store',
    });
  } catch {
    throw new ApiClientError(
      'Unable to reach the BOOKBRIDGE API server. Please ensure the backend is running.',
      0,
      true,
    );
  }

  if (response.status === 401 && auth && !skipRefresh) {
    const newToken = await tryRefreshAccessToken();
    if (newToken) {
      headers.set('Authorization', `Bearer ${newToken}`);
      return request<T>(path, { ...options, skipRefresh: true });
    }
  }

  const contentType = response.headers.get('content-type') || '';
  const payload = contentType.includes('application/json')
    ? await response.json().catch(() => null)
    : null;

  if (!response.ok) {
    const rawMsg =
      payload && typeof payload === 'object' && 'message' in payload
        ? (payload as { message: string | string[] }).message
        : `Request failed with status ${response.status}`;
    const msg = Array.isArray(rawMsg) ? rawMsg.join(', ') : rawMsg;
    throw new ApiClientError(msg, response.status);
  }

  return payload as T;
}

export const bookbridgeApi = {
  checkReadiness: async (): Promise<HealthReadiness> => {
    try {
      const res = await fetch(`${API_BASE_URL}/health/ready`, { cache: 'no-store' });
      const data = (await res.json()) as HealthReadiness;
      return data;
    } catch {
      throw new ApiClientError('API server unreachable', 0, true);
    }
  },

  register: (body: {
    name: string;
    email: string;
    password: string;
    phone?: string;
    preferredLanguage?: string;
    city?: string;
    state?: string;
  }) => request<AuthResponse>('/auth/register', { method: 'POST', body: JSON.stringify(body) }),

  login: (body: { email: string; password: string }) =>
    request<AuthResponse>('/auth/login', { method: 'POST', body: JSON.stringify(body) }),

  logout: (refreshToken: string) =>
    request<{ message: string }>('/auth/logout', {
      method: 'POST',
      auth: true,
      body: JSON.stringify({ refreshToken }),
    }),

  verifyEmail: (body: { email: string; code: string }) =>
    request<{ message: string }>('/auth/verify', { method: 'POST', body: JSON.stringify(body) }),

  requestVerification: () =>
    request<{ message: string }>('/auth/verify/request', { method: 'POST', auth: true }),

  forgotPassword: (email: string) =>
    request<{ message: string }>('/auth/forgot-password', {
      method: 'POST',
      body: JSON.stringify({ email }),
    }),

  resetPassword: (body: { email: string; code: string; newPassword: string }) =>
    request<{ message: string }>('/auth/reset-password', {
      method: 'POST',
      body: JSON.stringify(body),
    }),

  getMyProfile: () => request<PrivateUserProfile>('/me/profile', { auth: true }),

  updateMyProfile: (body: Record<string, unknown>) =>
    request<PrivateUserProfile>('/me/profile', {
      method: 'PATCH',
      auth: true,
      body: JSON.stringify(body),
    }),

  getPublicProfile: (id: string) => request<PublicUserProfile>(`/users/${id}`),

  getUserReviews: (id: string) => request<UserReviewsSummary>(`/users/${id}/reviews`),

  discoverListings: (params: Record<string, string | number | boolean | undefined>) => {
    const search = new URLSearchParams();
    Object.entries(params).forEach(([k, v]) => {
      if (v !== undefined && v !== '' && v !== null) {
        search.set(k, String(v));
      }
    });
    const qs = search.toString();
    return request<PaginatedResponse<Listing>>(`/listings${qs ? `?${qs}` : ''}`);
  },

  getListing: (id: string) => request<Listing>(`/listings/${id}`),

  getMyListings: () => request<Listing[]>('/me/listings', { auth: true }),

  createListing: (body: Record<string, unknown>) =>
    request<Listing>('/listings', { method: 'POST', auth: true, body: JSON.stringify(body) }),

  updateListing: (id: string, body: Record<string, unknown>) =>
    request<Listing>(`/listings/${id}`, {
      method: 'PATCH',
      auth: true,
      body: JSON.stringify(body),
    }),

  deleteListing: (id: string) =>
    request<{ message: string }>(`/listings/${id}`, { method: 'DELETE', auth: true }),

  uploadListingImage: (listingId: string, file: File) => {
    const formData = new FormData();
    formData.append('file', file);
    return request<ListingImage>(`/listings/${listingId}/images`, {
      method: 'POST',
      auth: true,
      body: formData,
    });
  },

  removeListingImage: (listingId: string, imageId: string) =>
    request<{ message: string }>(`/listings/${listingId}/images/${imageId}`, {
      method: 'DELETE',
      auth: true,
    }),

  searchBooks: (q?: string) =>
    request<PaginatedResponse<Book>>(`/books${q ? `?q=${encodeURIComponent(q)}` : ''}`),

  createRequest: (
    listingId: string,
    body: { fulfilmentMethod: 'PICKUP' | 'SHIPPING'; note?: string },
  ) =>
    request<OrderRequestItem>(`/listings/${listingId}/requests`, {
      method: 'POST',
      auth: true,
      body: JSON.stringify(body),
    }),

  getMyRequests: () => request<OrderRequestItem[]>('/me/requests', { auth: true }),

  getIncomingRequests: () => request<OrderRequestItem[]>('/me/incoming-requests', { auth: true }),

  updateRequestStatus: (requestId: string, status: string) =>
    request<OrderRequestItem>(`/requests/${requestId}/status`, {
      method: 'PATCH',
      auth: true,
      body: JSON.stringify({ status }),
    }),

  proposeExchange: (
    listingId: string,
    body: { offeredListingId: string; message?: string },
  ) =>
    request<ExchangeProposalItem>(`/listings/${listingId}/exchange-proposals`, {
      method: 'POST',
      auth: true,
      body: JSON.stringify(body),
    }),

  getMyExchangeProposals: () =>
    request<ExchangeProposalItem[]>('/me/exchange-proposals', { auth: true }),

  updateExchangeStatus: (proposalId: string, status: string) =>
    request<ExchangeProposalItem>(`/exchange-proposals/${proposalId}/status`, {
      method: 'PATCH',
      auth: true,
      body: JSON.stringify({ status }),
    }),

  getConversations: () => request<ConversationItem[]>('/conversations', { auth: true }),

  startConversation: (listingId: string) =>
    request<ConversationItem>('/conversations', {
      method: 'POST',
      auth: true,
      body: JSON.stringify({ listingId }),
    }),

  getMessages: (conversationId: string) =>
    request<MessageItem[]>(`/conversations/${conversationId}/messages`, { auth: true }),

  sendMessage: (conversationId: string, messageText: string) =>
    request<MessageItem>(`/conversations/${conversationId}/messages`, {
      method: 'POST',
      auth: true,
      body: JSON.stringify({ messageText }),
    }),

  getWishlist: () => request<WishlistItem[]>('/me/wishlist', { auth: true }),

  addToWishlist: (listingId: string) =>
    request<WishlistItem>(`/me/wishlist/${listingId}`, { method: 'POST', auth: true }),

  removeFromWishlist: (listingId: string) =>
    request<{ message: string }>(`/me/wishlist/${listingId}`, { method: 'DELETE', auth: true }),

  getNotifications: () => request<NotificationItem[]>('/me/notifications', { auth: true }),

  markNotificationRead: (id: string) =>
    request<NotificationItem>(`/me/notifications/${id}/read`, { method: 'PATCH', auth: true }),

  submitReview: (body: { orderRequestId: string; rating: number; comment?: string }) =>
    request('/reviews', { method: 'POST', auth: true, body: JSON.stringify(body) }),

  submitReport: (body: {
    targetType: ReportTargetType;
    targetId: string;
    reason: string;
    details?: string;
  }) => request('/reports', { method: 'POST', auth: true, body: JSON.stringify(body) }),

  adminOverview: () =>
    request<{
      activeUsers: number;
      availableListings: number;
      openReports: number;
      totalOrders: number;
    }>('/admin/overview', { auth: true }),

  adminReports: (status?: ReportStatus) =>
    request<
      Array<{
        id: string;
        targetType: ReportTargetType;
        targetId: string;
        reason: string;
        details: string | null;
        status: ReportStatus;
        createdAt: string;
        reporter: { id: string; name: string; email: string };
      }>
    >(`/admin/reports${status ? `?status=${status}` : ''}`, { auth: true }),

  adminModerateReport: (id: string, body: { status: ReportStatus; notes?: string }) =>
    request(`/admin/reports/${id}`, {
      method: 'PATCH',
      auth: true,
      body: JSON.stringify(body),
    }),

  getMyDashboard: () => request<UserDashboardSummary>('/me/dashboard', { auth: true }),

  getRecentlyViewed: () => request<Listing[]>('/me/recently-viewed', { auth: true }),

  getColleges: (q?: string) =>
    request<PaginatedResponse<CollegeItem>>(
      `/colleges${q ? `?q=${encodeURIComponent(q)}` : ''}`,
    ),

  getMyStudentVerifications: () =>
    request<StudentVerificationItem[]>('/me/student-verification', { auth: true }),

  submitStudentVerification: (formData: FormData) =>
    request<StudentVerificationItem>('/me/student-verification', {
      method: 'POST',
      auth: true,
      body: formData,
    }),

  markConversationRead: (conversationId: string) =>
    request<{ readAt: string }>(`/conversations/${conversationId}/read`, {
      method: 'PATCH',
      auth: true,
    }),

  initiateOrderPayment: (orderId: string, idempotencyKey: string) =>
    request<PaymentTransactionItem>(`/payments/orders/${orderId}/initiate`, {
      method: 'POST',
      auth: true,
      headers: { 'idempotency-key': idempotencyKey },
      body: JSON.stringify({ idempotencyKey }),
    }),

  verifyOrderPayment: (body: {
    providerOrderId: string;
    providerPaymentId: string;
    providerSignature: string;
  }) =>
    request<PaymentTransactionItem>('/payments/verify', {
      method: 'POST',
      auth: true,
      body: JSON.stringify(body),
    }),

  getMyPayments: () => request<PaymentTransactionItem[]>('/me/payments', { auth: true }),

  lookupBookByIsbn: (isbn: string) =>
    request<IsbnLookupResult>(`/books/isbn/${encodeURIComponent(isbn)}`),

  suggestListingMetadata: (body: {
    title: string;
    author?: string;
    condition?: string;
    isbn?: string;
  }) =>
    request<MetadataSuggestionResult>('/listings/suggest-metadata', {
      method: 'POST',
      auth: true,
      body: JSON.stringify(body),
    }),

  getRecommendedListings: (limit = 6) =>
    request<Listing[]>(`/listings/recommendations?limit=${limit}`, { auth: true }),

  adminAnalytics: () => request<PlatformAnalytics>('/admin/analytics', { auth: true }),

  adminPendingVerifications: () =>
    request<StudentVerificationItem[]>('/admin/student-verifications', { auth: true }),

  adminReviewVerification: (
    id: string,
    body: { status: 'APPROVED' | 'REJECTED'; reviewNote?: string },
  ) =>
    request<StudentVerificationItem>(`/admin/student-verifications/${id}`, {
      method: 'PATCH',
      auth: true,
      body: JSON.stringify(body),
    }),

  adminAuditLogs: () =>
    request<
      Array<{
        id: string;
        action: string;
        targetType: string;
        targetId: string;
        notes: string | null;
        createdAt: string;
        admin: { id: string; name: string; role: string };
      }>
    >('/admin/audit-logs', { auth: true }),
};

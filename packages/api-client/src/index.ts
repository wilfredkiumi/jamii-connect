/**
 * Typed access to the Join Jamii API routes, shared by the website and the
 * mobile app.
 *
 * Every function returns `{ data, error }` rather than throwing. `error` is
 * non-null only for genuine failures: an empty result is `data: []`, never a
 * silent fallback.
 *
 * The website calls it with `baseUrl: ''` and relies on its session cookies.
 * The mobile app passes the API origin and a `getToken` that returns the
 * member's Cognito ID token, sent as `Authorization: Bearer <token>`.
 */

export interface ApiResult<T> {
  data: T | null;
  error: Error | null;
}

/** A photo to upload: a Blob in the browser, a local file in React Native. */
export type PhotoFile = Blob | { uri: string; name?: string; type?: string };

export interface ApiClientOptions {
  /** API origin, e.g. https://joinjamii.com. Empty for same-origin requests. */
  baseUrl?: string;
  /** Returns the Cognito ID token, or null when signed out. */
  getToken?: () => Promise<string | null>;
}

type ListParams = Record<string, string | number | boolean | undefined>;
type ListingKind = 'job' | 'event' | 'service';

const LISTING_PATH: Record<ListingKind, string> = { job: 'jobs', event: 'events', service: 'services' };

function toQueryString(params: ListParams) {
  const search = new URLSearchParams();
  for (const [key, value] of Object.entries(params)) {
    if (value !== undefined && value !== '') search.set(key, String(value));
  }
  const qs = search.toString();
  return qs ? `?${qs}` : '';
}

function isFormData(body: unknown): body is FormData {
  return typeof FormData !== 'undefined' && body instanceof FormData;
}

/** Plain-English message for a failed request whose body carries no error text. */
export function friendlyError(status: number): string {
  if (status === 401) return 'Please sign in again to carry on.';
  if (status === 403) return "You don't have permission to do that.";
  if (status === 404) return "We couldn't find that. It may have been removed.";
  if (status === 413) return 'That file is too large.';
  if (status === 429) return 'Too many attempts. Please wait a minute and try again.';
  if (status >= 500) return 'Something went wrong on our side. Please try again in a moment.';
  return 'Something went wrong. Please try again.';
}

export function createApiClient({ baseUrl = '', getToken }: ApiClientOptions = {}) {
  const origin = baseUrl.replace(/\/$/, '');

  async function request<T>(path: string, init?: RequestInit): Promise<ApiResult<T>> {
    try {
      const token = getToken ? await getToken() : null;
      const headers: Record<string, string> = {
        // The runtime sets its own header for forms, because it includes the boundary.
        ...(isFormData(init?.body) ? {} : { 'Content-Type': 'application/json' }),
        ...(token ? { Authorization: `Bearer ${token}` } : {}),
        ...(init?.headers as Record<string, string> | undefined),
      };
      const response = await fetch(`${origin}${path}`, { ...init, headers });

      if (!response.ok) {
        const body = await response.json().catch(() => null);
        const message =
          (body && typeof body.error === 'string' && body.error) || friendlyError(response.status);
        return { data: null, error: new Error(message) };
      }

      return { data: (await response.json()) as T, error: null };
    } catch (cause) {
      return {
        data: null,
        error: new Error("Couldn't reach Join Jamii. Check your connection and try again."),
      };
    }
  }

  /** Sends one JPEG as the raw request body. */
  async function uploadJpeg<T>(path: string, method: 'POST' | 'PUT', photo: PhotoFile) {
    const body = photo instanceof Blob ? photo : await (await fetch(photo.uri)).blob();
    return request<T>(path, { method, body, headers: { 'Content-Type': 'image/jpeg' } });
  }

  return {
    // Jobs
    listJobs: <T>(params: ListParams = {}) => request<T[]>(`/api/jobs${toQueryString(params)}`),
    searchJobs: <T>(q: string) => request<T[]>(`/api/jobs${toQueryString({ q })}`),
    getJob: <T>(id: string, opts: { countView?: boolean } = {}) =>
      request<T>(`/api/jobs/${id}${opts.countView ? '?view=1' : ''}`),
    createJob: <T>(job: unknown) => request<T>('/api/jobs', { method: 'POST', body: JSON.stringify(job) }),

    // Events
    listEvents: <T>(params: ListParams = {}) => request<T[]>(`/api/events${toQueryString(params)}`),
    searchEvents: <T>(q: string) => request<T[]>(`/api/events${toQueryString({ q })}`),
    getEvent: <T>(id: string) => request<T>(`/api/events/${id}`),
    createEvent: <T>(event: unknown) =>
      request<T>('/api/events', { method: 'POST', body: JSON.stringify(event) }),
    /** RSVP to a free event. Returns the new attendee count. */
    attendEvent: (id: string) =>
      request<{ attending: boolean; current_attendees: number }>(`/api/events/${id}/attend`, { method: 'POST' }),
    leaveEvent: (id: string) =>
      request<{ attending: boolean; current_attendees: number }>(`/api/events/${id}/attend`, { method: 'DELETE' }),

    // Services
    listServices: <T>(params: ListParams = {}) => request<T[]>(`/api/services${toQueryString(params)}`),
    searchServices: <T>(q: string) => request<T[]>(`/api/services${toQueryString({ q })}`),
    getService: <T>(id: string) => request<T>(`/api/services/${id}`),
    createService: <T>(service: unknown) =>
      request<T>('/api/services', { method: 'POST', body: JSON.stringify(service) }),

    // My listings: the signed-in member's own jobs, events and services.
    listMyListings: <T>() => request<T>('/api/me/listings'),
    updateListing: <T>(kind: ListingKind, id: string, changes: unknown) =>
      request<T>(`/api/${LISTING_PATH[kind]}/${id}`, { method: 'PATCH', body: JSON.stringify(changes) }),
    deleteListing: (kind: ListingKind, id: string) =>
      request<{ deleted: boolean }>(`/api/${LISTING_PATH[kind]}/${id}`, { method: 'DELETE' }),

    // Posts
    listPosts: <T>(params: ListParams = {}) => request<T[]>(`/api/posts${toQueryString(params)}`),
    getPost: <T>(id: string) => request<T>(`/api/posts/${id}`),
    deletePost: (id: string) => request<{ deleted: boolean }>(`/api/posts/${id}`, { method: 'DELETE' }),
    likePost: (id: string) => request<{ liked: boolean; likes_count: number }>(`/api/posts/${id}/like`, { method: 'POST' }),
    unlikePost: (id: string) => request<{ liked: boolean; likes_count: number }>(`/api/posts/${id}/like`, { method: 'DELETE' }),
    createPost: <T>(post: { content: string; tags: string[]; photos: PhotoFile[] }) => {
      if (post.photos.length === 0) {
        return request<T>('/api/posts', {
          method: 'POST',
          body: JSON.stringify({ content: post.content, tags: post.tags }),
        });
      }
      const form = new FormData();
      form.set('content', post.content);
      post.tags.forEach((tag) => form.append('tags', tag));
      post.photos.forEach((photo, i) => {
        const name = `photo-${i + 1}.jpg`;
        if (photo instanceof Blob) form.append('photos', photo, name);
        // React Native's FormData takes a local file reference instead of a Blob.
        else form.append('photos', { uri: photo.uri, name, type: 'image/jpeg' } as unknown as Blob);
      });
      return request<T>('/api/posts', { method: 'POST', body: form });
    },

    // Forum topics
    listForumTopics: <T>(categorySlug: string, forumSlug: string) =>
      request<T[]>(`/api/forums/topics${toQueryString({ category_slug: categorySlug, forum_slug: forumSlug })}`),
    createForumTopic: <T>(input: { category_slug: string; forum_slug: string; title: string; content: string }) =>
      request<T>('/api/forums/topics', { method: 'POST', body: JSON.stringify(input) }),
    getForumTopic: <T>(id: string) => request<T>(`/api/forums/topics/${id}`),
    createForumReply: <T>(topicId: string, content: string) =>
      request<T>(`/api/forums/topics/${topicId}/posts`, { method: 'POST', body: JSON.stringify({ content }) }),

    // People
    searchUsers: <T>(params: ListParams | string = {}) =>
      request<T[]>(`/api/profiles${toQueryString(typeof params === 'string' ? { q: params } : params)}`),
    getMember: <T>(id: string) => request<T>(`/api/profiles/${id}`),
    addGalleryPhoto: <T>(photo: PhotoFile) => uploadJpeg<T>('/api/photos', 'POST', photo),
    deletePhoto: (id: string) => request<{ deleted: boolean }>(`/api/photos/${id}`, { method: 'DELETE' }),

    // Connections
    listConnections: <T>() => request<T[]>('/api/connections'),
    createConnection: <T>(addressee_id: string, message?: string) =>
      request<T>('/api/connections', { method: 'POST', body: JSON.stringify({ addressee_id, message }) }),
    respondToConnection: <T>(id: string, status: 'accepted' | 'declined') =>
      request<T>('/api/connections', { method: 'PATCH', body: JSON.stringify({ id, status }) }),
    /** Withdraw a request you sent that hasn't been answered yet. */
    cancelConnection: (id: string) =>
      request<{ cancelled: true }>(`/api/connections?id=${encodeURIComponent(id)}`, { method: 'DELETE' }),

    // Own profile
    getUserProfile: <T>() => request<T>('/api/profile'),
    getDashboardStats: <T>() => request<T>('/api/stats'),
    updateUserProfile: <T>(updates: unknown) =>
      request<T>('/api/profile', { method: 'PATCH', body: JSON.stringify(updates) }),
    uploadProfilePhoto: (photo: PhotoFile) =>
      uploadJpeg<{ avatar_url: string | null }>('/api/profile/photo', 'PUT', photo),
    removeProfilePhoto: () => request<{ avatar_url: string | null }>('/api/profile/photo', { method: 'DELETE' }),

    // Trust: phone verification and vouching
    getTrustStatus: <T>() => request<T>('/api/me/trust'),
    startPhoneVerification: (phone: string) =>
      request<{ ok: true; phone: string }>('/api/me/phone', { method: 'POST', body: JSON.stringify({ phone }) }),
    confirmPhoneVerification: (code: string) =>
      request<{ ok: true; phone: string }>('/api/me/phone', { method: 'PUT', body: JSON.stringify({ code }) }),
    getVouchStatus: (memberId: string) =>
      request<{ member_limited: boolean; vouched: boolean; vouched_by_me: boolean; can_vouch: boolean }>(
        `/api/profiles/${encodeURIComponent(memberId)}/vouch`
      ),
    // Blocking (App Store guideline 1.2)
    getBlockStatus: (memberId: string) =>
      request<{ blocked: boolean }>(`/api/profiles/${encodeURIComponent(memberId)}/block`),
    blockMember: (memberId: string) =>
      request<{ blocked: boolean }>(`/api/profiles/${encodeURIComponent(memberId)}/block`, { method: 'POST' }),
    unblockMember: (memberId: string) =>
      request<{ blocked: boolean }>(`/api/profiles/${encodeURIComponent(memberId)}/block`, { method: 'DELETE' }),
    listBlocked: () =>
      request<{ id: string; full_name: string | null; avatar_url: string | null; blocked_at: string }[]>('/api/me/blocks'),
    vouchFor: (memberId: string) =>
      request<{ ok: true }>(`/api/profiles/${encodeURIComponent(memberId)}/vouch`, { method: 'POST' }),

    // Invites
    /** The member's reusable share link, created the first time it's asked for. */
    getInviteLink: () => request<{ invitation: { code: string } }>('/api/invitations', { method: 'POST' }),
    sendEmailInvite: (email: string, note?: string) =>
      request<{ ok: true }>('/api/invitations/email', { method: 'POST', body: JSON.stringify({ email, note }) }),

    // AI: recommendations and writing helpers. Drafts are never saved or sent
    // until the member chooses to.
    getRecommendations: <T>() => request<T>('/api/recommendations'),
    suggestIcebreakers: (person_id: string) =>
      request<{ messages: string[] }>('/api/ai/icebreakers', { method: 'POST', body: JSON.stringify({ person_id }) }),
    draftBio: (notes: string) =>
      request<{ bios: string[]; suggested_interests: string[]; suggested_skills: string[] }>('/api/ai/bio', {
        method: 'POST',
        body: JSON.stringify({ notes }),
      }),
    draftListing: (kind: 'job' | 'event' | 'service', notes: string, context?: Record<string, unknown>) =>
      request<{ title: string; description: string; tags: string[]; requirements: string[]; benefits: string[] }>(
        '/api/ai/listing',
        { method: 'POST', body: JSON.stringify({ kind, notes, context }) }
      ),

    // In-app notifications and preferences
    listNotifications: <T>(params: { limit?: number; before?: string } = {}) =>
      request<{ items: T[]; unread: number }>(`/api/notifications${toQueryString(params)}`),
    unreadNotificationCount: () => request<{ unread: number }>('/api/notifications?count_only=1'),
    markNotificationsRead: (ids?: string[]) =>
      request<{ unread: number }>('/api/notifications', { method: 'PATCH', body: JSON.stringify({ ids }) }),
    getNotificationPreferences: () =>
      request<{ push: Record<string, boolean>; digest_frequency: 'daily' | 'weekly' | 'off' }>(
        '/api/notifications/preferences'
      ),
    saveNotificationPreferences: (prefs: { push: Record<string, boolean>; digest_frequency: 'daily' | 'weekly' | 'off' }) =>
      request<{ push: Record<string, boolean>; digest_frequency: 'daily' | 'weekly' | 'off' }>(
        '/api/notifications/preferences',
        { method: 'PUT', body: JSON.stringify(prefs) }
      ),

    /** News and offers from Join Jamii by email. Off until the member says yes. */
    getNewsEmails: () => request<{ subscribed: boolean }>('/api/me/news'),
    saveNewsEmails: (subscribed: boolean, source: 'signup_app' | 'settings_app') =>
      request<{ subscribed: boolean }>('/api/me/news', { method: 'PUT', body: JSON.stringify({ subscribed, source }) }),

    // Push notifications (mobile app)
    registerDevice: (token: string, platform: 'ios' | 'android') =>
      request<{ registered: boolean }>('/api/devices', { method: 'POST', body: JSON.stringify({ token, platform }) }),
    unregisterDevice: (token: string) =>
      request<{ removed: boolean }>('/api/devices', { method: 'DELETE', body: JSON.stringify({ token }) }),

    // Account and safety
    /** Erases the member's data. The caller then deletes the Cognito user. */
    deleteAccount: () =>
      request<{ deleted: boolean }>('/api/account', { method: 'DELETE', body: JSON.stringify({ confirm: 'DELETE' }) }),
    reportContent: (input: {
      content_type: 'post' | 'job' | 'event' | 'service' | 'forum_topic' | 'forum_post' | 'profile' | 'photo';
      content_id: string;
      reason: 'spam' | 'scam' | 'harassment' | 'hate' | 'illegal' | 'misleading' | 'other';
      details?: string;
    }) => request<{ reported: boolean }>('/api/reports', { method: 'POST', body: JSON.stringify(input) }),

    // Stripe checkout: creates a Checkout Session and returns the Stripe-hosted URL.
    // Website only: promotions are sold on the web, never inside the mobile app.
    createCheckoutSession: (input: {
      product_type: 'event_ticket' | 'featured_service' | 'featured_job' | 'featured_event';
      reference_id: string;
      quantity?: number;
    }) => request<{ url: string }>('/api/stripe/checkout', { method: 'POST', body: JSON.stringify(input) }),

    // Stripe customer portal: view past payments and update payment methods.
    createPortalSession: () => request<{ url: string }>('/api/stripe/portal', { method: 'POST' }),
  };
}

export type ApiClient = ReturnType<typeof createApiClient>;

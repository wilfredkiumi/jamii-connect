/**
 * Browser-side access to the Postgres-backed API routes.
 *
 * Every function returns `{ data, error }` rather than throwing, matching the
 * shape the page components already destructure. `error` is non-null only for
 * genuine failures — an empty result is `data: []`, never a silent fallback.
 */

export interface ApiResult<T> {
  data: T | null;
  error: Error | null;
}

async function request<T>(path: string, init?: RequestInit): Promise<ApiResult<T>> {
  try {
    const response = await fetch(path, {
      ...init,
      // The browser sets its own header for forms, because it includes the boundary.
      headers:
        init?.body instanceof FormData
          ? init.headers
          : { 'Content-Type': 'application/json', ...init?.headers },
    });

    if (!response.ok) {
      const body = await response.json().catch(() => null);
      const message =
        (body && typeof body.error === 'string' && body.error) ||
        `Request failed with status ${response.status}`;
      return { data: null, error: new Error(message) };
    }

    return { data: (await response.json()) as T, error: null };
  } catch (cause) {
    return {
      data: null,
      error: cause instanceof Error ? cause : new Error('Network request failed'),
    };
  }
}

function toQueryString(params: Record<string, string | number | boolean | undefined>) {
  const search = new URLSearchParams();
  for (const [key, value] of Object.entries(params)) {
    if (value !== undefined && value !== '') search.set(key, String(value));
  }
  const qs = search.toString();
  return qs ? `?${qs}` : '';
}

type ListParams = Record<string, string | number | boolean | undefined>;

// Jobs
export const listJobs = <T>(params: ListParams = {}) =>
  request<T[]>(`/api/jobs${toQueryString(params)}`);
export const searchJobs = <T>(q: string) => request<T[]>(`/api/jobs${toQueryString({ q })}`);
export const getJob = <T>(id: string) => request<T>(`/api/jobs/${id}`);
export const createJob = <T>(job: unknown) =>
  request<T>('/api/jobs', { method: 'POST', body: JSON.stringify(job) });

// Events
export const listEvents = <T>(params: ListParams = {}) =>
  request<T[]>(`/api/events${toQueryString(params)}`);
export const searchEvents = <T>(q: string) => request<T[]>(`/api/events${toQueryString({ q })}`);
export const getEvent = <T>(id: string) => request<T>(`/api/events/${id}`);
export const createEvent = <T>(event: unknown) =>
  request<T>('/api/events', { method: 'POST', body: JSON.stringify(event) });

// Services
export const listServices = <T>(params: ListParams = {}) =>
  request<T[]>(`/api/services${toQueryString(params)}`);
export const searchServices = <T>(q: string) =>
  request<T[]>(`/api/services${toQueryString({ q })}`);
export const getService = <T>(id: string) => request<T>(`/api/services/${id}`);

// My listings: the signed-in member's own jobs, events and services.
export const listMyListings = <T>() => request<T>('/api/me/listings');
const LISTING_PATH = { job: 'jobs', event: 'events', service: 'services' } as const;
export const updateListing = <T>(kind: keyof typeof LISTING_PATH, id: string, changes: unknown) =>
  request<T>(`/api/${LISTING_PATH[kind]}/${id}`, { method: 'PATCH', body: JSON.stringify(changes) });
export const deleteListing = (kind: keyof typeof LISTING_PATH, id: string) =>
  request<{ deleted: boolean }>(`/api/${LISTING_PATH[kind]}/${id}`, { method: 'DELETE' });

// Posts
export const listPosts = <T>(params: ListParams = {}) =>
  request<T[]>(`/api/posts${toQueryString(params)}`);
export const getPost = <T>(id: string) => request<T>(`/api/posts/${id}`);
export const createPost = <T>(post: { content: string; tags: string[]; photos: Blob[] }) => {
  if (post.photos.length === 0) {
    return request<T>('/api/posts', {
      method: 'POST',
      body: JSON.stringify({ content: post.content, tags: post.tags }),
    });
  }
  const form = new FormData();
  form.set('content', post.content);
  post.tags.forEach((tag) => form.append('tags', tag));
  post.photos.forEach((photo, i) => form.append('photos', photo, `photo-${i + 1}.jpg`));
  return request<T>('/api/posts', { method: 'POST', body: form });
};

// Forum topics
export const listForumTopics = <T>(categorySlug: string, forumSlug: string) =>
  request<T[]>(
    `/api/forums/topics${toQueryString({ category_slug: categorySlug, forum_slug: forumSlug })}`
  );
export const createForumTopic = <T>(input: {
  category_slug: string;
  forum_slug: string;
  title: string;
  content: string;
}) =>
  request<T>('/api/forums/topics', {
    method: 'POST',
    body: JSON.stringify(input),
  });
export const getForumTopic = <T>(id: string) => request<T>(`/api/forums/topics/${id}`);
export const createForumReply = <T>(topicId: string, content: string) =>
  request<T>(`/api/forums/topics/${topicId}/posts`, {
    method: 'POST',
    body: JSON.stringify({ content }),
  });

// People
export const searchUsers = <T>(params: ListParams | string = {}) =>
  request<T[]>(`/api/profiles${toQueryString(typeof params === 'string' ? { q: params } : params)}`);

export const getMember = <T>(id: string) => request<T>(`/api/profiles/${id}`);
export const addGalleryPhoto = <T>(photo: Blob) =>
  request<T>('/api/photos', {
    method: 'POST',
    body: photo,
    headers: { 'Content-Type': 'image/jpeg' },
  });

// Connections
export const listConnections = <T>() => request<T[]>('/api/connections');
export const createConnection = <T>(addressee_id: string, message?: string) =>
  request<T>('/api/connections', {
    method: 'POST',
    body: JSON.stringify({ addressee_id, message }),
  });
export const respondToConnection = <T>(id: string, status: 'accepted' | 'declined') =>
  request<T>('/api/connections', { method: 'PATCH', body: JSON.stringify({ id, status }) });

// Own profile
export const getUserProfile = <T>() => request<T>('/api/profile');
export const getDashboardStats = <T>() => request<T>('/api/stats');
export const updateUserProfile = <T>(updates: unknown) =>
  request<T>('/api/profile', { method: 'PATCH', body: JSON.stringify(updates) });
export const uploadProfilePhoto = (photo: Blob) =>
  request<{ avatar_url: string | null }>('/api/profile/photo', {
    method: 'PUT',
    body: photo,
    headers: { 'Content-Type': 'image/jpeg' },
  });
export const removeProfilePhoto = () =>
  request<{ avatar_url: string | null }>('/api/profile/photo', { method: 'DELETE' });
/** Window event carrying the new photo URL (or null), so the header can update. */
export const PROFILE_PHOTO_CHANGED = 'jamii:profile-photo-changed';

// Stripe checkout — creates a Checkout Session and returns the Stripe-hosted URL.
export const createCheckoutSession = (input: {
  product_type: 'event_ticket' | 'featured_service' | 'featured_job' | 'featured_event';
  reference_id: string;
  quantity?: number;
}) =>
  request<{ url: string }>('/api/stripe/checkout', {
    method: 'POST',
    body: JSON.stringify(input),
  });

// Stripe customer portal — view past payments / update payment methods.
export const createPortalSession = () =>
  request<{ url: string }>('/api/stripe/portal', { method: 'POST' });

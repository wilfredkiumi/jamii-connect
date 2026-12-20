/**
 * Browser-side access to the Postgres-backed API routes.
 *
 * The functions live in packages/api-client so the mobile app shares them.
 * The website calls same-origin and its Amplify session cookies authenticate
 * each request.
 */
import { createApiClient } from '@jamii/api-client';

export type { ApiResult } from '@jamii/api-client';

const api = createApiClient();

export const {
  listJobs,
  searchJobs,
  getJob,
  createJob,
  listEvents,
  searchEvents,
  getEvent,
  createEvent,
  attendEvent,
  leaveEvent,
  listServices,
  searchServices,
  getService,
  createService,
  listMyListings,
  updateListing,
  deleteListing,
  listPosts,
  getPost,
  likePost,
  unlikePost,
  createPost,
  listForumTopics,
  createForumTopic,
  getForumTopic,
  createForumReply,
  searchUsers,
  getMember,
  addGalleryPhoto,
  listConnections,
  createConnection,
  respondToConnection,
  cancelConnection,
  getUserProfile,
  getDashboardStats,
  updateUserProfile,
  uploadProfilePhoto,
  removeProfilePhoto,
  createCheckoutSession,
  createPortalSession,
  sendEmailInvite,
  getTrustStatus,
  startPhoneVerification,
  confirmPhoneVerification,
  getVouchStatus,
  vouchFor,
  getRecommendations,
  suggestIcebreakers,
  draftBio,
  draftListing,
  listNotifications,
  unreadNotificationCount,
  markNotificationsRead,
  getNotificationPreferences,
  saveNotificationPreferences,
} = api;

/** Window event carrying the new photo URL (or null), so the header can update. */
export const PROFILE_PHOTO_CHANGED = 'jamii:profile-photo-changed';

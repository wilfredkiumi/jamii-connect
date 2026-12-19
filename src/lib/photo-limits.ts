/** Shared by the browser and the API, so it must not import server code. */
export const MAX_GALLERY_PHOTOS = 12;
export const MAX_POST_PHOTOS = 4;
/** Four of these plus the text stay under Vercel's 4.5 MB request limit. */
export const MAX_SHARED_PHOTO_BYTES = 1024 * 1024;

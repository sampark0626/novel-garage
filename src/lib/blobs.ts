import { getStore } from "@netlify/blobs";

/**
 * Returns the Netlify Blobs store for uploaded images.
 * Note: getStore("images") opens a site-wide store shared across production
 * and deploy previews. Use deploy-isolated stores if preview testing writes
 * throwaway data.
 */
export function getImageStore() {
  return getStore("images");
}

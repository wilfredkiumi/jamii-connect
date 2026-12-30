import { revalidatePath } from 'next/cache';

/** Town pages are saved copies. Call this after anything that changes which shops they show. */
export function refreshShopPages() {
  // Next matches the page's file path here, so the (main) route group is needed.
  revalidatePath('/(main)/services/african-shops/[city]', 'page');
  revalidatePath('/(main)/services/african-shops/[city]/butchers', 'page');
}

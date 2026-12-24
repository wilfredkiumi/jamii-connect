/** Which "Find your people" picture to open on, so each visit starts on the next one. */

const KEY = 'jamii-people-picture'

/**
 * Returns the picture for this visit and records the one after it for next time.
 * Falls back to the first picture when the browser blocks storage.
 */
export function pictureForThisVisit(count: number, storage: () => Pick<Storage, 'getItem' | 'setItem'>): number {
  try {
    const store = storage()
    const saved = Number(store.getItem(KEY))
    const index = Number.isInteger(saved) && saved >= 0 ? saved % count : 0
    store.setItem(KEY, String((index + 1) % count))
    return index
  } catch {
    return 0
  }
}

import { describe, expect, it } from 'vitest'
import { pictureForThisVisit } from '@/lib/people-pictures'

function memoryStore(initial?: string) {
  let value: string | null = initial ?? null
  return {
    getItem: () => value,
    setItem: (_key: string, next: string) => {
      value = next
    },
  }
}

describe('pictureForThisVisit', () => {
  it('starts on the first picture, then moves on one each visit and wraps round', () => {
    const store = memoryStore()
    expect([1, 2, 3, 4].map(() => pictureForThisVisit(3, () => store))).toEqual([0, 1, 2, 0])
  })

  it('ignores a saved value that is not a picture', () => {
    for (const bad of ['banana', '-2', '1.5']) {
      expect(pictureForThisVisit(3, () => memoryStore(bad))).toBe(0)
    }
    expect(pictureForThisVisit(3, () => memoryStore('7'))).toBe(1)
  })

  it('shows the first picture when storage is blocked', () => {
    const blocked = () => {
      throw new Error('SecurityError')
    }
    expect(pictureForThisVisit(3, blocked)).toBe(0)
  })
})

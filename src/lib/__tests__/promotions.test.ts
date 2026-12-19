import { describe, expect, it } from 'vitest'
import { PROMOTIONS, isFeaturedNow, promotionEnd, promotionSummary } from '@/lib/promotions'

const now = new Date('2027-01-10T12:00:00Z')
const day = 86_400_000

describe('promotionEnd', () => {
  it('runs from now when the listing is not featured', () => {
    expect(promotionEnd({ days: 7, now }).getTime()).toBe(now.getTime() + 7 * day)
  })

  it('ignores a promotion that has already ended', () => {
    const ended = new Date(now.getTime() - day)
    expect(promotionEnd({ days: 7, currentUntil: ended, now }).getTime()).toBe(now.getTime() + 7 * day)
  })

  it('extends from the current end while still featured', () => {
    const current = new Date(now.getTime() + 3 * day)
    expect(promotionEnd({ days: 7, currentUntil: current, now }).getTime()).toBe(now.getTime() + 10 * day)
  })

  it('stops an event promotion when the event starts', () => {
    const start = new Date(now.getTime() + 5 * day)
    expect(promotionEnd({ days: 14, capAt: start, now }).getTime()).toBe(start.getTime())
  })
})

describe('promotion copy', () => {
  it('matches the prices charged', () => {
    expect(PROMOTIONS.job.amount).toBe(2500)
    expect(promotionSummary('job')).toBe('£25 for 30 days')
    expect(promotionSummary('event')).toBe('£15 for 14 days')
    expect(promotionSummary('service')).toBe('£15 for 7 days')
  })

  it('treats past or missing end dates as not featured', () => {
    expect(isFeaturedNow(null, now)).toBe(false)
    expect(isFeaturedNow('2027-01-09T00:00:00Z', now)).toBe(false)
    expect(isFeaturedNow('2027-01-11T00:00:00Z', now)).toBe(true)
  })
})

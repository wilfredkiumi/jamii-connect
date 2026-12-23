'use client'

import { useState } from 'react'
import { format } from 'date-fns'
import { Loader2, TrendingUp } from 'lucide-react'
import { toast } from 'sonner'
import { Button } from '@/components/ui/button'
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from '@/components/ui/dialog'
import { createCheckoutSession } from '@/lib/api/client'
import {
  PROMOTIONS,
  formatPrice,
  isFeaturedNow,
  promotionEnd,
  type ListingKind,
} from '@/lib/promotions'

const WHERE: Record<ListingKind, string> = {
  job: 'the top of Jobs',
  event: 'the top of Events',
  service: 'the top of Services',
}

interface Props {
  kind: ListingKind
  id: string
  title: string
  featuredUntil: string | null | undefined
  /** Events: promotion stops when the event starts. */
  startsAt?: string | null
  /** When set, the button is disabled and this is shown as the reason. */
  blockedReason?: string | null
  size?: 'sm' | 'default'
  className?: string
}

/** "Promote" button plus a confirm dialog that sends the owner to Stripe Checkout. */
export function PromoteButton({
  kind,
  id,
  title,
  featuredUntil,
  startsAt,
  blockedReason,
  size = 'sm',
  className,
}: Props) {
  const [open, setOpen] = useState(false)
  const [busy, setBusy] = useState(false)
  const promo = PROMOTIONS[kind]
  const featured = isFeaturedNow(featuredUntil)
  const newEnd = promotionEnd({ days: promo.days, currentUntil: featuredUntil, capAt: startsAt })
  const price = formatPrice(promo.amount)

  const checkout = async () => {
    setBusy(true)
    const { data, error } = await createCheckoutSession({ product_type: promo.product, reference_id: id })
    if (error || !data?.url) {
      toast.error(error?.message || 'Could not start checkout. Please try again.')
      setBusy(false)
      return
    }
    window.location.href = data.url
  }

  return (
    <>
      <Button
        type="button"
        size={size}
        variant={featured ? 'outline' : 'default'}
        className={
          featured
            ? className
            : `bg-[var(--terracotta)] hover:bg-[var(--terracotta-dark)] text-white ${className ?? ''}`
        }
        disabled={Boolean(blockedReason)}
        title={blockedReason ?? undefined}
        onClick={() => setOpen(true)}
      >
        <TrendingUp className="h-4 w-4 mr-1.5" />
        {featured ? 'Extend promotion' : 'Promote'}
      </Button>

      <Dialog open={open} onOpenChange={(o) => !busy && setOpen(o)}>
        <DialogContent>
          <DialogHeader>
            <DialogTitle>{featured ? 'Extend your promotion' : 'Promote your listing'}</DialogTitle>
            <DialogDescription>
              &ldquo;{title}&rdquo; goes to {WHERE[kind]} with a Featured badge.
            </DialogDescription>
          </DialogHeader>
          <div className="rounded-lg border border-[var(--clay-200)] bg-[var(--clay-50)] p-4 space-y-1">
            <p className="text-2xl font-semibold text-[var(--clay)]">{price}</p>
            <p className="text-sm text-[var(--clay-600)]">
              {promo.days} days, one-off payment. No subscription.
            </p>
            <p className="text-sm text-[var(--clay-600)]">
              Featured until <strong>{format(newEnd, 'd MMM yyyy, HH:mm')}</strong>
              {kind === 'event' && startsAt && newEnd.getTime() === new Date(startsAt).getTime()
                ? ', when your event starts'
                : ''}
              .
            </p>
          </div>
          <DialogFooter>
            <Button variant="outline" onClick={() => setOpen(false)} disabled={busy}>
              Cancel
            </Button>
            <Button
              onClick={checkout}
              disabled={busy}
              className="bg-[var(--terracotta)] hover:bg-[var(--terracotta-dark)] text-white"
            >
              {busy ? <Loader2 className="h-4 w-4 mr-2 animate-spin" /> : null}
              Pay {price} with Stripe
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>
    </>
  )
}

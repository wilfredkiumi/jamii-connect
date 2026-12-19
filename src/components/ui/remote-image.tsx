import { cn } from '@/lib/utils'

/**
 * An image hosted on someone else's site, such as an event banner or company
 * logo. next/image only serves hosts listed in next.config, and listing every
 * host would make this site an open image proxy.
 */
export function RemoteImage({ src, alt, className }: { src: string; alt: string; className?: string }) {
  return (
    // eslint-disable-next-line @next/next/no-img-element
    <img
      src={src}
      alt={alt}
      loading="lazy"
      referrerPolicy="no-referrer"
      className={cn('absolute inset-0 h-full w-full object-cover', className)}
    />
  )
}

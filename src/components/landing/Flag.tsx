/* eslint-disable @next/next/no-img-element */

/** A small country flag, drawn as an image because Windows shows flag emoji as letters. */
export default function Flag({ code, className }: { code: string; className?: string }) {
  return (
    <img
      src={`/flags/${code}.svg`}
      alt=""
      width={48}
      height={32}
      loading="lazy"
      className={`shrink-0 rounded object-cover ring-1 ring-black/10 ${className ?? ''}`}
    />
  )
}

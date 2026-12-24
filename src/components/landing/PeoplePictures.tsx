'use client'

import { useEffect, useState } from 'react'
import Image from 'next/image'
import { Pause, Play } from 'lucide-react'
import { pictureForThisVisit } from '@/lib/people-pictures'
import cafe from '@/assets/home/cafe-friends.jpg'
import flatmates from '@/assets/home/flatmates-cooking.jpg'
import football from '@/assets/home/football-teammates.jpg'

const pictures = [
  { src: cafe, position: 'object-[42%_50%]', alt: 'Two friends hugging outside a café while others at the table laugh' },
  { src: flatmates, position: 'object-center', alt: 'Four flatmates laughing as they cook together' },
  { src: football, position: 'object-[50%_40%]', alt: 'Six football teammates laughing together after an evening game' },
]

const CHANGE_EVERY_MS = 30_000

/** Opens on a different picture each visit and fades to the next one every 30 seconds. */
export default function PeoplePictures() {
  const [current, setCurrent] = useState(0)
  const [playing, setPlaying] = useState(false)

  useEffect(() => {
    setCurrent(pictureForThisVisit(pictures.length, () => window.localStorage))
    setPlaying(!window.matchMedia('(prefers-reduced-motion: reduce)').matches)
  }, [])

  useEffect(() => {
    if (!playing) return
    const id = setInterval(() => setCurrent((i) => (i + 1) % pictures.length), CHANGE_EVERY_MS)
    return () => clearInterval(id)
  }, [playing])

  return (
    <div role="group" aria-label="Pictures of people meeting up" className="relative min-h-[380px]">
      {pictures.map((picture, i) => (
        <Image
          key={picture.alt}
          src={picture.src}
          alt={picture.alt}
          aria-hidden={i !== current}
          fill
          sizes="(min-width: 1280px) 616px, (min-width: 1024px) 50vw, 100vw"
          className={`object-cover transition-opacity duration-1000 motion-reduce:transition-none ${picture.position} ${i === current ? 'opacity-100' : 'opacity-0'}`}
        />
      ))}
      <div className="absolute bottom-4 right-4 flex items-center rounded-full bg-[var(--clay)]/80 px-1.5">
        {pictures.map((picture, i) => (
          <button
            key={picture.alt}
            type="button"
            aria-label={`Show picture ${i + 1} of ${pictures.length}`}
            aria-current={i === current}
            onClick={() => {
              setCurrent(i)
              setPlaying(false)
            }}
            className="grid h-11 w-8 cursor-pointer place-items-center rounded-full outline-none focus-visible:ring-2 focus-visible:ring-white"
          >
            <span className={`size-2.5 rounded-full ${i === current ? 'bg-[#E8A317]' : 'bg-white/55'}`} />
          </button>
        ))}
        <button
          type="button"
          aria-label={playing ? 'Pause pictures' : 'Play pictures'}
          onClick={() => setPlaying(!playing)}
          className="grid h-11 w-10 cursor-pointer place-items-center rounded-full text-white outline-none focus-visible:ring-2 focus-visible:ring-white"
        >
          {playing ? <Pause className="size-4 fill-current" /> : <Play className="size-4 fill-current" />}
        </button>
      </div>
    </div>
  )
}

// The brand's signature: the single stroke of the j mark, multiplied. Each strand
// runs from a hometown to the city someone lives in now, and strands that arrive
// in the same city lie side by side. Places only: it never implies member numbers.

const TERRACOTTA = '#EA580C'
const GOLD = '#E8A317'
const FOREST = '#16A34A'
const PAPER = '#FBF7F0'

const ROW = 60
const STROKE = 16

const cities = ['Birmingham', 'London', 'Manchester', 'Leeds'] as const

const hometowns: { name: string; city: (typeof cities)[number]; colour: string }[] = [
  { name: 'Kumasi', city: 'London', colour: GOLD },
  { name: 'Kisumu', city: 'Birmingham', colour: TERRACOTTA },
  { name: 'Kingston', city: 'Birmingham', colour: FOREST },
  { name: 'Enugu', city: 'Manchester', colour: PAPER },
  { name: 'Bulawayo', city: 'London', colour: TERRACOTTA },
  { name: 'Bridgetown', city: 'Leeds', colour: GOLD },
  { name: 'Freetown', city: 'London', colour: FOREST },
  { name: 'Gulu', city: 'Leeds', colour: PAPER },
]

const HEIGHT = hometowns.length * ROW
const CITY_ROW = HEIGHT / cities.length

/** Strands into one city sit edge to edge, ordered by where they start so they don't cross at the end. */
function endY(index: number) {
  const { city } = hometowns[index]
  const siblings = hometowns.flatMap((h, i) => (h.city === city ? [i] : []))
  const centre = (cities.indexOf(city) + 0.5) * CITY_ROW
  return centre + (siblings.indexOf(index) - (siblings.length - 1) / 2) * STROKE
}

export function HometownStrands({ className }: { className?: string }) {
  return (
    <div
      role="img"
      aria-label={`Hometowns joined to the cities people live in now: ${hometowns
        .map((h) => `${h.name} to ${h.city}`)
        .join(', ')}`}
      className={className}
    >
      <div
        aria-hidden
        className="grid grid-cols-[auto_1fr_auto] gap-x-3 text-[15px] sm:gap-x-4 sm:text-lg"
        style={{ height: HEIGHT }}
      >
        <div className="grid text-right text-[var(--clay-300)]" style={{ gridAutoRows: ROW }}>
          {hometowns.map((h) => (
            <span key={h.name} className="self-center">{h.name}</span>
          ))}
        </div>
        <svg
          viewBox={`0 0 100 ${HEIGHT}`}
          preserveAspectRatio="none"
          className="animate-strands-in h-full w-full min-w-0"
        >
          {hometowns.map((h, i) => {
            const from = (i + 0.5) * ROW
            const to = endY(i)
            return (
              <path
                key={h.name}
                d={`M0 ${from} H6 C52 ${from} 44 ${to} 92 ${to} H100`}
                fill="none"
                stroke={h.colour}
                strokeWidth={STROKE}
                vectorEffect="non-scaling-stroke"
              />
            )
          })}
        </svg>
        <div className="grid font-medium text-white" style={{ gridAutoRows: CITY_ROW }}>
          {cities.map((c) => (
            <span key={c} className="self-center">{c}</span>
          ))}
        </div>
      </div>
    </div>
  )
}

/** The same strands gathered and lying flat. Closes a dark section. */
export function StrandBand({ className }: { className?: string }) {
  return (
    <div aria-hidden className={className}>
      {[PAPER, TERRACOTTA, GOLD, FOREST].map((c) => (
        <div key={c} className="h-2" style={{ background: c }} />
      ))}
    </div>
  )
}

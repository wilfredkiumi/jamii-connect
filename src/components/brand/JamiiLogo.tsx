// Join Jamii brand marks. Generated from the "Gathered Line" logo geometry
// (brand/logo/files/generate-logo.py in the project files); edit there and regenerate.

type Tone = 'light' | 'dark';

const PALETTE = {
  light: { stroke: '#1C1917', join: '#78716C', d1: '#C2410C', d2: '#E8A317', d3: '#166534', held: '#E8A317' },
  dark: { stroke: '#FBF7F0', join: '#A8A29E', d1: '#EA580C', d2: '#F59E0B', d3: '#16A34A', held: '#F59E0B' },
} as const;

interface BrandProps {
  /** light = for light backgrounds, dark = for dark backgrounds */
  tone?: Tone;
  className?: string;
  title?: string;
}

/** The "jamii" wordmark. The primary logo. */
export function JamiiWordmark({ tone = 'light', className, title = 'Jamii' }: BrandProps) {
  const c = PALETTE[tone];
  return (
    <svg viewBox="-3 -21.20 236.00 89.20" className={className} role="img" aria-label={title} xmlns="http://www.w3.org/2000/svg">
      <g fill="none" stroke={c.stroke} strokeWidth="10.0" strokeLinecap="round" strokeLinejoin="round"><path d="M35.0 5.0 L35.0 45.0 A15.0 15.0 0 1 1 9.580 34.210" /><circle cx="77.0" cy="25.0" r="20.0" /><path d="M97.0 5.0 L97.0 45.0" /><path d="M122.0 45.0 L122.0 18.0 A13.0 13.0 0 0 1 148.0 18.0 L148.0 45.0 M148.0 18.0 A13.0 13.0 0 0 1 174.0 18.0 L174.0 45.0" /><path d="M199.0 5.0 L199.0 45.0" /><path d="M224.0 5.0 L224.0 45.0" /></g><circle cx="35.000" cy="-11.800" r="6.4" fill={c.d1}/><circle cx="199.000" cy="-11.800" r="6.4" fill={c.d2}/><circle cx="224.000" cy="-11.800" r="6.4" fill={c.d3}/><circle cx="20.0" cy="45.0" r="4.4" fill={c.held}/>
    </svg>
  );
}

/** "join jamii" lockup, for marketing surfaces with room to breathe. */
export function JoinJamiiLockup({ tone = 'light', className, title = 'Join Jamii' }: BrandProps) {
  const c = PALETTE[tone];
  return (
    <svg viewBox="-3 -21.20 434.00 89.20" className={className} role="img" aria-label={title} xmlns="http://www.w3.org/2000/svg">
      <g fill="none" stroke={c.join} strokeWidth="10.0" strokeLinecap="round" strokeLinejoin="round"><path d="M35.0 5.0 L35.0 45.0 A15.0 15.0 0 1 1 9.580 34.210" /><circle cx="77.0" cy="25.0" r="20.0" /><path d="M122.0 5.0 L122.0 45.0" /><path d="M147.0 45.0 L147.0 20.0 A15.0 15.0 0 0 1 177.0 20.0 L177.0 45.0" /></g><circle cx="35.000" cy="-11.800" r="6.4" fill={c.join}/><circle cx="122.000" cy="-11.800" r="6.4" fill={c.join}/><g transform="translate(198.000 0)"><g fill="none" stroke={c.stroke} strokeWidth="10.0" strokeLinecap="round" strokeLinejoin="round"><path d="M35.0 5.0 L35.0 45.0 A15.0 15.0 0 1 1 9.580 34.210" /><circle cx="77.0" cy="25.0" r="20.0" /><path d="M97.0 5.0 L97.0 45.0" /><path d="M122.0 45.0 L122.0 18.0 A13.0 13.0 0 0 1 148.0 18.0 L148.0 45.0 M148.0 18.0 A13.0 13.0 0 0 1 174.0 18.0 L174.0 45.0" /><path d="M199.0 5.0 L199.0 45.0" /><path d="M224.0 5.0 L224.0 45.0" /></g><circle cx="35.000" cy="-11.800" r="6.4" fill={c.d1}/><circle cx="199.000" cy="-11.800" r="6.4" fill={c.d2}/><circle cx="224.000" cy="-11.800" r="6.4" fill={c.d3}/><circle cx="20.0" cy="45.0" r="4.4" fill={c.held}/></g>
    </svg>
  );
}

/** The j mark on its own (avatars, loaders). Never place it beside the wordmark. */
export function JamiiMark({ tone = 'light', className, title = 'Jamii' }: BrandProps) {
  const c = PALETTE[tone];
  return (
    <svg viewBox="0 0 100 100" className={className} role="img" aria-label={title} xmlns="http://www.w3.org/2000/svg">
      <g transform="translate(71.864 68.937) scale(1.19474)"><path d="M0 -27.000 L0 0 A19.5 19.5 0 1 1 -33.046 -14.027" fill="none" stroke={c.stroke} strokeWidth="13.0" strokeLinecap="round" strokeLinejoin="round"/><circle cx="0" cy="-49.100" r="8.6" fill={c.d1}/><circle cx="-19.500" cy="0.000" r="5.8" fill={c.held}/></g>
    </svg>
  );
}

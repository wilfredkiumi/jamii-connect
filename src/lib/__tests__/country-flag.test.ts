import { existsSync } from 'node:fs';
import { join } from 'node:path';
import { describe, expect, it } from 'vitest';
import { ORIGIN_COUNTRIES, RESIDENCE_COUNTRIES, getCountryFlag } from '@jamii/validation';
import { flagCode } from '@/components/ui/country-flag';
import { communities } from '@/lib/communities-data';

describe('country flags', () => {
  it('reads the ISO code from a flag emoji and rejects anything else', () => {
    expect(flagCode('🇰🇪')).toBe('KE');
    expect(flagCode('🌍')).toBeNull();
    expect(flagCode('')).toBeNull();
  });

  it('has an image for every country that maps to a flag', () => {
    const names = [...ORIGIN_COUNTRIES, ...RESIDENCE_COUNTRIES];
    const missing = names.filter((name) => {
      const code = flagCode(getCountryFlag(name));
      return code && !existsSync(join(process.cwd(), 'public/flags', `${code}.svg`));
    });
    expect(missing).toEqual([]);
  });

  it('gives every community a flag', () => {
    expect(communities.filter((c) => !flagCode(getCountryFlag(c.heritage[0])))).toEqual([]);
  });
});

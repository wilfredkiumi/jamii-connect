const FLAGS: Record<string, string> = {
  Kenya: '🇰🇪', Uganda: '🇺🇬', Tanzania: '🇹🇿', Rwanda: '🇷🇼', Burundi: '🇧🇮',
  'South Sudan': '🇸🇸', Ethiopia: '🇪🇹', Somalia: '🇸🇴',
  Nigeria: '🇳🇬', Ghana: '🇬🇭', 'South Africa': '🇿🇦', Zimbabwe: '🇿🇼',
  'Sierra Leone': '🇸🇱', 'DR Congo': '🇨🇩', Cameroon: '🇨🇲',
  Jamaica: '🇯🇲', 'Trinidad & Tobago': '🇹🇹', Barbados: '🇧🇧', Guyana: '🇬🇾',
  'United States': '🇺🇸', 'United Kingdom': '🇬🇧', Canada: '🇨🇦',
  Australia: '🇦🇺', Germany: '🇩🇪', France: '🇫🇷', Netherlands: '🇳🇱', Sweden: '🇸🇪',
}

export const getCountryFlag = (country: string) => FLAGS[country] ?? '🌍'

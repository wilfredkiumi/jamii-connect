import { earnedSettlementUk } from './blog/earned-settlement-uk';
import { citySplashGuide, nottingHillGuide, reggaeLandGuide, simmerDownGuide } from './blog/festival-guides';
import { globalTalentVisaUk } from './blog/global-talent-visa-uk';

export interface BlogPost {
  slug: string;
  title: string;
  author: string;
  date: string;
  image: string;
  category: string;
  /** Search result and share text, under 160 characters. */
  description?: string;
  content: string; // Markdown content
}

// Real people only, and only with their agreement: UK consumer law (DMCC Act 2024)
// bars presenting invented stories as real.
export const blogPosts: BlogPost[] = [
  {
    slug: 'earned-settlement-uk',
    title: 'Earned settlement UK: who waits 10 years and who gets 5',
    author: 'Join Jamii Team',
    date: '2026-12-27',
    image: '/globe.svg',
    category: 'Guide',
    description:
      'Most Skilled Workers will need 10 years to settle from 27 January 2027. See who still gets five, by job and salary, and what to do before the rules change.',
    content: earnedSettlementUk,
  },
  {
    slug: 'global-talent-visa-uk',
    title: 'Global Talent visa UK: a guide for African applicants',
    author: 'Join Jamii Team',
    date: '2026-12-26',
    image: '/globe.svg',
    category: 'Guide',
    description:
      'No job offer or sponsor needed. Which route fits you, what it costs for a family, the evidence you need, and how many Africans get the visa.',
    content: globalTalentVisaUk,
  },
  {
    slug: 'city-splash-2027-guide',
    title: 'City Splash 2027: a guide to the Brockwell Park festival',
    author: 'Join Jamii Team',
    date: '2026-12-27',
    image: '/globe.svg',
    category: 'Festival guide',
    description:
      'Monday 31 May 2027 in Brockwell Park, London. How to get there, whether children can go, the bag rules and what to bring.',
    content: citySplashGuide,
  },
  {
    slug: 'simmer-down-festival-2027-guide',
    title: 'Simmer Down Festival 2027: a guide to the day in Handsworth Park',
    author: 'Join Jamii Team',
    date: '2026-12-27',
    image: '/globe.svg',
    category: 'Festival guide',
    description:
      'Sunday 25 July 2027 in Handsworth Park, Birmingham. Tickets, children, parking, and whether it is still free.',
    content: simmerDownGuide,
  },
  {
    slug: 'reggae-land-2027-guide',
    title: 'Reggae Land 2027: a guide for your first time',
    author: 'Join Jamii Team',
    date: '2026-12-27',
    image: '/globe.svg',
    category: 'Festival guide',
    description:
      '31 July and 1 August 2027 at the National Bowl, Milton Keynes. Times, tickets, parking, bag sizes and taking under 18s.',
    content: reggaeLandGuide,
  },
  {
    slug: 'notting-hill-carnival-2027-guide',
    title: 'Notting Hill Carnival 2027: dates, times and what to expect',
    author: 'Join Jamii Team',
    date: '2026-12-27',
    image: '/globe.svg',
    category: 'Festival guide',
    description:
      'Sunday 29 and Monday 30 August 2027. What happens each day, which day suits children, and how to get there.',
    content: nottingHillGuide,
  },
];

/** The body without its leading "# Title" line, which the page already shows. */
export function blogBody(post: BlogPost): string {
  return post.content.trim().replace(/^#\s+[^\n]*\n+/, '');
}

/** A plain-text teaser: markdown symbols stripped, cut at a word boundary. */
export function blogExcerpt(post: BlogPost, max = 150): string {
  const text = blogBody(post)
    .replace(/!\[[^\]]*\]\([^)]*\)/g, '')
    .replace(/\[([^\]]*)\]\([^)]*\)/g, '$1')
    .replace(/^\s*#{1,6}\s+/gm, '')
    .replace(/^\s*[*-]\s+/gm, '')
    .replace(/[*_`>]/g, '')
    .replace(/\s+/g, ' ')
    .trim();
  if (text.length <= max) return text;
  const cut = text.slice(0, max);
  return `${cut.slice(0, cut.lastIndexOf(' '))}…`;
}

/** "20 June 2025" */
export function formatBlogDate(date: string): string {
  return new Date(`${date}T12:00:00Z`).toLocaleDateString('en-GB', {
    day: 'numeric',
    month: 'long',
    year: 'numeric',
  });
}

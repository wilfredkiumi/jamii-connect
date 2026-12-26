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
    slug: 'navigating-uk-immigration',
    title: 'Navigating UK Immigration as a Kenyan',
    author: 'Join Jamii Team',
    date: '2025-06-20',
    image: '/globe.svg',
    category: 'Article',
    content: `
# Navigating UK Immigration as a Kenyan

Welcome to the UK! Understanding the immigration process can be complex, but we're here to help.

## Visa Types

There are various visa routes available for Kenyans looking to live, work, or study in the UK. Common types include:

*   **Skilled Worker Visa**: For those with a job offer from a licensed sponsor.
*   **Student Visa**: For individuals coming to the UK for higher education.
*   **Family Visa**: For those joining family members already settled in the UK.

## Application Process

The application process typically involves:

1.  **Gathering Documents**: Passport, visa application form, financial proof, English proficiency, etc.
2.  **Online Application**: Completing the application form on the UK government's website.
3.  **Biometrics Appointment**: Attending an appointment at a visa application centre to provide fingerprints and a photograph.
4.  **Decision**: Awaiting a decision on your application.

## Key Considerations

*   **English Language Requirement**: Most visa routes require you to prove your English language proficiency.
*   **Financial Requirements**: You must demonstrate you have sufficient funds to support yourself without relying on public funds.
*   **Healthcare Surcharge**: You will likely need to pay an Immigration Health Surcharge as part of your application.

## Useful Resources

*   [GOV.UK Visas and Immigration](https://www.gov.uk/browse/visas-immigration)
*   [Immigration Advisers](https://www.gov.uk/find-an-immigration-adviser)

Remember, immigration rules can change, so always refer to the official UK government website for the most up-to-date information.
    `,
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

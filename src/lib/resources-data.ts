export interface Resource {
  id: string;
  title: string;
  description: string;
  category: string;
  link: string;
  type: 'document' | 'template' | 'link';
  adminOnly: boolean;
  region: ResourceRegion;
}

/** Shown in this order on the page. */
export const resourceRegions = ['United Kingdom', 'United States', 'Canada', 'Europe'] as const;
export type ResourceRegion = (typeof resourceRegions)[number];

/** Official guides for settling in. Every link goes to a government, NHS or EU site. */
export const resources: Resource[] = [
  {
    id: "uk-visas",
    title: "UK visas and immigration",
    description: "Official GOV.UK guidance on every UK visa route, from work and study to family and settlement.",
    category: "Immigration",
    link: "https://www.gov.uk/browse/visas-immigration",
    type: "link",
    adminOnly: false,
    region: "United Kingdom",
  },
  {
    id: "register-gp",
    title: "Register with a GP",
    description: "How to register with a GP surgery on the NHS. You don't need proof of address or immigration status.",
    category: "Healthcare",
    link: "https://www.nhs.uk/nhs-services/gps/how-to-register-with-a-gp-surgery/",
    type: "link",
    adminOnly: false,
    region: "United Kingdom",
  },
  {
    id: "national-insurance",
    title: "Get a National Insurance number",
    description: "Apply for the number you need to work and pay tax in the UK.",
    category: "Employment",
    link: "https://www.gov.uk/apply-national-insurance-number",
    type: "link",
    adminOnly: false,
    region: "United Kingdom",
  },
  {
    id: "right-to-work",
    title: "Prove your right to work",
    description: "Share your right to work with an employer using a share code.",
    category: "Employment",
    link: "https://www.gov.uk/prove-right-to-work",
    type: "link",
    adminOnly: false,
    region: "United Kingdom",
  },
  {
    id: "find-a-job",
    title: "Find a job",
    description: "Search jobs across the UK on the government's Find a job service.",
    category: "Employment",
    link: "https://www.gov.uk/find-a-job",
    type: "link",
    adminOnly: false,
    region: "United Kingdom",
  },
  {
    id: "set-up-business",
    title: "Set up a business",
    description: "Choose a structure, register your business and understand your tax responsibilities.",
    category: "Business",
    link: "https://www.gov.uk/set-up-business",
    type: "link",
    adminOnly: false,
    region: "United Kingdom",
  },
  {
    id: "us-new-immigrants",
    title: "Welcome to the United States",
    description: "The USCIS guide for new immigrants, covering your rights, your documents and settling in.",
    category: "Immigration",
    link: "https://www.uscis.gov/sites/default/files/document/guides/M-618.pdf",
    type: "link",
    adminOnly: false,
    region: "United States",
  },
  {
    id: "us-social-security",
    title: "Get a Social Security number",
    description: "How to ask for your first number, which you need to work and pay tax in the US.",
    category: "Employment",
    link: "https://www.ssa.gov/number-card/request-number-first-time",
    type: "link",
    adminOnly: false,
    region: "United States",
  },
  {
    id: "us-health-cover",
    title: "Health coverage for immigrants",
    description: "Who can get cover through HealthCare.gov, and which documents you need.",
    category: "Healthcare",
    link: "https://www.healthcare.gov/immigrants/coverage/",
    type: "link",
    adminOnly: false,
    region: "United States",
  },
  {
    id: "ca-settle",
    title: "Settling in Canada",
    description: "Newcomer services and what to do when you arrive, from the Government of Canada.",
    category: "Immigration",
    link: "https://www.canada.ca/en/immigration-refugees-citizenship/services/settle-canada.html",
    type: "link",
    adminOnly: false,
    region: "Canada",
  },
  {
    id: "ca-sin",
    title: "Get a Social Insurance Number",
    description: "Apply for the number you need to work in Canada.",
    category: "Employment",
    link: "https://www.canada.ca/en/employment-social-development/services/sin.html",
    type: "link",
    adminOnly: false,
    region: "Canada",
  },
  {
    id: "eu-immigration",
    title: "EU Immigration Portal",
    description: "The European Commission’s guide to moving to an EU country for work, study or family.",
    category: "Immigration",
    link: "https://home-affairs.ec.europa.eu/policies/migration-and-asylum/eu-immigration-portal_en",
    type: "link",
    adminOnly: false,
    region: "Europe",
  },
  {
    id: "eu-jobs",
    title: "Find a job in Europe",
    description: "EURES, the European job network, with advice for jobseekers.",
    category: "Employment",
    link: "https://eures.europa.eu/index_en",
    type: "link",
    adminOnly: false,
    region: "Europe",
  },
];

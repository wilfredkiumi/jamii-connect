export interface Resource {
  id: string;
  title: string;
  description: string;
  category: string;
  link: string;
  type: 'document' | 'template' | 'link';
  adminOnly: boolean;
}

/** Official guides for settling in the UK. Every link goes to GOV.UK or the NHS. */
export const resources: Resource[] = [
  {
    id: "uk-visas",
    title: "UK visas and immigration",
    description: "Official GOV.UK guidance on every UK visa route, from work and study to family and settlement.",
    category: "Immigration",
    link: "https://www.gov.uk/browse/visas-immigration",
    type: "link",
    adminOnly: false,
  },
  {
    id: "register-gp",
    title: "Register with a GP",
    description: "How to register with a GP surgery on the NHS. You don't need proof of address or immigration status.",
    category: "Healthcare",
    link: "https://www.nhs.uk/nhs-services/gps/how-to-register-with-a-gp-surgery/",
    type: "link",
    adminOnly: false,
  },
  {
    id: "national-insurance",
    title: "Get a National Insurance number",
    description: "Apply for the number you need to work and pay tax in the UK.",
    category: "Employment",
    link: "https://www.gov.uk/apply-national-insurance-number",
    type: "link",
    adminOnly: false,
  },
  {
    id: "right-to-work",
    title: "Prove your right to work",
    description: "Share your right to work with an employer using a share code.",
    category: "Employment",
    link: "https://www.gov.uk/prove-right-to-work",
    type: "link",
    adminOnly: false,
  },
  {
    id: "find-a-job",
    title: "Find a job",
    description: "Search jobs across the UK on the government's Find a job service.",
    category: "Employment",
    link: "https://www.gov.uk/find-a-job",
    type: "link",
    adminOnly: false,
  },
  {
    id: "set-up-business",
    title: "Set up a business",
    description: "Choose a structure, register your business and understand your tax responsibilities.",
    category: "Business",
    link: "https://www.gov.uk/set-up-business",
    type: "link",
    adminOnly: false,
  },
];

/** Choices offered by the listing forms. They match the website's forms. */

export const COUNTRIES = [
  'United Kingdom', 'United States', 'Canada', 'Australia', 'Ireland', 'Germany', 'France', 'Netherlands',
  'Nigeria', 'Kenya', 'Ghana', 'Uganda', 'Tanzania', 'Ethiopia', 'South Africa', 'Zimbabwe', 'Somalia',
  'Sierra Leone', 'Jamaica', 'Trinidad and Tobago', 'Barbados', 'Guyana',
] as const;

export const CURRENCIES = ['GBP', 'USD', 'EUR', 'CAD', 'AUD', 'NGN', 'GHS', 'KES', 'ZAR', 'JMD'] as const;

export const JOB_TYPES = [
  { value: 'full-time', label: 'Full-time' },
  { value: 'part-time', label: 'Part-time' },
  { value: 'contract', label: 'Contract' },
  { value: 'freelance', label: 'Freelance' },
  { value: 'internship', label: 'Internship' },
] as const;

export const WORK_TYPES = [
  { value: 'remote', label: 'Remote' },
  { value: 'hybrid', label: 'Hybrid' },
  { value: 'on-site', label: 'On-site' },
] as const;

export const EXPERIENCE_LEVELS = [
  { value: 'entry', label: 'Entry' },
  { value: 'mid', label: 'Mid' },
  { value: 'senior', label: 'Senior' },
  { value: 'executive', label: 'Executive' },
] as const;

export const EVENT_TYPES = [
  { value: 'networking', label: 'Networking' },
  { value: 'social', label: 'Social' },
  { value: 'cultural', label: 'Cultural' },
  { value: 'business', label: 'Business' },
  { value: 'workshop', label: 'Workshop' },
  { value: 'conference', label: 'Conference' },
] as const;

export const SERVICE_CATEGORIES = [
  'Legal', 'Financial Services', 'Technology', 'Creative Services', 'Food & Catering', 'Healthcare', 'Education',
  'Real Estate', 'Marketing', 'Consulting', 'Translation', 'Business Services', 'Other',
] as const;

export const PRICING_TYPES = [
  { value: 'custom', label: 'Ask for a quote' },
  { value: 'fixed', label: 'Fixed price' },
  { value: 'hourly', label: 'Per hour' },
  { value: 'project', label: 'Per project' },
  { value: 'consultation', label: 'Consultation' },
] as const;

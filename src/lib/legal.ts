/**
 * Legal identity shown in the Privacy Policy.
 *
 * Set these as environment variables in the deployment (e.g. Vercel project
 * settings). UK GDPR requires the privacy notice to name the data controller
 * and its contact details. A limited company must also show its registered
 * name, company number and registered office on its website (Companies Act
 * 2006 trading disclosure rules). Leave a value unset and its line is not shown.
 *
 * NEXT_PUBLIC_ variables are read at build time, so redeploy after changing them.
 */
export const LEGAL_ENTITY = {
  /** Registered name, e.g. "Jamii Connect Ltd". */
  name: process.env.NEXT_PUBLIC_LEGAL_NAME ?? '',
  /** Companies House number, if a company. */
  companyNumber: process.env.NEXT_PUBLIC_LEGAL_COMPANY_NUMBER ?? '',
  /** Registered office address. */
  address: process.env.NEXT_PUBLIC_LEGAL_ADDRESS ?? '',
  /** ICO registration number (ZA…). */
  icoNumber: process.env.NEXT_PUBLIC_LEGAL_ICO_NUMBER ?? '',
};

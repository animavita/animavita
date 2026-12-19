// The Terms of Use and the Privacy Policy are written per country (apps/mobile/public/<country>/).
// Bump a country's version when its texts change (use the date of the change), together with
// the "Versão de ..." date on that country's terms and privacy pages.
// Not shared with the app: the backend runs compiled JS and cannot import the
// TypeScript-only workspace packages at runtime.
export const TERMS_VERSIONS = {
  br: '2026-12-18',
} as const;

export type TermsCountry = keyof typeof TERMS_VERSIONS;

// Brazil is the only country for now. Sign-up will pick the country once there are more.
export const DEFAULT_COUNTRY: TermsCountry = 'br';

// Stored on the User as "<country>:<date>", so it says which country's texts were accepted.
export const termsVersionFor = (country: TermsCountry) =>
  `${country}:${TERMS_VERSIONS[country]}`;

export const TERMS_VERSION = termsVersionFor(DEFAULT_COUNTRY);

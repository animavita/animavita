import { Linking } from 'react-native';

// The legal pages are static pages deployed with the web build, one folder per country
// (apps/mobile/public/<country>/). The app always links to the public domain, whatever
// environment it was built for. See docs/legal-pages.md to add a country.
export type LegalCountry = 'br';
export type LegalDocument = 'terms' | 'privacy';

// Brazil is the only country Animavita operates in for now. When there are more, choose the
// country here (from the user's location or locale) instead of using a constant.
export const LEGAL_COUNTRY: LegalCountry = 'br';

export const legalUrl = (document: LegalDocument, country: LegalCountry = LEGAL_COUNTRY) =>
  `https://animavita.pet/${country}/${document}`;

export const LEGAL_URLS = {
  terms: legalUrl('terms'),
  privacy: legalUrl('privacy'),
} as const;

export const openTerms = () => Linking.openURL(LEGAL_URLS.terms);
export const openPrivacy = () => Linking.openURL(LEGAL_URLS.privacy);

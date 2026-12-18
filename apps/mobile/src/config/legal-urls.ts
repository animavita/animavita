import { Linking } from 'react-native';

// The legal pages are static pages deployed with the web build. The app always links to
// the public domain, whatever environment it was built for.
export const LEGAL_URLS = {
  terms: 'https://animavita.pet/terms',
  privacy: 'https://animavita.pet/privacy',
} as const;

export const openTerms = () => Linking.openURL(LEGAL_URLS.terms);
export const openPrivacy = () => Linking.openURL(LEGAL_URLS.privacy);

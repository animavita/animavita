import { Linking } from 'react-native';

import ProfileScreen from './profile.screen';

import { LEGAL_URLS } from '@/config/legal-urls';
import { fireEvent, renderWithProviders, screen } from '@/test/test-utils';

jest.mock('@/hooks/use-auth-provider', () => ({
  useAuth: jest.fn(() => ({ signOut: jest.fn() })),
}));

describe('Profile screen', () => {
  it('links to the Terms of Use and the Privacy Policy on animavita.pet', () => {
    const openURL = jest.spyOn(Linking, 'openURL').mockResolvedValue();
    renderWithProviders(<ProfileScreen />);

    fireEvent.press(screen.getByText('Termos de Uso'));
    fireEvent.press(screen.getByText('Política de Privacidade'));

    expect(openURL).toHaveBeenNthCalledWith(1, LEGAL_URLS.terms);
    expect(openURL).toHaveBeenNthCalledWith(2, LEGAL_URLS.privacy);
  });
});

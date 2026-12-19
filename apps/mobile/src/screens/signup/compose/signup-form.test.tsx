import { http, HttpResponse } from 'msw';
import { Linking } from 'react-native';

import { SignUpForm } from './signup-form';

import { LEGAL_URLS } from '@/config/legal-urls';
import { server } from '@/test/msw/server';
import { act, fireEvent, renderWithProviders, screen, waitFor } from '@/test/test-utils';

const mockSignIn = jest.fn();
jest.mock('@/hooks/use-auth-provider', () => ({
  useAuth: jest.fn(() => ({
    signIn: mockSignIn,
  })),
}));

const fillCredentials = () => {
  fireEvent.changeText(screen.getByPlaceholderText(/nome completo/i), 'John Due');
  fireEvent.changeText(screen.getByPlaceholderText(/email/i), 'john@email.com');
  fireEvent.changeText(screen.getByPlaceholderText(/senha/i), '12345678');
};

const submit = async () => {
  await act(async () => {
    fireEvent.press(screen.getByRole('button', { name: /^registre-se$/i }));
  });
};

describe('SignUp Form', () => {
  let signUpBodies: unknown[];

  beforeEach(() => {
    signUpBodies = [];
    mockSignIn.mockClear();
    server.use(
      http.post('*/api/v1/auth/signUp', async ({ request }) => {
        signUpBodies.push(await request.json());
        return HttpResponse.json({ accessToken: '123', refreshToken: 'abc', name: 'John' });
      })
    );
  });

  describe('when the terms are not accepted', () => {
    it('does not submit the sign up', async () => {
      renderWithProviders(<SignUpForm />);

      fillCredentials();
      await submit();

      expect(signUpBodies).toHaveLength(0);
      expect(mockSignIn).not.toHaveBeenCalled();
    });
  });

  describe('when the terms are accepted', () => {
    it('submits the sign up with the acceptance', async () => {
      renderWithProviders(<SignUpForm />);

      fillCredentials();
      fireEvent.press(screen.getByRole('checkbox', { name: /aceito os termos de uso/i }));
      await submit();

      await waitFor(() => expect(mockSignIn).toHaveBeenCalledTimes(1));
      expect(signUpBodies).toEqual([
        { name: 'John Due', email: 'john@email.com', password: '12345678', acceptedTerms: true },
      ]);
    });
  });

  describe('links to the legal documents', () => {
    it('opens the Terms of Use and the Privacy Policy on animavita.pet', () => {
      const openURL = jest.spyOn(Linking, 'openURL').mockResolvedValue();
      renderWithProviders(<SignUpForm />);

      fireEvent.press(screen.getByText('Termos de Uso'));
      fireEvent.press(screen.getByText('Política de Privacidade'));

      expect(openURL).toHaveBeenNthCalledWith(1, LEGAL_URLS.terms);
      expect(openURL).toHaveBeenNthCalledWith(2, LEGAL_URLS.privacy);
    });
  });
});

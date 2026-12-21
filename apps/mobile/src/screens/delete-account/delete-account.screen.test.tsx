import { http, HttpResponse } from 'msw';

import DeleteAccountScreen from './delete-account.screen';

import { server } from '@/test/msw/server';
import { act, fireEvent, renderWithProviders, screen, waitFor } from '@/test/test-utils';

const mockSignOut = jest.fn();
let mockRole: 'owner' | 'adopter' = 'owner';
jest.mock('@/hooks/use-auth-provider', () => ({
  useAuth: () => ({ signOut: mockSignOut, user: { name: 'John Doe', role: mockRole } }),
}));

const mockGoBack = jest.fn();
jest.mock('@/navigation/use-navigation', () => ({
  useNavigation: () => ({ goBack: mockGoBack, navigate: jest.fn() }),
}));

const submit = async (password: string) => {
  await act(async () => {
    fireEvent.changeText(screen.getByPlaceholderText('Senha'), password);
  });

  await act(async () => {
    fireEvent.press(screen.getByRole('button', { name: /excluir minha conta/i }));
  });
};

describe('Delete account screen', () => {
  beforeEach(() => {
    jest.clearAllMocks();
    mockRole = 'owner';
  });

  it('lists what will happen to everyone', () => {
    renderWithProviders(<DeleteAccountScreen />);

    expect(screen.getByText(/seus dados pessoais serão apagados/i)).toBeTruthy();
    expect(screen.getByText(/você será desconectado/i)).toBeTruthy();
  });

  it('lists what will happen to an owner, and not to an adopter', () => {
    renderWithProviders(<DeleteAccountScreen />);

    expect(screen.getByText(/anúncios disponíveis serão removidos/i)).toBeTruthy();
    expect(screen.queryByText(/pedidos pendentes serão cancelados/i)).toBeNull();
  });

  it('lists what will happen to an adopter, and not to an owner', () => {
    mockRole = 'adopter';
    renderWithProviders(<DeleteAccountScreen />);

    expect(screen.getByText(/pedidos pendentes serão cancelados/i)).toBeTruthy();
    expect(screen.queryByText(/anúncios disponíveis serão removidos/i)).toBeNull();
  });

  it('does not call the API without a password', async () => {
    const deleted = jest.fn();
    server.use(
      http.post('*/api/v1/auth/deleteAccount', () => {
        deleted();
        return HttpResponse.json({});
      })
    );
    renderWithProviders(<DeleteAccountScreen />);

    await submit('');

    expect(deleted).not.toHaveBeenCalled();
    expect(mockSignOut).not.toHaveBeenCalled();
  });

  it('shows an error and keeps the user signed in when the password is wrong', async () => {
    server.use(
      http.post('*/api/v1/auth/deleteAccount', () =>
        HttpResponse.json({ message: 'Wrong password' }, { status: 401 })
      )
    );
    renderWithProviders(<DeleteAccountScreen />);

    await submit('wrong');

    await waitFor(() => expect(screen.getByText('Senha incorreta.')).toBeTruthy());
    expect(mockSignOut).not.toHaveBeenCalled();
  });

  it('shows a generic error when the request fails for another reason', async () => {
    server.use(
      http.post('*/api/v1/auth/deleteAccount', () => new HttpResponse(null, { status: 500 }))
    );
    renderWithProviders(<DeleteAccountScreen />);

    await submit('Password123');

    await waitFor(() =>
      expect(screen.getByText(/não foi possível excluir sua conta/i)).toBeTruthy()
    );
    expect(mockSignOut).not.toHaveBeenCalled();
  });

  it('sends the password and signs the user out on success', async () => {
    let body: unknown;
    server.use(
      http.post('*/api/v1/auth/deleteAccount', async ({ request }) => {
        body = await request.json();
        return new HttpResponse(null, { status: 201 });
      })
    );
    renderWithProviders(<DeleteAccountScreen />);

    await submit('Password123');

    await waitFor(() => expect(mockSignOut).toHaveBeenCalledTimes(1));
    expect(body).toEqual({ password: 'Password123' });
  });

  it('shows and hides the password', () => {
    renderWithProviders(<DeleteAccountScreen />);

    expect(screen.getByPlaceholderText('Senha')).toHaveProp('secureTextEntry', true);

    fireEvent.press(screen.getByLabelText('Mostrar senha'));
    expect(screen.getByPlaceholderText('Senha')).toHaveProp('secureTextEntry', false);

    fireEvent.press(screen.getByLabelText('Ocultar senha'));
    expect(screen.getByPlaceholderText('Senha')).toHaveProp('secureTextEntry', true);
  });

  it('goes back without deleting when the user cancels', () => {
    renderWithProviders(<DeleteAccountScreen />);

    fireEvent.press(screen.getByText('Cancelar'));

    expect(mockGoBack).toHaveBeenCalled();
    expect(mockSignOut).not.toHaveBeenCalled();
  });
});

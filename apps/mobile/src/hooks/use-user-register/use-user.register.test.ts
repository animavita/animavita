import { act, renderHook } from '@testing-library/react-native';
import { http, HttpResponse } from 'msw';

import useUserRegister from './use-user.register';
import { useAuth } from '../use-auth-provider';

import { server } from '@/test/msw/server';
import { QueryClientWrapper } from '@/test/test-utils';

const credentials = { accessToken: '123', refreshToken: 'abc', name: 'John' };

const user = {
  name: 'John',
  email: 'john@email.com',
  password: '123',
  acceptedTerms: true,
};

jest.mock('../use-auth-provider', () => ({
  useAuth: jest.fn(() => ({
    signIn: jest.fn(),
  })),
}));

jest.mock('@/navigation/use-navigation', () => ({
  useNavigation: jest.fn(() => ({
    navigate: jest.fn(),
  })),
}));

describe('useUserRegister', () => {
  it('calls signIn when registration succeeds', async () => {
    const mockedSignIn = jest.fn();
    // @ts-ignore
    jest.mocked(useAuth).mockReturnValueOnce({ signIn: mockedSignIn });

    const { result } = renderHook(useUserRegister, { wrapper: QueryClientWrapper });

    await act(async () => {
      await result.current.registerUser(user);
    });

    expect(mockedSignIn).toHaveBeenCalledTimes(1);
    expect(mockedSignIn).toHaveBeenCalledWith(credentials);
  });

  it.each([
    [409, 'EMAIL_TAKEN'],
    [500, 'GENERIC'],
  ])('returns %s as %s when registration fails', async (status, expected) => {
    server.use(http.post('*/api/v1/auth/signUp', () => HttpResponse.json({}, { status })));

    const { result } = renderHook(useUserRegister, { wrapper: QueryClientWrapper });

    let error;
    await act(async () => {
      error = await result.current.registerUser(user);
    });

    expect(error).toBe(expected);
  });
});

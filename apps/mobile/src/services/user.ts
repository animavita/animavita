import { DeleteAccountRequest, UserType } from '@animavita/types';

import client from './http-client';

export const getCurrentUserInfo = () => {
  return client.get<Pick<UserType, 'name' | 'location' | 'phoneNumber' | 'role'>>('/auth/me');
};

export const deleteAccount = (password: string) => {
  const body: DeleteAccountRequest = { password };

  return client.post<void>('/auth/deleteAccount', body);
};

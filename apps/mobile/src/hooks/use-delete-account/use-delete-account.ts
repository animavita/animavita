import { useMutation } from '@tanstack/react-query';
import { isAxiosError } from 'axios';

import { useAuth } from '../use-auth-provider';

import { deleteAccount } from '@/services/user';

export type DeleteAccountError = 'WRONG_PASSWORD' | 'GENERIC';

const useDeleteAccount = () => {
  const { signOut } = useAuth();

  const mutation = useMutation({
    mutationFn: deleteAccount,
    // The server already ended every session. Signing out clears what is stored
    // on this device and returns to the login screen.
    onSuccess: () => signOut(),
    retry: false,
  });

  const error: DeleteAccountError | null = mutation.isError
    ? isAxiosError(mutation.error) && mutation.error.response?.status === 401
      ? 'WRONG_PASSWORD'
      : 'GENERIC'
    : null;

  return {
    deleteAccount: (password: string) => mutation.mutate(password),
    isDeleting: mutation.isPending,
    error,
  };
};

export default useDeleteAccount;

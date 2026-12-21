import { useMutation } from '@tanstack/react-query';
import { isAxiosError } from 'axios';

import { useAuth } from '../use-auth-provider';

import { deleteAccount } from '@/services/user';

export type DeleteAccountError = 'WRONG_PASSWORD' | 'GENERIC';

const toError = (error: unknown): DeleteAccountError =>
  isAxiosError(error) && error.response?.status === 403 ? 'WRONG_PASSWORD' : 'GENERIC';

const useDeleteAccount = () => {
  const { signOut } = useAuth();

  const mutation = useMutation({
    mutationFn: deleteAccount,
    onSuccess: () => signOut(),
    retry: false,
  });

  const error = mutation.isError ? toError(mutation.error) : null;

  return {
    deleteAccount: (password: string) => mutation.mutate(password),
    isDeleting: mutation.isPending,
    error,
  };
};

export default useDeleteAccount;

import { Coordinates, SignUpRequest, UserType } from '@animavita/types';
import { useMutation } from '@tanstack/react-query';
import { AxiosError, isAxiosError } from 'axios';

import { useAuth } from '../use-auth-provider';

import { useNavigation } from '@/navigation/use-navigation';
import { completeSignUp, signUp } from '@/services/sign-up';

export type SignUpError = 'EMAIL_TAKEN' | 'GENERIC';

const toSignUpError = (error: unknown): SignUpError =>
  isAxiosError(error) && error.response?.status === 409 ? 'EMAIL_TAKEN' : 'GENERIC';

const useUserRegister = () => {
  const auth = useAuth();
  const { navigate } = useNavigation();

  const mutation = useMutation({
    mutationFn: signUp,
  });

  const completeSignUpMutation = useMutation({
    mutationFn: completeSignUp,
  });

  const registerUser = async (
    user: Pick<SignUpRequest, 'name' | 'email' | 'password' | 'acceptedTerms'>
  ): Promise<SignUpError | undefined> => {
    try {
      const response = await mutation.mutateAsync(user);
      auth.signIn(response.data);
    } catch (error) {
      return toSignUpError(error);
    }
  };

  const complete = async (coordinates: Coordinates) => {
    try {
      const response = await completeSignUpMutation.mutateAsync({ location: coordinates });
      auth.completeSignUp(response.data.location);
      navigate('Home');
    } catch {}
  };

  const saveRole = async (role: UserType['role']) => {
    const response = await completeSignUpMutation.mutateAsync({ role });
    auth.choseRole(response.data.role);
  };

  const networkErrorMessage = (mutation.error as AxiosError<{ message: string }>)?.response?.data
    .message;

  const error = mutation.isError ? networkErrorMessage || 'Something went wrong, try again!' : null;

  return {
    registerUser,
    isRegistering: mutation.isPending,
    isSavingRole: completeSignUpMutation.isPending,
    saveRole,
    complete,
    error,
    user: auth.user,
  };
};

export default useUserRegister;

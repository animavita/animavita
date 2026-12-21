import { SignUpRequest, UserType } from '@animavita/types';
import { signUpValidationSchema } from '@animavita/validation-schemas';
import { joiResolver } from '@hookform/resolvers/joi';
import { isAxiosError } from 'axios';
import { Button, Checkbox, FormControl, Stack, Text, useToast } from 'native-base';
import { FormProvider, useController, useForm, useFormContext } from 'react-hook-form';
import { KeyboardAvoidingView } from 'react-native';

import AuthHeader from '@/components/auth-header';
import { RHFInput } from '@/components/react-hook-form/native-base';
import { openPrivacy, openTerms } from '@/config/legal-urls';
import useLocale from '@/hooks/use-locale';
import useUserRegister from '@/hooks/use-user-register';
import { useNavigation } from '@/navigation/use-navigation';

// making location optional since it's gonna be provided in another screen
const signupSchema = signUpValidationSchema.fork(['location'], (schema) => schema.optional());

type SignUpFormValues = Partial<UserType> & { acceptedTerms?: boolean };

type RegisterUserFormProps = {
  defaultValues?: SignUpFormValues;
};

const AcceptTermsCheckbox = () => {
  const { t } = useLocale();
  const { control } = useFormContext();
  const { field, fieldState } = useController({ control, name: 'acceptedTerms' });

  return (
    <FormControl isInvalid={fieldState.invalid}>
      <Checkbox
        value="acceptedTerms"
        isChecked={!!field.value}
        onChange={(isSelected) => field.onChange(isSelected || undefined)}
        accessibilityLabel={t('SIGN_UP.FORM.ACCEPT_TERMS_LABEL')}
        testID="signup-form-terms-checkbox"
        alignItems="flex-start"
      >
        <Text fontSize="sm">
          {t('SIGN_UP.FORM.ACCEPT_TERMS_PREFIX')}{' '}
          <Text underline onPress={openTerms}>
            {t('SIGN_UP.FORM.TERMS_LINK')}
          </Text>{' '}
          {t('SIGN_UP.FORM.ACCEPT_TERMS_AND')}{' '}
          <Text underline onPress={openPrivacy}>
            {t('SIGN_UP.FORM.PRIVACY_LINK')}
          </Text>
        </Text>
      </Checkbox>
      <FormControl.ErrorMessage>
        {t('SIGN_UP.FORM_ERROR_MESSAGES.TERMS_REQUIRED')}
      </FormControl.ErrorMessage>
    </FormControl>
  );
};

const Form = () => {
  const { t } = useLocale();
  const { registerUser, isRegistering } = useUserRegister();

  const signupForm = useFormContext();
  const toast = useToast();

  const onConfirm = async (user: SignUpRequest) => {
    const isValid = await signupForm.trigger();

    if (!isValid) {
      toast.show({
        description: 'Invalid data!',
      });

      return;
    }

    try {
      await registerUser(user);
    } catch (error) {
      const emailTaken = isAxiosError(error) && error.response?.status === 409;

      if (emailTaken) signupForm.setError('email', { type: 'taken' });

      toast.show({
        description: t(
          emailTaken
            ? 'SIGN_UP.FORM_ERROR_MESSAGES.EMAIL_TAKEN'
            : 'SIGN_UP.FORM_ERROR_MESSAGES.GENERIC'
        ),
      });
    }
  };

  return (
    <Stack space={2.5}>
      <RHFInput
        input={{
          placeholder: t('SIGN_UP.FORM.NAME_INPUT'),
          testID: 'signup-form-name-input',
          returnKeyType: 'next',
          isRequired: true,
          autoFocus: true,
        }}
        control={signupForm.control}
        name="name"
        label={t('SIGN_UP.FORM.NAME_INPUT')}
      />

      <RHFInput
        input={{
          placeholder: t('SIGN_UP.FORM.EMAIL_INPUT'),
          testID: 'signup-form-email-input',
          returnKeyType: 'next',
          isRequired: true,
          keyboardType: 'email-address',
          inputMode: 'email',
          autoCapitalize: 'none',
        }}
        control={signupForm.control}
        name="email"
        label={t('SIGN_UP.FORM.EMAIL_INPUT')}
      />

      <RHFInput
        input={{
          placeholder: t('SIGN_UP.FORM.PASSWORD_INPUT'),
          testID: 'signup-form-password-input',
          returnKeyType: 'go',
          isRequired: true,
          type: 'password',
        }}
        control={signupForm.control}
        name="password"
        label={t('SIGN_UP.FORM.PASSWORD_INPUT')}
      />

      <AcceptTermsCheckbox />

      <FormControl>
        <Button
          marginTop={6}
          width="full"
          onPress={() => {
            onConfirm(signupForm.getValues() as SignUpRequest);
          }}
          isLoading={isRegistering}
        >
          {t('SIGN_UP.FORM.SIGN_UP_BUTTON')}
        </Button>
      </FormControl>
    </Stack>
  );
};

export const SignUpForm = ({ defaultValues }: RegisterUserFormProps) => {
  const { t } = useLocale();

  const signupForm = useForm<SignUpFormValues>({
    resolver: joiResolver(signupSchema),
    mode: 'onChange',
    defaultValues,
  });

  const { navigate } = useNavigation();

  return (
    <KeyboardAvoidingView behavior="position">
      <FormProvider {...signupForm}>
        <AuthHeader action={t('SIGN_UP.FORM.SIGN_UP_BUTTON')} _android={{ marginY: 10 }} />

        <Form />
      </FormProvider>
      <Button variant="link" onPress={() => navigate('SignIn')} alignSelf="center">
        {t('SIGN_UP.FORM.SIGN_IN_LINK_BUTTON')}
      </Button>
    </KeyboardAvoidingView>
  );
};

import { DeleteAccountRequest } from '@animavita/types';
import { deleteAccountValidationSchema } from '@animavita/validation-schemas';
import { joiResolver } from '@hookform/resolvers/joi';
import { Button, FormControl, ScrollView, Stack, Text, VStack } from 'native-base';
import { useForm } from 'react-hook-form';

import PageDelimiter from '@/components/delimiter/delimiter';
import { RHFInput } from '@/components/react-hook-form/native-base';
import SafeArea from '@/components/safe-area/safe-area';
import Topbar from '@/components/topbar/topbar';
import useDeleteAccount from '@/hooks/use-delete-account';
import useLocale from '@/hooks/use-locale';
import useProfile from '@/hooks/use-profile';
import { useNavigation } from '@/navigation/use-navigation';

const ERROR_KEYS = {
  WRONG_PASSWORD: 'DELETE_ACCOUNT.WRONG_PASSWORD',
  GENERIC: 'DELETE_ACCOUNT.ERROR',
} as const;

const DeleteAccountScreen = () => {
  const { t } = useLocale();
  const { goBack } = useNavigation();
  const { isOwner, isAdopter } = useProfile();
  const { deleteAccount, isDeleting, error } = useDeleteAccount();
  const form = useForm<DeleteAccountRequest>({
    resolver: joiResolver(deleteAccountValidationSchema),
    mode: 'onChange',
    defaultValues: { password: '' },
  });

  const consequences = [
    'EVERYONE_PERSONAL_DATA',
    'EVERYONE_DELETED_USER',
    'EVERYONE_SIGNED_OUT',
    'EVERYONE_EMAIL',
    ...(isOwner ? ['OWNER_PETS', 'OWNER_REQUESTS'] : []),
    ...(isAdopter ? ['ADOPTER_REQUESTS'] : []),
  ];

  const errorMessage = error && t(ERROR_KEYS[error]);

  return (
    <SafeArea>
      <PageDelimiter flex="1">
        <Topbar />
        <ScrollView>
          <VStack space={4} marginTop={4}>
            <Text fontSize="2xl" fontWeight="bold">
              {t('DELETE_ACCOUNT.TITLE')}
            </Text>
            <Text>{t('DELETE_ACCOUNT.INTRO')}</Text>
            <VStack space={2}>
              {consequences.map((key) => (
                <Text key={key}>• {t(`DELETE_ACCOUNT.CONSEQUENCES.${key}`)}</Text>
              ))}
            </VStack>
            <RHFInput
              control={form.control}
              name="password"
              label={t('DELETE_ACCOUNT.PASSWORD_LABEL')}
              input={{
                type: 'password',
                placeholder: t('DELETE_ACCOUNT.PASSWORD_PLACEHOLDER'),
                autoCapitalize: 'none',
              }}
            />
            <FormControl isInvalid={!!error}>
              <FormControl.ErrorMessage>{errorMessage}</FormControl.ErrorMessage>
            </FormControl>
          </VStack>
        </ScrollView>
        <Stack space={2} marginTop={4}>
          <Button
            colorScheme="danger"
            onPress={() => form.handleSubmit(({ password }) => deleteAccount(password))()}
            isLoading={isDeleting}
            isDisabled={!form.formState.isValid}
          >
            {t('DELETE_ACCOUNT.CONFIRM')}
          </Button>
          <Button variant="link" onPress={() => goBack()} isDisabled={isDeleting}>
            {t('DELETE_ACCOUNT.CANCEL')}
          </Button>
        </Stack>
      </PageDelimiter>
    </SafeArea>
  );
};

export default DeleteAccountScreen;

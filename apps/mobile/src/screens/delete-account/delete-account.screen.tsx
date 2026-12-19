import { Button, FormControl, Input, ScrollView, Stack, Text, VStack } from 'native-base';
import { useState } from 'react';

import PageDelimiter from '@/components/delimiter/delimiter';
import SafeArea from '@/components/safe-area/safe-area';
import Topbar from '@/components/topbar/topbar';
import useDeleteAccount from '@/hooks/use-delete-account';
import useLocale from '@/hooks/use-locale';
import useProfile from '@/hooks/use-profile';
import { useNavigation } from '@/navigation/use-navigation';

const DeleteAccountScreen = () => {
  const { t } = useLocale();
  const { goBack } = useNavigation();
  const { isOwner, isAdopter } = useProfile();
  const { deleteAccount, isDeleting, error } = useDeleteAccount();
  const [password, setPassword] = useState('');
  const [missingPassword, setMissingPassword] = useState(false);

  const consequences = [
    'EVERYONE_PERSONAL_DATA',
    'EVERYONE_DELETED_USER',
    'EVERYONE_SIGNED_OUT',
    'EVERYONE_EMAIL',
    ...(isOwner ? ['OWNER_PETS', 'OWNER_REQUESTS'] : []),
    ...(isAdopter ? ['ADOPTER_REQUESTS'] : []),
  ];

  const submit = () => {
    if (!password) {
      setMissingPassword(true);
      return;
    }

    setMissingPassword(false);
    deleteAccount(password);
  };

  const errorMessage = missingPassword
    ? t('DELETE_ACCOUNT.PASSWORD_REQUIRED')
    : error === 'WRONG_PASSWORD'
    ? t('DELETE_ACCOUNT.WRONG_PASSWORD')
    : error === 'GENERIC'
    ? t('DELETE_ACCOUNT.ERROR')
    : null;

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
            <FormControl isInvalid={errorMessage !== null}>
              <FormControl.Label>{t('DELETE_ACCOUNT.PASSWORD_LABEL')}</FormControl.Label>
              <Input
                type="password"
                placeholder={t('DELETE_ACCOUNT.PASSWORD_PLACEHOLDER')}
                value={password}
                onChangeText={setPassword}
                autoCapitalize="none"
              />
              <FormControl.ErrorMessage>{errorMessage}</FormControl.ErrorMessage>
            </FormControl>
          </VStack>
        </ScrollView>
        <Stack space={2} marginTop={4}>
          <Button colorScheme="danger" onPress={submit} isLoading={isDeleting}>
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

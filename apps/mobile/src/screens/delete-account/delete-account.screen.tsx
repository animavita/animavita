import { DeleteAccountRequest } from '@animavita/types';
import { deleteAccountValidationSchema } from '@animavita/validation-schemas';
import { Ionicons } from '@expo/vector-icons';
import { joiResolver } from '@hookform/resolvers/joi';
import {
  Box,
  Button,
  Center,
  FormControl,
  HStack,
  Icon,
  KeyboardAvoidingView,
  Pressable,
  ScrollView,
  Text,
  VStack,
  WarningOutlineIcon,
} from 'native-base';
import { useState } from 'react';
import { useForm } from 'react-hook-form';
import { Platform } from 'react-native';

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

type Consequence = { key: string; icon: keyof typeof Ionicons.glyphMap };

const EVERYONE: Consequence[] = [
  { key: 'EVERYONE_PERSONAL_DATA', icon: 'person-remove-outline' },
  { key: 'EVERYONE_DELETED_USER', icon: 'eye-off-outline' },
  { key: 'EVERYONE_SIGNED_OUT', icon: 'log-out-outline' },
  { key: 'EVERYONE_EMAIL', icon: 'mail-outline' },
];

const OWNER: Consequence[] = [
  { key: 'OWNER_PETS', icon: 'paw-outline' },
  { key: 'OWNER_REQUESTS', icon: 'close-circle-outline' },
];

const ADOPTER: Consequence[] = [{ key: 'ADOPTER_REQUESTS', icon: 'close-circle-outline' }];

const DeleteAccountScreen = () => {
  const { t } = useLocale();
  const { goBack } = useNavigation();
  const { isOwner, isAdopter } = useProfile();
  const { deleteAccount, isDeleting, error } = useDeleteAccount();
  const [showPassword, setShowPassword] = useState(false);
  const form = useForm<DeleteAccountRequest>({
    resolver: joiResolver(deleteAccountValidationSchema),
    mode: 'onChange',
    defaultValues: { password: '' },
  });

  const consequences = [...EVERYONE, ...(isOwner ? OWNER : []), ...(isAdopter ? ADOPTER : [])];

  return (
    <SafeArea>
      <PageDelimiter flex="1">
        <Topbar />
        <KeyboardAvoidingView flex={1} behavior={Platform.OS === 'ios' ? 'padding' : undefined}>
          <ScrollView showsVerticalScrollIndicator={false} keyboardShouldPersistTaps="handled">
            <VStack space={4} marginTop={2} paddingBottom={4}>
              <HStack space={3} alignItems="center">
                <Center bg="red.100" size={10} rounded="full">
                  <Icon as={Ionicons} name="warning-outline" size="md" color="red.600" />
                </Center>
                <Text fontSize="2xl" fontWeight="bold" color="coolGray.800">
                  {t('DELETE_ACCOUNT.TITLE')}
                </Text>
              </HStack>
              <Text color="coolGray.600">{t('DELETE_ACCOUNT.INTRO')}</Text>

              <Box bg="white" borderRadius="xl" shadow={2} padding={4}>
                <Text fontWeight="bold" color="coolGray.800" marginBottom={3}>
                  {t('DELETE_ACCOUNT.CONSEQUENCES_TITLE')}
                </Text>
                <VStack space={3}>
                  {consequences.map(({ key, icon }) => (
                    <HStack key={key} space={3} alignItems="flex-start">
                      <Icon as={Ionicons} name={icon} size="sm" color="red.500" marginTop={0.5} />
                      <Text flex={1} fontSize="sm" color="coolGray.700">
                        {t(`DELETE_ACCOUNT.CONSEQUENCES.${key}`)}
                      </Text>
                    </HStack>
                  ))}
                </VStack>
              </Box>
            </VStack>
          </ScrollView>

          <VStack space={3} paddingTop={4}>
            <VStack>
              <RHFInput
                control={form.control}
                name="password"
                label={t('DELETE_ACCOUNT.PASSWORD_LABEL')}
                input={{
                  type: showPassword ? 'text' : 'password',
                  placeholder: t('DELETE_ACCOUNT.PASSWORD_PLACEHOLDER'),
                  autoCapitalize: 'none',
                  size: 'lg',
                  bg: 'white',
                  InputLeftElement: (
                    <Icon
                      as={Ionicons}
                      name="lock-closed-outline"
                      size="sm"
                      marginLeft={3}
                      color="coolGray.400"
                    />
                  ),
                  InputRightElement: (
                    <Pressable
                      onPress={() => setShowPassword((shown) => !shown)}
                      accessibilityRole="button"
                      accessibilityLabel={t(
                        showPassword
                          ? 'DELETE_ACCOUNT.HIDE_PASSWORD'
                          : 'DELETE_ACCOUNT.SHOW_PASSWORD'
                      )}
                      paddingX={3}
                    >
                      <Icon
                        as={Ionicons}
                        name={showPassword ? 'eye-off-outline' : 'eye-outline'}
                        size="sm"
                        color="coolGray.400"
                      />
                    </Pressable>
                  ),
                }}
              />
              <FormControl isInvalid={!!error}>
                <FormControl.ErrorMessage leftIcon={<WarningOutlineIcon size="xs" />}>
                  {error && t(ERROR_KEYS[error])}
                </FormControl.ErrorMessage>
              </FormControl>
            </VStack>

            <VStack space={1}>
              <Button
                colorScheme="danger"
                size="lg"
                leftIcon={<Icon as={Ionicons} name="trash-outline" size="sm" />}
                onPress={() => form.handleSubmit(({ password }) => deleteAccount(password))()}
                isLoading={isDeleting}
                isDisabled={!form.formState.isValid}
              >
                {t('DELETE_ACCOUNT.CONFIRM')}
              </Button>
              <Button
                variant="ghost"
                colorScheme="coolGray"
                size="lg"
                onPress={() => goBack()}
                isDisabled={isDeleting}
              >
                {t('DELETE_ACCOUNT.CANCEL')}
              </Button>
            </VStack>
          </VStack>
        </KeyboardAvoidingView>
      </PageDelimiter>
    </SafeArea>
  );
};

export default DeleteAccountScreen;

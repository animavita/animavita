import { Button, Stack } from 'native-base';

import PageDelimiter from '@/components/delimiter/delimiter';
import SafeArea from '@/components/safe-area/safe-area';
import Topbar from '@/components/topbar/topbar';
import { openPrivacy, openTerms } from '@/config/legal-urls';
import { useAuth } from '@/hooks/use-auth-provider';
import useLocale from '@/hooks/use-locale';
import { useNavigation } from '@/navigation/use-navigation';

const ProfileScreen = () => {
  const { signOut } = useAuth();
  const { t } = useLocale();
  const { navigate } = useNavigation();

  return (
    <SafeArea>
      <PageDelimiter flex="1">
        <Topbar />
        <Stack marginTop="auto" space={1}>
          <Button variant="link" onPress={openTerms}>
            {t('PROFILE.TERMS_OF_USE')}
          </Button>
          <Button variant="link" onPress={openPrivacy}>
            {t('PROFILE.PRIVACY_POLICY')}
          </Button>
        </Stack>
        <Button
          variant="link"
          colorScheme="danger"
          onPress={() => navigate('DeleteAccount')}
          marginTop={4}
        >
          {t('PROFILE.DELETE_ACCOUNT')}
        </Button>
        <Button
          variant="solid"
          onPress={() => {
            signOut();
          }}
          marginTop={2}
        >
          {t('PROFILE.LOGOUT')}
        </Button>
      </PageDelimiter>
    </SafeArea>
  );
};

export default ProfileScreen;

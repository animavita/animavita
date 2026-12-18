import { Button, Stack } from 'native-base';
import { Linking } from 'react-native';

import PageDelimiter from '@/components/delimiter/delimiter';
import SafeArea from '@/components/safe-area/safe-area';
import Topbar from '@/components/topbar/topbar';
import { LEGAL_URLS } from '@/config/legal-urls';
import { useAuth } from '@/hooks/use-auth-provider';
import useLocale from '@/hooks/use-locale';

const ProfileScreen = () => {
  const { signOut } = useAuth();
  const { t } = useLocale();

  return (
    <SafeArea>
      <PageDelimiter flex="1">
        <Topbar />
        <Stack marginTop="auto" space={1}>
          <Button variant="link" onPress={() => Linking.openURL(LEGAL_URLS.terms)}>
            {t('PROFILE.TERMS_OF_USE')}
          </Button>
          <Button variant="link" onPress={() => Linking.openURL(LEGAL_URLS.privacy)}>
            {t('PROFILE.PRIVACY_POLICY')}
          </Button>
        </Stack>
        <Button
          variant="solid"
          onPress={() => {
            signOut();
          }}
          marginTop={4}
        >
          {t('PROFILE.LOGOUT')}
        </Button>
      </PageDelimiter>
    </SafeArea>
  );
};

export default ProfileScreen;

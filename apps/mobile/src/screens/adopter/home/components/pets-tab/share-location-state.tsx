import { Ionicons } from '@expo/vector-icons';
import { Button, Center, Icon, Text } from 'native-base';
import React from 'react';

import useLocale from '@/hooks/use-locale';

export const ShareLocationState = ({ onShare }: { onShare: () => void }) => {
  const { t } = useLocale();

  return (
    <Center flex="1" paddingX="6">
      <Icon as={Ionicons} name="location-outline" size="64px" color="primary.400" mb="4" />
      <Text fontSize="xl" fontWeight="bold" color="gray.600" textAlign="center" mb="2">
        {t('HOME.SHARE_LOCATION_TITLE')}
      </Text>
      <Text fontSize="md" color="gray.500" textAlign="center" mb="4">
        {t('HOME.SHARE_LOCATION_DESCRIPTION')}
      </Text>
      <Button
        variant="solid"
        colorScheme="primary"
        leftIcon={<Icon as={Ionicons} name="navigate" />}
        onPress={onShare}
      >
        {t('HOME.SHARE_LOCATION_BUTTON')}
      </Button>
    </Center>
  );
};

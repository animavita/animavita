import { AdoptionRequestResponse, AdoptionRequestStatus } from '@animavita/types';
import { Ionicons } from '@expo/vector-icons';
import { Box, Button, HStack, Icon, Text, VStack, Badge, Divider } from 'native-base';
import { useState } from 'react';
import { useTranslation } from 'react-i18next';

import { ActionsMenu } from '@/components/actions-menu/actions-menu';
import PageDelimiter from '@/components/delimiter/delimiter';
import { ReportSheet } from '@/components/report-sheet/report-sheet';
import SafeArea from '@/components/safe-area/safe-area';
import Topbar from '@/components/topbar/topbar';
import { useDenyAdoptionRequest } from '@/hooks/use-deny-adoption-request/use-deny-adoption-request';
import useDisplayName from '@/hooks/use-display-name';
import { useNavigation } from '@/navigation/use-navigation';
import {
  ownerOutcomeNoticeKey,
  ownerStatusLabelKey,
  requestStatusColor,
} from '@/shared/adoption-request-labels';

type AdoptionRequestDetailProps = {
  route: {
    params: {
      request: AdoptionRequestResponse;
    };
  };
};

export const AdoptionRequestDetail = ({ route }: AdoptionRequestDetailProps) => {
  const { t } = useTranslation();
  const displayName = useDisplayName();
  const { goBack } = useNavigation();
  const { deny, isDenying } = useDenyAdoptionRequest();
  const { request } = route.params;
  const [isReporting, setIsReporting] = useState(false);
  const otherParty = request.adopter;

  const formatDate = (dateString: string) => {
    const date = new Date(dateString);
    return date.toLocaleDateString('pt-BR', {
      day: '2-digit',
      month: 'long',
      year: 'numeric',
      hour: '2-digit',
      minute: '2-digit',
    });
  };

  const handleAcceptRequest = () => {
    console.log('Accept request:', request.id);
    // TODO: Call API to accept request
    goBack();
  };

  const handleDenyRequest = () => {
    deny(request.id);
  };

  return (
    <SafeArea>
      <PageDelimiter flex={1}>
        <Topbar
          right={
            !otherParty.deleted && (
              <ActionsMenu
                items={[
                  {
                    label: t('REPORT.ACTION'),
                    icon: 'flag-outline',
                    onPress: () => setIsReporting(true),
                  },
                ]}
              />
            )
          }
        />
        <VStack space={4} mt={4}>
          <Box bg="white" borderRadius="xl" shadow={2} p={4}>
            <HStack justifyContent="space-between" alignItems="center" mb={4}>
              <Text fontSize="2xl" fontWeight="bold" color="primary.600">
                {request.pet.name}
              </Text>
              <Badge
                colorScheme={requestStatusColor(request)}
                variant="solid"
                borderRadius="md"
                px={3}
                py={1}
              >
                {t(ownerStatusLabelKey(request))}
              </Badge>
            </HStack>

            <VStack space={3}>
              <HStack space={2} alignItems="center">
                <Icon as={Ionicons} name="paw" size="sm" color="primary.500" />
                <Text fontSize="md" color="coolGray.700">
                  {request.pet.breed}
                </Text>
              </HStack>

              <HStack space={2} alignItems="center">
                <Icon as={Ionicons} name="medical" size="sm" color="primary.500" />
                <Text fontSize="md" color="coolGray.700">
                  {t(`MY_PETS_SCREEN.PET_TYPE.${request.pet.type.toUpperCase()}`)}
                </Text>
              </HStack>

              <HStack space={2} alignItems="center">
                <Icon as={Ionicons} name="calendar-outline" size="sm" color="primary.500" />
                <Text fontSize="sm" color="coolGray.600">
                  {t('ADOPTION_REQUESTS.OWNER.DETAIL.REQUESTED_ON')}:{' '}
                  {formatDate(request.createdAt)}
                </Text>
              </HStack>
            </VStack>
          </Box>

          <Box bg="white" borderRadius="xl" shadow={2} p={4}>
            <Text fontSize="lg" fontWeight="bold" color="coolGray.800" mb={3}>
              {t('ADOPTION_REQUESTS.OWNER.DETAIL.ADOPTER_INFO')}
            </Text>

            <VStack space={3}>
              <HStack space={2} alignItems="center">
                <Icon as={Ionicons} name="person" size="sm" color="primary.500" />
                <Text fontSize="md" color="coolGray.700">
                  {displayName(request.adopter)}
                </Text>
              </HStack>

              <Divider my={2} />

              <Text fontSize="sm" color="coolGray.500" italic>
                {t('ADOPTION_REQUESTS.OWNER.DETAIL.CONTACT_INFO_NOTICE')}
              </Text>
            </VStack>
          </Box>

          {request.status !== AdoptionRequestStatus.PENDING && (
            <Box bg="coolGray.100" borderRadius="lg" p={4}>
              <Text textAlign="center" color="coolGray.600">
                {t(ownerOutcomeNoticeKey(request))}
              </Text>
            </Box>
          )}
        </VStack>

        {request.status === AdoptionRequestStatus.PENDING && (
          <VStack space={2} mt="auto">
            <Button
              colorScheme="success"
              size="lg"
              isDisabled={isDenying}
              leftIcon={<Icon as={Ionicons} name="checkmark-circle" />}
              onPress={handleAcceptRequest}
            >
              {t('ADOPTION_REQUESTS.OWNER.DETAIL.ACCEPT_REQUEST')}
            </Button>

            <Button
              colorScheme="danger"
              variant="solid"
              size="lg"
              isLoading={isDenying}
              isDisabled={isDenying}
              leftIcon={<Icon as={Ionicons} name="close-circle" />}
              onPress={handleDenyRequest}
            >
              {t('ADOPTION_REQUESTS.OWNER.DETAIL.DENY_REQUEST')}
            </Button>
          </VStack>
        )}
      </PageDelimiter>
      <ReportSheet
        target={isReporting ? { type: 'user', id: otherParty.id } : null}
        onClose={() => setIsReporting(false)}
      />
    </SafeArea>
  );
};

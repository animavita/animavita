import { useQuery } from '@tanstack/react-query';
import { Box, View } from 'native-base';
import React, { useRef, useState } from 'react';
import { useSharedValue } from 'react-native-reanimated';

import { ActionButtons } from './action-buttons';
import { EmptyState } from './empty-state';
import { SearchRadius } from './filters/search-radius';
import { FiltersModal } from './filters-modal';
import { FiltersTrigger } from './filters-trigger';
import { LoadingState } from './loading-state';
import { StatusState } from './status-state';
import { SwipeDeck, SwipeDeckRef } from './swipe-deck';
import { useAdoption } from '../../hooks/use-adoption';
import { useFilters } from '../../hooks/use-filters';
import { useSearchRadius } from '../../hooks/use-search-radius';

import { ActionsMenu } from '@/components/actions-menu/actions-menu';
import { Delimiter } from '@/components/delimiter/delimiter';
import { ReportSheet } from '@/components/report-sheet/report-sheet';
import useLocale from '@/hooks/use-locale';
import useProfile from '@/hooks/use-profile';
import { useNavigation } from '@/navigation/use-navigation';
import { getPetsNearMe } from '@/services/pets';
import { QUERY_KEYS } from '@/services/query-keys';

const PetsTab = () => {
  const swipeProgress = useSharedValue(0);
  const deckRef = useRef<SwipeDeckRef>(null);
  const searchRadius = useSearchRadius();
  const { isOpen, open, close, apply, appliedCount } = useFilters({ filters: [searchRadius] });
  const { hasLocation } = useProfile();
  const { navigate } = useNavigation();
  const { t } = useLocale();

  const {
    data: pets = [],
    isLoading,
    error,
    refetch,
  } = useQuery({
    queryKey: [QUERY_KEYS.petsNearMe, searchRadius.value],
    queryFn: async () => {
      const response = await getPetsNearMe(searchRadius.value);
      return response.data;
    },
    enabled: hasLocation,
  });

  const [swipedIds, setSwipedIds] = useState<Set<string>>(new Set());
  const [reportedPetId, setReportedPetId] = useState<string | null>(null);
  const cards = pets.filter((p) => !swipedIds.has(p.id));

  const removeSwipedPet = (petId: string) => {
    setSwipedIds((prev) => {
      const next = new Set(prev);
      next.delete(petId);
      return next;
    });
  };

  const { pass, adopt, like, isRequesting } = useAdoption({
    onAdoptionError: removeSwipedPet,
  });

  const handleGestureSwipe = (cardId: string, direction: 'left' | 'right') => {
    if (direction === 'left') {
      pass(cardId);
    } else {
      like(cardId);
    }
  };

  const handleAnimationComplete = (cardId: string) => {
    setSwipedIds((prev) => {
      const next = new Set(prev);
      next.add(cardId);
      return next;
    });
  };

  const handlePass = () => {
    if (cards.length > 0) {
      const currentPet = cards[cards.length - 1];
      pass(currentPet.id);
      deckRef.current?.swipeLeft();
    }
  };

  const handleAdopt = () => {
    if (cards.length > 0) {
      const currentPet = cards[cards.length - 1];
      adopt(currentPet.id);
      deckRef.current?.swipeRight();
    }
  };

  const handleFavorite = () => {
    if (cards.length > 0) {
      const currentPet = cards[cards.length - 1];
      like(currentPet.id);
      deckRef.current?.swipeRight();
    }
  };

  const renderCardActions = (petId: string) => (
    <ActionsMenu
      iconColor="white"
      items={[
        { label: t('REPORT.ACTION'), icon: 'flag-outline', onPress: () => setReportedPetId(petId) },
      ]}
    />
  );

  const renderContent = () => {
    if (!hasLocation) {
      return (
        <StatusState
          icon="location-outline"
          iconColor="primary.400"
          title={t('HOME.SHARE_LOCATION_TITLE')}
          description={t('HOME.SHARE_LOCATION_DESCRIPTION')}
          action={{
            label: t('HOME.SHARE_LOCATION_BUTTON'),
            icon: 'navigate',
            onPress: () => navigate('GeoLocation'),
          }}
        />
      );
    }

    if (error) {
      return (
        <StatusState
          icon="alert-circle-outline"
          iconColor="red.400"
          title={t('ERRORS.GENERIC')}
          description={t('ERRORS.LOAD_PETS_ERROR')}
          action={{ label: t('ERRORS.RETRY_BUTTON'), icon: 'refresh', onPress: () => refetch() }}
        />
      );
    }

    if (isLoading) {
      return <LoadingState />;
    }

    const isLastCard = cards.length === 1;
    const showEmptyState = cards.length === 0 || isLastCard;

    return (
      <>
        {showEmptyState && (
          <EmptyState
            hasPets={pets.length > 0}
            swipeProgress={swipeProgress}
            isLastCard={isLastCard}
          />
        )}
        {cards.length > 0 && (
          <SwipeDeck
            ref={deckRef}
            cards={cards}
            swipeProgress={swipeProgress}
            onGestureSwipe={handleGestureSwipe}
            onAnimationComplete={handleAnimationComplete}
            renderActions={renderCardActions}
          />
        )}
      </>
    );
  };

  return (
    <Box flex="1">
      <Delimiter>
        <Box marginY="4" display="flex" flexDirection="row" justifyContent="space-between">
          {hasLocation && <FiltersTrigger onPress={open} appliedCount={appliedCount} />}
        </Box>
      </Delimiter>

      <View flex="1" marginX="6" _web={{ marginBottom: 4 }}>
        {renderContent()}
      </View>

      {!isLoading && !error && cards.length > 0 && (
        <Delimiter>
          <ActionButtons
            onPass={handlePass}
            onAdopt={handleAdopt}
            onFavorite={handleFavorite}
            disabled={cards.length === 0 || isRequesting}
          />
        </Delimiter>
      )}

      <ReportSheet
        target={reportedPetId ? { type: 'pet', id: reportedPetId } : null}
        onClose={() => setReportedPetId(null)}
        onReported={() => deckRef.current?.swipeLeft()}
      />

      <FiltersModal isOpen={isOpen} onClose={close} onApply={apply}>
        <SearchRadius currentRadius={searchRadius.value} onChange={searchRadius.change} />
      </FiltersModal>
    </Box>
  );
};

export default PetsTab;

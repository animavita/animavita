import React from 'react';
import Animated, {
  useAnimatedStyle,
  withTiming,
  SharedValue,
  interpolate,
  Extrapolation,
} from 'react-native-reanimated';

import { StatusState } from './status-state';

import useLocale from '@/hooks/use-locale';

export type EmptyStateProps = {
  hasPets: boolean;
  swipeProgress: SharedValue<number>;
  isLastCard: boolean;
};

export const EmptyState = ({ hasPets, swipeProgress, isLastCard }: EmptyStateProps) => {
  const { t } = useLocale();

  const animatedStyle = useAnimatedStyle(() => {
    const opacity = isLastCard
      ? interpolate(swipeProgress.value, [0, 1], [0, 0.4], Extrapolation.CLAMP)
      : 1;

    return {
      opacity: withTiming(opacity, { duration: 200 }),
    };
  });

  return (
    <Animated.View style={[{ flex: 1 }, animatedStyle]}>
      <StatusState
        icon="paw"
        iconColor="gray.400"
        title={hasPets ? t('HOME.NO_MORE_PETS') : t('HOME.NO_PETS_NEARBY')}
        description={
          hasPets ? t('HOME.NO_MORE_PETS_DESCRIPTION') : t('HOME.NO_PETS_NEARBY_DESCRIPTION')
        }
      />
    </Animated.View>
  );
};

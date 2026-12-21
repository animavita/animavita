import React, { forwardRef, useImperativeHandle, useRef } from 'react';
import { SharedValue } from 'react-native-reanimated';

import { TinderCard, TinderCardRef } from './card';

import { PetNearMeResponse } from '@/services/pets';

export type SwipeDeckProps = {
  cards: PetNearMeResponse[];
  swipeProgress: SharedValue<number>;
  onGestureSwipe?: (cardId: string, direction: 'left' | 'right') => void;
  onAnimationComplete: (cardId: string) => void;
  renderActions?: (cardId: string) => React.ReactNode;
};

export type SwipeDeckRef = {
  swipeLeft: () => void;
  swipeRight: () => void;
};

export const SwipeDeck = forwardRef<SwipeDeckRef, SwipeDeckProps>(
  ({ cards, swipeProgress, onGestureSwipe, onAnimationComplete, renderActions }, ref) => {
    const activeCardRef = useRef<TinderCardRef>(null);

    useImperativeHandle(ref, () => ({
      swipeLeft: () => {
        activeCardRef.current?.swipeLeft();
      },
      swipeRight: () => {
        activeCardRef.current?.swipeRight();
      },
    }));

    return (
      <>
        {cards.map((card, index) => {
          const isActive = index === cards.length - 1;
          return (
            <TinderCard
              key={card.id}
              ref={isActive ? activeCardRef : null}
              image={card.photos[0]}
              name={card.name}
              age={card.maturity}
              size={card.size}
              isActive={isActive}
              actions={isActive ? renderActions?.(card.id) : undefined}
              swipeProgress={swipeProgress}
              onSwipeComplete={(direction, isGesture) => {
                if (isGesture && onGestureSwipe) {
                  onGestureSwipe(card.id, direction);
                }
                onAnimationComplete(card.id);
              }}
            />
          );
        })}
      </>
    );
  }
);

SwipeDeck.displayName = 'SwipeDeck';

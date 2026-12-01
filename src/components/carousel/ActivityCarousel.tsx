import React, { useEffect, useRef } from 'react';
import {
  NativeScrollEvent,
  NativeSyntheticEvent,
  StyleSheet,
  View,
} from 'react-native';
import Animated, {
  Extrapolation,
  interpolate,
  SharedValue,
  useAnimatedScrollHandler,
  useAnimatedStyle,
  useSharedValue,
} from 'react-native-reanimated';
import { ActivitySlideCard, ActivitySlideItem } from '../card/ActivitySlideCard';

interface PaginationDotProps {
  index: number;
  slideWidth: number;
  scrollX: SharedValue<number>;
}

const PaginationDot: React.FC<PaginationDotProps> = ({
  index,
  slideWidth,
  scrollX,
}) => {
  const dotStyle = useAnimatedStyle(() => {
    const width = slideWidth > 0 ? slideWidth : 1;
    const inputRange = [
      (index - 1) * width,
      index * width,
      (index + 1) * width,
    ];

    const dotWidth = interpolate(
      scrollX.value,
      inputRange,
      [6, 18, 6],
      Extrapolation.CLAMP
    );

    const opacity = interpolate(
      scrollX.value,
      inputRange,
      [0.35, 1, 0.35],
      Extrapolation.CLAMP
    );

    return {
      width: dotWidth,
      opacity,
    };
  });

  return <Animated.View style={[styles.dot, dotStyle]} />;
};

interface ActivityCarouselProps {
  items: ActivitySlideItem[];
  slideWidth: number;
  slideHeight?: number;
  onSlidePress?: (item: ActivitySlideItem) => void;
  autoScroll?: boolean;
  autoScrollInterval?: number;
}

export const ActivityCarousel: React.FC<ActivityCarouselProps> = ({
  items = [],
  slideWidth,
  slideHeight = 124,
  onSlidePress,
  autoScroll = true,
  autoScrollInterval = 5500,
}) => {
  const scrollX = useSharedValue(0);
  const scrollViewRef = useRef<React.ElementRef<typeof Animated.ScrollView>>(null);
  const currentIndexRef = useRef(0);
  const isInteractingRef = useRef(false);

  const scrollHandler = useAnimatedScrollHandler({
    onScroll: (event) => {
      scrollX.value = event.contentOffset.x;
    },
  });

  const handleScrollBeginDrag = () => {
    isInteractingRef.current = true;
  };

  const handleScrollEndDrag = () => {
    isInteractingRef.current = false;
  };

  const handleMomentumScrollEnd = (
    event: NativeSyntheticEvent<NativeScrollEvent>
  ) => {
    const offsetX = event.nativeEvent.contentOffset.x;
    const width = slideWidth > 0 ? slideWidth : 1;
    currentIndexRef.current = Math.round(offsetX / width);
    isInteractingRef.current = false;
  };

  useEffect(() => {
    if (!autoScroll || items.length <= 1 || slideWidth <= 0) {
      return;
    }

    const timer = setInterval(() => {
      if (isInteractingRef.current) {
        return;
      }

      const nextIndex = (currentIndexRef.current + 1) % items.length;
      currentIndexRef.current = nextIndex;

      scrollViewRef.current?.scrollTo({
        x: nextIndex * slideWidth,
        animated: true,
      });
    }, autoScrollInterval);

    return () => clearInterval(timer);
  }, [autoScroll, autoScrollInterval, items.length, slideWidth]);

  if (!items || items.length === 0) {
    return null;
  }

  return (
    <View>
      <Animated.ScrollView
        ref={scrollViewRef}
        horizontal
        pagingEnabled
        showsHorizontalScrollIndicator={false}
        bounces={false}
        decelerationRate="fast"
        scrollEventThrottle={16}
        onScroll={scrollHandler}
        onScrollBeginDrag={handleScrollBeginDrag}
        onScrollEndDrag={handleScrollEndDrag}
        onMomentumScrollEnd={handleMomentumScrollEnd}
        style={{ width: slideWidth }}
      >
        {items.map((item, index) => (
          <ActivitySlideCard
            key={item?.id ?? index}
            item={item}
            index={index}
            slideWidth={slideWidth}
            slideHeight={slideHeight}
            scrollX={scrollX}
            onPress={onSlidePress}
          />
        ))}
      </Animated.ScrollView>

      {items.length > 1 && (
        <View style={styles.dotsRow}>
          {items.map((item, index) => (
            <PaginationDot
              key={item?.id ?? index}
              index={index}
              slideWidth={slideWidth}
              scrollX={scrollX}
            />
          ))}
        </View>
      )}
    </View>
  );
};

const styles = StyleSheet.create({
  dotsRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    marginTop: 10,
    gap: 6,
  },
  dot: {
    height: 6,
    borderRadius: 999,
    backgroundColor: '#2196F3',
  },
});
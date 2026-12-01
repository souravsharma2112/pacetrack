import React from 'react';
import {
  Image,
  ImageSourcePropType,
  StyleSheet,
  Text,
  TouchableOpacity,
  View,
} from 'react-native';
import Animated, {
  Extrapolation,
  interpolate,
  SharedValue,
  useAnimatedStyle,
} from 'react-native-reanimated';

export interface ActivitySlideItem {
  id: string;
  image: ImageSourcePropType;
  label: string;
}

interface ActivitySlideCardProps {
  item: ActivitySlideItem;
  index: number;
  slideWidth: number;
  slideHeight: number;
  scrollX: SharedValue<number>;
  onPress?: (item: ActivitySlideItem) => void;
}

export const ActivitySlideCard: React.FC<ActivitySlideCardProps> = ({
  item,
  index,
  slideWidth,
  slideHeight,
  scrollX,
  onPress,
}) => {
  const animatedCardStyle = useAnimatedStyle(() => {
    const width = slideWidth > 0 ? slideWidth : 1;
    const inputRange = [
      (index - 1) * width,
      index * width,
      (index + 1) * width,
    ];

    const scale = interpolate(
      scrollX.value,
      inputRange,
      [0.96, 1, 0.96],
      Extrapolation.CLAMP
    );

    const opacity = interpolate(
      scrollX.value,
      inputRange,
      [0.82, 1, 0.82],
      Extrapolation.CLAMP
    );

    return {
      transform: [{ scale }],
      opacity,
    };
  });

  return (
    <Animated.View
      style={[
        styles.slideWrapper,
        { width: slideWidth, height: slideHeight },
        animatedCardStyle,
      ]}
    >
      <TouchableOpacity
        activeOpacity={0.9}
        style={styles.slideTouchable}
        onPress={() => onPress?.(item)}
      >
        <Image
          source={item.image}
          style={styles.slideImage}
          resizeMode="cover"
        />

        <View style={styles.scrim} />

        <View style={styles.centerLabelContainer} pointerEvents="none">
          <Text style={styles.centerLabelText} numberOfLines={2}>
            {item.label}
          </Text>
        </View>
      </TouchableOpacity>
    </Animated.View>
  );
};

const styles = StyleSheet.create({
  slideWrapper: {
    borderRadius: 18,
    overflow: 'hidden',
    backgroundColor: '#111827',
  },
  slideTouchable: {
    flex: 1,
    width: '100%',
    height: '100%',
  },
  slideImage: {
    width: '100%',
    height: '100%',
  },
  scrim: {
    ...StyleSheet.absoluteFill,
    backgroundColor: 'rgba(5, 10, 20, 0.28)',
  },
  centerLabelContainer: {
    ...StyleSheet.absoluteFill,
    alignItems: 'center',
    justifyContent: 'center',
    paddingHorizontal: 20,
  },
  centerLabelText: {
    color: '#FFFFFF',
    fontSize: 18,
    fontWeight: '700',
    fontStyle: 'italic',
    textAlign: 'center',
    textShadowColor: 'rgba(0, 0, 0, 0.55)',
    textShadowOffset: { width: 0, height: 1 },
    textShadowRadius: 6,
  },
});
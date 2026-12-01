import { ActivitySlideItem } from '@/components/card/ActivitySlideCard';
import { ActivityCarousel } from '@/components/carousel/ActivityCarousel';
import React from 'react';
import {
  StyleSheet,
  Text,
  TouchableOpacity,
  useWindowDimensions,
  View,
} from 'react-native';
import Icon from 'react-native-vector-icons/Feather';

interface ShareYourActivitySectionProps {
  items: ActivitySlideItem[];
  onCameraPress?: () => void;
  onSlidePress?: (item: ActivitySlideItem) => void;
  autoScroll?: boolean;
  autoScrollInterval?: number;
}

export const ShareYourActivitySection: React.FC<
  ShareYourActivitySectionProps
> = ({
  items,
  onCameraPress,
  onSlidePress,
  autoScroll = true,
  autoScrollInterval = 3500,
}) => {
  const { width: screenWidth } = useWindowDimensions();
  const horizontalPadding = 16;
  const cardWidth = Math.max(240, screenWidth - horizontalPadding * 2);

  return (
    <View
      style={[styles.sectionContainer, { paddingHorizontal: horizontalPadding }]}
    >
      {/* Header Row: "Share Your Activity" + Camera Button */}
      <View style={styles.headerRow}>
        <Text style={styles.headerTitle}>Share Your Activity</Text>

        <TouchableOpacity
          activeOpacity={0.8}
          style={styles.cameraButton}
          onPress={onCameraPress}
        >
          <Icon name="camera" size={15} color="#E6EEF8" />
          <Text style={styles.cameraButtonText}>Camera</Text>
        </TouchableOpacity>
      </View>

      {/* Carousel */}
      <ActivityCarousel
        items={items}
        slideWidth={cardWidth}
        slideHeight={124}
        onSlidePress={onSlidePress}
        autoScroll={autoScroll}
        autoScrollInterval={autoScrollInterval}
      />
    </View>
  );
};

const styles = StyleSheet.create({
  sectionContainer: {
    // backgroundColor: '#060B13',
    paddingVertical: 14,
  },
  headerRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    marginBottom: 12,
  },
  headerTitle: {
    color: '#F4F7FB',
    fontSize: 20,
    fontWeight: '700',
    letterSpacing: -0.3,
  },
  cameraButton: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
    paddingHorizontal: 14,
    paddingVertical: 7,
    borderRadius: 999,
    borderWidth: 1.5,
    borderColor: '#1E88E5',
    backgroundColor: '#0A1628',
  },
  cameraButtonText: {
    color: '#F4F7FB',
    fontSize: 13,
    fontWeight: '600',
  },
});
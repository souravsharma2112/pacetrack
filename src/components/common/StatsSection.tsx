import React from 'react';
import {
  View,
  Text,
  TouchableOpacity,
  StyleSheet,
  ViewStyle,
  Image,
} from 'react-native';

import Icon from 'react-native-vector-icons/MaterialCommunityIcons';
import StatCard from '../card/StatsCard';

export type StatsPeriod = 'This Week' | 'This Month' | 'All Time';

export interface StatsData {
  calories: number | string;
  duration: number | string;
  durationUnit?: string;
  distance: number | string;
  distanceUnit?: string;
  avgPace: string;
}

interface YourStatsSectionProps {
  title?: string;
  stats: StatsData;
  selectedPeriod?: StatsPeriod;
  onPressPeriod?: () => void;
  containerStyle?: ViewStyle;
}

const StatsSection: React.FC<YourStatsSectionProps> = ({
  title = 'Your Stats',
  stats,
  selectedPeriod = 'This Week',
  onPressPeriod,
  containerStyle,
}) => {
  return (
    <View style={[styles.section, containerStyle]}>
      {/* Header Row */}
      <View style={styles.headerRow}>
        <Text style={styles.sectionTitle}>{title}</Text>

        <TouchableOpacity
          style={styles.filterButton}
          onPress={onPressPeriod}
          activeOpacity={0.7}>
          <Text style={styles.filterText}>{selectedPeriod}</Text>

          <Icon
            name="chevron-down"
            size={20}
            color="#94A3B8"
          />
        </TouchableOpacity>
      </View>

      {/* Stats Grid */}
      <View style={styles.grid}>
        {/* First Row */}
        <View style={styles.row}>
          <StatCard
            icon={
              <Image
                source={require('../../assets/icons/flame.png')}
                style={styles.statIcon}
                resizeMode="contain"
              />
            }
            count={stats.calories}
            label="Calories"
            containerStyle={styles.gridCard}
          />

          <StatCard
            icon={
              <Image
                source={require('../../assets/icons/timer.png')}
                style={styles.statIcon}
                resizeMode="contain"
              />
            }
            count={stats.duration}
            label="Duration"
            containerStyle={styles.gridCard}
          />
        </View>

        {/* Second Row */}
        <View style={styles.row}>
          <StatCard
            icon={
              <Image
                source={require('../../assets/icons/road.png')}
                style={styles.statIcon}
                resizeMode="contain"
              />
            }
            count={stats.distance}
            label="Distance"
            containerStyle={styles.gridCard}
          />

          <StatCard
            icon={
              <Image
                source={require('../../assets/icons/speed.png')}
                style={styles.statIcon}
                resizeMode="contain"
              />
            }
            count={stats.avgPace}
            label="Avg Pace"
            containerStyle={styles.gridCard}
          />
        </View>
      </View>
    </View>
  );
};

const styles = StyleSheet.create({
  section: {
    width: '100%',
    paddingHorizontal: 16,
    paddingVertical: 20,
  },

  headerRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    marginBottom: 14,
  },

  sectionTitle: {
    color: '#F8FAFC',
    fontSize: 20,
    fontWeight: '700',
    letterSpacing: 0.2,
  },

  filterButton: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 4,
    paddingVertical: 4,
    paddingHorizontal: 6,
  },

  filterText: {
    color: '#94A3B8',
    fontSize: 14,
    fontWeight: '500',
  },

  grid: {
    gap: 12,
  },

  row: {
    flexDirection: 'row',
    gap: 12,
  },

  gridCard: {
    flex: 1,
  },

  statIcon: {
    width: 48,
    height: 48,
  },
});


export default StatsSection;
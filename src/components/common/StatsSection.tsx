import React, { useState } from 'react';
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
import CustomModal from '../ui/CustomModal';

export type StatsPeriod = 'This Week' | 'This Month' | 'All Time';

const PERIOD_OPTIONS: StatsPeriod[] = ['This Week', 'This Month', 'All Time'];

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
  onSelectPeriod?: (period: StatsPeriod) => void;
  containerStyle?: ViewStyle;
}

const StatsSection: React.FC<YourStatsSectionProps> = ({
  title = 'Your Stats',
  stats,
  selectedPeriod = 'This Week',
  onPressPeriod,
  onSelectPeriod,
  containerStyle,
}) => {
  const [modalVisible, setModalVisible] = useState(false);

  const handlePeriodPress = () => {
    if (onSelectPeriod) {
      setModalVisible(true);
      return;
    }
    onPressPeriod?.();
  };

  const handleSelectOption = (period: StatsPeriod) => {
    setModalVisible(false);
    onSelectPeriod?.(period);
  };

  return (
    <View style={[styles.section, containerStyle]}>
      {/* Header Row */}
      <View style={styles.headerRow}>
        <Text style={styles.sectionTitle}>{title}</Text>

        <TouchableOpacity
          style={styles.filterButton}
          onPress={handlePeriodPress}
          activeOpacity={0.7}
        >
          <Text style={styles.filterText}>{selectedPeriod}</Text>

          <Icon name="chevron-down" size={20} color="#94A3B8" />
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

      <CustomModal
        visible={modalVisible}
        title="Select Period"
        variant="info"
        onClose={() => setModalVisible(false)}
        buttons={[{ label: 'Close', variant: 'secondary' }]}
      >
        <View style={styles.modalOptionsList}>
          {PERIOD_OPTIONS.map(option => {
            const isSelected = option === selectedPeriod;
            return (
              <TouchableOpacity
                key={option}
                style={[
                  styles.modalOption,
                  isSelected && styles.modalOptionActive,
                ]}
                onPress={() => handleSelectOption(option)}
              >
                <Text
                  style={[
                    styles.modalOptionText,
                    isSelected && styles.modalOptionTextActive,
                  ]}
                >
                  {option}
                </Text>
                {isSelected ? (
                  <Icon name="check" size={18} color="#48B8FF" />
                ) : null}
              </TouchableOpacity>
            );
          })}
        </View>
      </CustomModal>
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

  modalOptionsList: {
    gap: 8,
  },

  modalOption: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingVertical: 12,
    paddingHorizontal: 12,
    borderRadius: 12,
    backgroundColor: '#171F2E',
  },

  modalOptionActive: {
    borderWidth: 1,
    borderColor: '#1E88E5',
    backgroundColor: '#132238',
  },

  modalOptionText: {
    color: '#CBD8EE',
    fontSize: 14,
    fontWeight: '600',
  },

  modalOptionTextActive: {
    color: '#FFFFFF',
  },
});

export default StatsSection;

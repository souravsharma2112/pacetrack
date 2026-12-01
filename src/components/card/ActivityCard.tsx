import React from 'react';
import {
  View,
  Text,
  StyleSheet,
  TouchableOpacity,
} from 'react-native';
import Icon from 'react-native-vector-icons/MaterialCommunityIcons';
import Svg, { Path, Circle } from 'react-native-svg';

interface ActivityCardProps {
  date?: string;
  activity?: string;
  distance?: string;
  duration?: string;
  pace?: string;
  onPress?: () => void;
}

const ActivityCard = ({
  date = 'Oct 15',
  activity = 'Evening Run',
  distance = '5.20 km',
  duration = '28:12 min',
  pace = '5:25 /km',
  onPress,
}: ActivityCardProps) => {
  return (
    <TouchableOpacity
      activeOpacity={0.8}
      onPress={onPress}
      style={styles.card}
    >
      {/* Route Thumbnail */}
      <View style={styles.routeBox}>
        <Svg width="44" height="40" viewBox="0 0 44 40">
          <Path
            d="M5 29 L12 25 L16 14 L25 17 L30 7 L38 11"
            stroke="#315D8E"
            strokeWidth={1.5}
            fill="none"
          />

          <Path
            d="M5 29 L12 25 L16 14 L25 17 L30 7 L38 11"
            stroke="#48B8FF"
            strokeWidth={1.8}
            strokeLinecap="round"
            strokeLinejoin="round"
            fill="none"
          />

          <Circle cx="5" cy="29" r="3" fill="#48B8FF" />
          <Circle cx="38" cy="11" r="3" fill="#54E0B5" />
          <Circle cx="25" cy="17" r="2" fill="#7B9FFF" />
        </Svg>
      </View>

      {/* Activity Details */}
      <View style={styles.content}>
        <View style={styles.header}>
          <Text style={styles.subtitle}>
            {date} • {activity}
          </Text>

          <Icon
            name="chevron-right"
            size={19}
            color="#7F899B"
          />
        </View>

        <View style={styles.statsRow}>
          <View style={styles.stat}>
            <Text style={styles.statValue}>{distance}</Text>
          </View>

          <View style={styles.stat}>
            <Text style={styles.statValue}>{duration}</Text>
          </View>

          <View style={styles.stat}>
            <Text style={styles.statValue}>{pace}</Text>
          </View>
        </View>
      </View>
    </TouchableOpacity>
  );
};

export default ActivityCard;

const styles = StyleSheet.create({
  card: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: '#171F2E',
    borderRadius: 15,
    borderWidth: 1,
    borderColor: '#263246',
    paddingHorizontal: 10,
    paddingVertical: 9,
    height: 66,
  },

  routeBox: {
    width: 48,
    height: 46,
    borderRadius: 11,
    backgroundColor: '#202D40',
    alignItems: 'center',
    justifyContent: 'center',
    marginRight: 10,
  },

  content: {
    flex: 1,
    justifyContent: 'center',
  },

  header: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    marginBottom: 5,
  },

  subtitle: {
    fontSize: 11,
    color: '#8E9BAF',
    fontWeight: '500',
  },

  statsRow: {
    flexDirection: 'row',
    alignItems: 'center',
  },

  stat: {
    marginRight: 15,
  },

  statValue: {
    fontSize: 14,
    color: '#F3F5F8',
    fontWeight: '700',
    letterSpacing: 0.1,
  },
});
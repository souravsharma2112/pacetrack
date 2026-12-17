import React, { useMemo } from 'react';
import {
  View,
  Text,
  StyleSheet,
  TouchableOpacity,
} from 'react-native';
import Icon from 'react-native-vector-icons/MaterialCommunityIcons';
import Svg, { Path, Circle } from 'react-native-svg';
import { Coordinate } from '@/types/workout';

interface ActivityCardProps {
  date?: string;
  activity?: string;
  distance?: string;
  duration?: string;
  pace?: string;
  routePoints?: Coordinate[];
  hasMoment?: boolean;
  onPress?: () => void;
  onLongPress?: () => void;
  onCaptureMomentPress?: () => void;
}

const DEFAULT_PATH = 'M5 29 L12 25 L16 14 L25 17 L30 7 L38 11';

const buildThumbnailSvg = (
  coordinates?: Coordinate[]
): { path: string; start: { x: number; y: number }; end: { x: number; y: number } } => {
  if (!coordinates || coordinates.length < 2) {
    return {
      path: DEFAULT_PATH,
      start: { x: 5, y: 29 },
      end: { x: 38, y: 11 },
    };
  }

  const width = 44;
  const height = 40;
  const padding = 6;
  const refLat = coordinates[0].latitude;
  const lngFactor = Math.cos((refLat * Math.PI) / 180) || 1;

  const raw = coordinates.map(pt => ({
    x: pt.longitude * lngFactor,
    y: pt.latitude,
  }));

  const xs = raw.map(p => p.x);
  const ys = raw.map(p => p.y);
  const minX = Math.min(...xs);
  const maxX = Math.max(...xs);
  const minY = Math.min(...ys);
  const maxY = Math.max(...ys);

  const rangeX = maxX - minX || 0.00001;
  const rangeY = maxY - minY || 0.00001;
  const scale = Math.min(
    (width - padding * 2) / rangeX,
    (height - padding * 2) / rangeY
  );
  const offsetX = (width - rangeX * scale) / 2;
  const offsetY = (height - rangeY * scale) / 2;

  const pts = raw.map(p => ({
    x: Number((offsetX + (p.x - minX) * scale).toFixed(1)),
    y: Number((offsetY + (maxY - p.y) * scale).toFixed(1)),
  }));

  const path = pts
    .map((p, idx) => `${idx === 0 ? 'M' : 'L'} ${p.x} ${p.y}`)
    .join(' ');

  return {
    path,
    start: pts[0],
    end: pts[pts.length - 1],
  };
};

const ActivityCard = ({
  date = 'Oct 15',
  activity = 'Evening Run',
  distance = '5.20 km',
  duration = '28:12 min',
  pace = '5:25 /km',
  routePoints,
  hasMoment = false,
  onPress,
  onLongPress,
  onCaptureMomentPress,
}: ActivityCardProps) => {
  const thumbnail = useMemo(() => buildThumbnailSvg(routePoints), [routePoints]);

  return (
    <TouchableOpacity
      activeOpacity={0.8}
      onPress={onPress}
      onLongPress={onLongPress}
      style={styles.card}
    >
      {/* Route Thumbnail */}
      <View style={styles.routeBox}>
        <Svg width="44" height="40" viewBox="0 0 44 40">
          <Path
            d={thumbnail.path}
            stroke="#315D8E"
            strokeWidth={1.5}
            fill="none"
          />

          <Path
            d={thumbnail.path}
            stroke="#48B8FF"
            strokeWidth={1.8}
            strokeLinecap="round"
            strokeLinejoin="round"
            fill="none"
          />

          <Circle cx={thumbnail.start.x} cy={thumbnail.start.y} r="3" fill="#48B8FF" />
          <Circle cx={thumbnail.end.x} cy={thumbnail.end.y} r="3" fill="#54E0B5" />
        </Svg>
      </View>

      {/* Activity Details */}
      <View style={styles.content}>
        <View style={styles.header}>
          <Text style={styles.subtitle}>
            {date} • {activity}
          </Text>

          <View style={styles.headerActions}>
            {onCaptureMomentPress ? (
              <TouchableOpacity
                activeOpacity={0.8}
                onPress={onCaptureMomentPress}
                style={[
                  styles.momentBtn,
                  hasMoment && styles.momentBtnSaved,
                ]}
              >
                <Icon
                  name={hasMoment ? 'camera-check' : 'camera-plus-outline'}
                  size={14}
                  color={hasMoment ? '#00E676' : '#48B8FF'}
                />
              </TouchableOpacity>
            ) : null}
            <Icon name="chevron-right" size={19} color="#7F899B" />
          </View>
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

  headerActions: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
  },

  momentBtn: {
    width: 26,
    height: 22,
    borderRadius: 7,
    backgroundColor: 'rgba(72, 184, 255, 0.12)',
    borderWidth: 1,
    borderColor: 'rgba(72, 184, 255, 0.28)',
    alignItems: 'center',
    justifyContent: 'center',
  },

  momentBtnSaved: {
    backgroundColor: 'rgba(0, 230, 118, 0.12)',
    borderColor: 'rgba(0, 230, 118, 0.35)',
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

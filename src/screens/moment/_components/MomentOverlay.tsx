import React, { useMemo } from 'react';
import { StyleSheet, Text, View } from 'react-native';
import LinearGradient from 'react-native-linear-gradient';
import Svg, {
  Circle,
  Defs,
  LinearGradient as SvgGradient,
  Path,
  Stop,
} from 'react-native-svg';
import Icon from 'react-native-vector-icons/MaterialCommunityIcons';
import { Coordinate, Workout } from '@/types/workout';
import {
  calculateElevationGain,
  formatActivityDate,
  formatDistanceKm,
  formatDurationClock,
  formatPace,
} from '@/utils/formatters';
import { COLOR } from '@/theme/color';
import { FONTS } from '@/theme/font';

export type MomentOverlayVariant = 'glass' | 'minimal' | 'hero';

interface MomentOverlayProps {
  workout: Workout;
  variant: MomentOverlayVariant;
  showRoute: boolean;
  showStats: boolean;
}

const buildNormalizedRouteSvg = (
  points: Coordinate[],
  width: number,
  height: number,
  padding = 14
): {
  path: string;
  start: { x: number; y: number };
  end: { x: number; y: number };
  hasRealRoute: boolean;
} => {
  if (points.length < 2) {
    // Fallback decorative curve when a short test workout has < 2 GPS points
    return {
      path: `M ${padding} ${height - padding} Q ${width * 0.45} ${padding} ${width - padding} ${padding + 6}`,
      start: { x: padding, y: height - padding },
      end: { x: width - padding, y: padding + 6 },
      hasRealRoute: false,
    };
  }

  const refLat = points[0].latitude;
  const lngFactor = Math.cos((refLat * Math.PI) / 180) || 1;

  const raw = points.map(pt => ({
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

  const mapped = raw.map(p => ({
    x: offsetX + (p.x - minX) * scale,
    y: offsetY + (maxY - p.y) * scale,
  }));

  let path = `M ${mapped[0].x.toFixed(1)} ${mapped[0].y.toFixed(1)}`;
  for (let i = 1; i < mapped.length - 1; i++) {
    const curr = mapped[i];
    const next = mapped[i + 1];
    const midX = (curr.x + next.x) / 2;
    const midY = (curr.y + next.y) / 2;
    path += ` Q ${curr.x.toFixed(1)} ${curr.y.toFixed(1)} ${midX.toFixed(1)} ${midY.toFixed(1)}`;
  }

  const last = mapped[mapped.length - 1];
  path += ` L ${last.x.toFixed(1)} ${last.y.toFixed(1)}`;

  return {
    path,
    start: mapped[0],
    end: last,
    hasRealRoute: true,
  };
};

const RoutePreviewSvg = ({
  coordinates,
  width,
  height,
}: {
  coordinates: Coordinate[];
  width: number;
  height: number;
}) => {
  const { path, start, end } = useMemo(
    () => buildNormalizedRouteSvg(coordinates, width, height),
    [coordinates, width, height]
  );

  return (
    <Svg width={width} height={height} viewBox={`0 0 ${width} ${height}`}>
      <Defs>
        <SvgGradient id="momentRouteGrad" x1="0%" y1="0%" x2="100%" y2="100%">
          <Stop offset="0%" stopColor="#48B8FF" />
          <Stop offset="55%" stopColor="#00E676" />
          <Stop offset="100%" stopColor="#FC4C02" />
        </SvgGradient>
      </Defs>

      <Path
        d={path}
        stroke="rgba(72, 184, 255, 0.35)"
        strokeWidth={8}
        strokeLinecap="round"
        strokeLinejoin="round"
        fill="none"
      />
      <Path
        d={path}
        stroke="url(#momentRouteGrad)"
        strokeWidth={3.5}
        strokeLinecap="round"
        strokeLinejoin="round"
        fill="none"
      />
      <Circle cx={start.x} cy={start.y} r={4.5} fill="#00E676" stroke="#FFFFFF" strokeWidth={1.5} />
      <Circle cx={end.x} cy={end.y} r={4.5} fill="#FC4C02" stroke="#FFFFFF" strokeWidth={1.5} />
    </Svg>
  );
};

const MomentOverlay: React.FC<MomentOverlayProps> = ({
  workout,
  variant,
  showRoute,
  showStats,
}) => {
  const distanceStr = formatDistanceKm(workout.distanceMeters);
  const durationStr = formatDurationClock(workout.durationSec);
  const paceStr = formatPace(workout.avgPaceSecPerKm);
  const dateStr = formatActivityDate(workout.startedAt);
  const elevationGain = useMemo(
    () => calculateElevationGain(workout.routePoints),
    [workout.routePoints]
  );

  if (variant === 'minimal') {
    return (
      <View style={styles.overlayRoot} pointerEvents="none">
        <LinearGradient
          colors={['rgba(5, 10, 20, 0.58)', 'transparent', 'rgba(5, 10, 20, 0.82)']}
          locations={[0, 0.45, 1]}
          style={StyleSheet.absoluteFill}
        />

        <View style={styles.topRow}>
          <View style={styles.brandTag}>
            <Text style={styles.brandPace}>Pace</Text>
            <Text style={[styles.brandPace, styles.brandTrack]}>Track</Text>
          </View>
          <Text style={styles.minimalDate}>
            {dateStr} • {workout.title}
          </Text>
        </View>

        <View style={styles.minimalBottom}>
          {showStats ? (
            <View style={styles.minimalStatsBlock}>
              <Text style={styles.minimalHeroValue}>
                {distanceStr}
                <Text style={styles.minimalHeroUnit}> KM</Text>
              </Text>
              <View style={styles.minimalMetaRow}>
                <Text style={styles.minimalMeta}>{durationStr}</Text>
                <Text style={styles.minimalDot}>•</Text>
                <Text style={styles.minimalMeta}>{paceStr} /km</Text>
                <Text style={styles.minimalDot}>•</Text>
                <Text style={styles.minimalMeta}>{workout.calories} kcal</Text>
              </View>
            </View>
          ) : (
            <View />
          )}

          {showRoute ? (
            <View style={styles.minimalRouteBox}>
              <RoutePreviewSvg
                coordinates={workout.routePoints}
                width={112}
                height={94}
              />
            </View>
          ) : null}
        </View>
      </View>
    );
  }

  if (variant === 'hero') {
    return (
      <View style={styles.overlayRoot} pointerEvents="none">
        <LinearGradient
          colors={['rgba(5, 10, 20, 0.65)', 'rgba(5, 10, 20, 0.28)', 'rgba(5, 10, 20, 0.88)']}
          locations={[0, 0.45, 1]}
          style={StyleSheet.absoluteFill}
        />

        <View style={styles.topRow}>
          <View style={styles.brandTag}>
            <Text style={styles.brandPace}>Pace</Text>
            <Text style={[styles.brandPace, styles.brandTrack]}>Track</Text>
          </View>
          <View style={styles.datePill}>
            <Text style={styles.datePillText}>{dateStr}</Text>
          </View>
        </View>

        <View style={styles.heroCenter}>
          {showRoute ? (
            <View style={styles.heroRouteWrapper}>
              <RoutePreviewSvg
                coordinates={workout.routePoints}
                width={200}
                height={150}
              />
            </View>
          ) : null}

          {showStats ? (
            <View style={styles.heroDistanceBlock}>
              <Text style={styles.heroDistanceValue}>{distanceStr}</Text>
              <Text style={styles.heroDistanceUnit}>KILOMETERS</Text>
            </View>
          ) : null}
        </View>

        {showStats ? (
          <View style={styles.heroFooterCard}>
            <View style={styles.heroStatItem}>
              <Text style={styles.heroStatLabel}>TIME</Text>
              <Text style={styles.heroStatVal}>{durationStr}</Text>
            </View>
            <View style={styles.footerDivider} />
            <View style={styles.heroStatItem}>
              <Text style={styles.heroStatLabel}>PACE</Text>
              <Text style={styles.heroStatVal}>{paceStr} /km</Text>
            </View>
            <View style={styles.footerDivider} />
            <View style={styles.heroStatItem}>
              <Text style={styles.heroStatLabel}>BURN</Text>
              <Text style={styles.heroStatVal}>{workout.calories} kcal</Text>
            </View>
          </View>
        ) : null}
      </View>
    );
  }

  // Default: 'glass' modern Strava-inspired card
  return (
    <View style={styles.overlayRoot} pointerEvents="none">
      <LinearGradient
        colors={['rgba(5, 10, 20, 0.55)', 'transparent', 'rgba(5, 10, 20, 0.78)']}
        locations={[0, 0.48, 1]}
        style={StyleSheet.absoluteFill}
      />

      <View style={styles.topRow}>
        <View style={styles.brandBadge}>
          <View style={styles.brandRow}>
            <Text style={styles.brandPace}>Pace</Text>
            <Text style={[styles.brandPace, styles.brandTrack]}>Track</Text>
          </View>
          <Text style={styles.workoutSubtext}>
            {dateStr} • {workout.title}
          </Text>
        </View>

        {showRoute ? (
          <View style={styles.glassRouteBadge}>
            <RoutePreviewSvg
              coordinates={workout.routePoints}
              width={110}
              height={88}
            />
          </View>
        ) : null}
      </View>

      {showStats ? (
        <View style={styles.glassBottomCard}>
          <View style={styles.glassPrimaryRow}>
            <View style={styles.glassPrimaryMetric}>
              <Text style={styles.glassLabel}>DISTANCE</Text>
              <Text style={styles.glassBigValue}>
                {distanceStr}
                <Text style={styles.glassUnit}> km</Text>
              </Text>
            </View>

            <View style={styles.glassPrimaryMetric}>
              <Text style={styles.glassLabel}>DURATION</Text>
              <Text style={styles.glassBigValue}>{durationStr}</Text>
            </View>

            <View style={styles.glassPrimaryMetric}>
              <Text style={styles.glassLabel}>AVG PACE</Text>
              <Text style={styles.glassBigValue}>
                {paceStr}
                <Text style={styles.glassUnit}> /km</Text>
              </Text>
            </View>
          </View>

          <View style={styles.glassSecondaryRow}>
            <View style={styles.glassSecondaryItem}>
              <Icon name="terrain" size={14} color="#34D399" />
              <Text style={styles.glassSecondaryText}>
                {elevationGain > 0 ? `+${elevationGain} m` : '0 m'}
              </Text>
            </View>
            <View style={styles.glassSecondaryItem}>
              <Icon name="flash" size={14} color="#FBBF24" />
              <Text style={styles.glassSecondaryText}>
                {workout.maxSpeedKmh.toFixed(1)} km/h
              </Text>
            </View>
            <View style={styles.glassSecondaryItem}>
              <Icon name="fire" size={14} color="#FB7185" />
              <Text style={styles.glassSecondaryText}>
                {workout.calories} kcal
              </Text>
            </View>
          </View>
        </View>
      ) : null}
    </View>
  );
};

export default MomentOverlay;

const styles = StyleSheet.create({
  overlayRoot: {
    position: 'absolute',
    top: 0,
    left: 0,
    right: 0,
    bottom: 0,
    justifyContent: 'space-between',
    paddingHorizontal: 18,
    paddingTop: 22,
    paddingBottom: 22,
  },
  topRow: {
    flexDirection: 'row',
    alignItems: 'flex-start',
    justifyContent: 'space-between',
  },
  brandBadge: {
    backgroundColor: 'rgba(11, 17, 32, 0.72)',
    borderWidth: 1,
    borderColor: 'rgba(255, 255, 255, 0.14)',
    borderRadius: 14,
    paddingHorizontal: 12,
    paddingVertical: 8,
  },
  brandTag: {
    flexDirection: 'row',
    alignItems: 'center',
  },
  brandRow: {
    flexDirection: 'row',
    alignItems: 'center',
  },
  brandPace: {
    fontFamily: FONTS.bold,
    fontSize: 18,
    fontWeight: '800',
    fontStyle: 'italic',
    color: '#FFFFFF',
  },
  brandTrack: {
    color: COLOR.accentBlue,
  },
  workoutSubtext: {
    color: '#CBD8EE',
    fontSize: 11,
    fontWeight: '600',
    marginTop: 2,
  },
  glassRouteBadge: {
    backgroundColor: 'rgba(11, 17, 32, 0.72)',
    borderWidth: 1,
    borderColor: 'rgba(72, 184, 255, 0.28)',
    borderRadius: 16,
    padding: 4,
  },
  glassBottomCard: {
    backgroundColor: 'rgba(11, 17, 32, 0.82)',
    borderRadius: 20,
    borderWidth: 1,
    borderColor: 'rgba(255, 255, 255, 0.14)',
    paddingHorizontal: 14,
    paddingVertical: 14,
    gap: 12,
  },
  glassPrimaryRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    gap: 8,
  },
  glassPrimaryMetric: {
    flex: 1,
  },
  glassLabel: {
    color: '#8E9BAF',
    fontSize: 10,
    fontWeight: '700',
    letterSpacing: 0.5,
    marginBottom: 4,
  },
  glassBigValue: {
    color: '#FFFFFF',
    fontSize: 18,
    fontWeight: '800',
    fontVariant: ['tabular-nums'],
  },
  glassUnit: {
    color: '#9FB3D8',
    fontSize: 11,
    fontWeight: '600',
  },
  glassSecondaryRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    borderTopWidth: 1,
    borderTopColor: 'rgba(255, 255, 255, 0.08)',
    paddingTop: 10,
  },
  glassSecondaryItem: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 5,
  },
  glassSecondaryText: {
    color: '#E2E8F0',
    fontSize: 12,
    fontWeight: '700',
    fontVariant: ['tabular-nums'],
  },

  // Minimal Variant
  minimalDate: {
    color: '#E2E8F0',
    fontSize: 12,
    fontWeight: '600',
    textShadowColor: 'rgba(0, 0, 0, 0.7)',
    textShadowOffset: { width: 0, height: 1 },
    textShadowRadius: 4,
  },
  minimalBottom: {
    flexDirection: 'row',
    alignItems: 'flex-end',
    justifyContent: 'space-between',
    gap: 12,
  },
  minimalStatsBlock: {
    flex: 1,
  },
  minimalHeroValue: {
    color: '#FFFFFF',
    fontSize: 42,
    fontWeight: '800',
    letterSpacing: -1,
    fontVariant: ['tabular-nums'],
    textShadowColor: 'rgba(0, 0, 0, 0.75)',
    textShadowOffset: { width: 0, height: 2 },
    textShadowRadius: 8,
  },
  minimalHeroUnit: {
    fontSize: 18,
    fontWeight: '700',
    color: '#48B8FF',
  },
  minimalMetaRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
    marginTop: 2,
  },
  minimalMeta: {
    color: '#F8FAFC',
    fontSize: 13,
    fontWeight: '700',
    fontVariant: ['tabular-nums'],
    textShadowColor: 'rgba(0, 0, 0, 0.7)',
    textShadowOffset: { width: 0, height: 1 },
    textShadowRadius: 4,
  },
  minimalDot: {
    color: '#48B8FF',
    fontSize: 14,
    fontWeight: '700',
  },
  minimalRouteBox: {
    backgroundColor: 'rgba(11, 17, 32, 0.45)',
    borderRadius: 16,
    padding: 4,
  },

  // Hero Poster Variant
  datePill: {
    backgroundColor: 'rgba(255, 255, 255, 0.14)',
    paddingHorizontal: 10,
    paddingVertical: 5,
    borderRadius: 999,
  },
  datePillText: {
    color: '#FFFFFF',
    fontSize: 11,
    fontWeight: '700',
  },
  heroCenter: {
    alignItems: 'center',
    justifyContent: 'center',
    gap: 12,
  },
  heroRouteWrapper: {
    backgroundColor: 'rgba(11, 17, 32, 0.45)',
    borderRadius: 24,
    borderWidth: 1,
    borderColor: 'rgba(255, 255, 255, 0.12)',
    padding: 10,
  },
  heroDistanceBlock: {
    alignItems: 'center',
  },
  heroDistanceValue: {
    color: '#FFFFFF',
    fontSize: 54,
    fontWeight: '900',
    letterSpacing: -1.5,
    fontVariant: ['tabular-nums'],
    textShadowColor: 'rgba(0, 0, 0, 0.7)',
    textShadowOffset: { width: 0, height: 2 },
    textShadowRadius: 10,
  },
  heroDistanceUnit: {
    color: '#48B8FF',
    fontSize: 12,
    fontWeight: '800',
    letterSpacing: 3,
    marginTop: -4,
  },
  heroFooterCard: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: 'rgba(11, 17, 32, 0.8)',
    borderRadius: 18,
    borderWidth: 1,
    borderColor: 'rgba(255, 255, 255, 0.14)',
    paddingVertical: 12,
    paddingHorizontal: 10,
  },
  heroStatItem: {
    flex: 1,
    alignItems: 'center',
    gap: 3,
  },
  heroStatLabel: {
    color: '#8E9BAF',
    fontSize: 10,
    fontWeight: '700',
    letterSpacing: 0.6,
  },
  heroStatVal: {
    color: '#FFFFFF',
    fontSize: 14,
    fontWeight: '800',
    fontVariant: ['tabular-nums'],
  },
  footerDivider: {
    width: 1,
    height: 26,
    backgroundColor: 'rgba(255, 255, 255, 0.12)',
  },
});

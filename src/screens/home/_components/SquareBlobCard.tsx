import { RoundedButton } from '@/components/ui';
import SquareBlob from '@/components/ui/SquareBlob';
import { useWorkouts, useWorkoutTracker } from '@/hooks';
import { RootStackParamList } from '@/navigation/RootStack';
import { formatDistanceKm, formatDurationClock } from '@/utils/formatters';
import { useNavigation } from '@react-navigation/native';
import { NativeStackNavigationProp } from '@react-navigation/native-stack';
import React from 'react';
import { View, StyleSheet, Text } from 'react-native';
import Icon from 'react-native-vector-icons/Feather';

export default function SquareBlobCard() {
  const {
    hasActiveSession,
    isTracking,
    isPaused,
    distanceMeters,
    elapsedSec,
    speed,
    startWorkout,
  } = useWorkoutTracker();
  const { todaySummary } = useWorkouts();
  const navigation =
    useNavigation<NativeStackNavigationProp<RootStackParamList>>();

  const displayDistance = hasActiveSession
    ? formatDistanceKm(distanceMeters)
    : formatDistanceKm(todaySummary.distanceMeters);

  const displayDuration = hasActiveSession
    ? formatDurationClock(elapsedSec)
    : formatDurationClock(todaySummary.durationSec);

  const displaySpeed = hasActiveSession
    ? `${speed.toFixed(1)} km/h`
    : `${todaySummary.avgSpeedKmh.toFixed(1)} km/h`;

  const cardTitle = hasActiveSession
    ? isPaused
      ? 'Run Paused'
      : 'Live Run'
    : "Today's Run";

  const buttonLabel = hasActiveSession
    ? isTracking
      ? 'View Live Run'
      : 'Resume Workout'
    : 'Start Workout';

  const handleButtonTrigger = async () => {
    if (!hasActiveSession) {
      await startWorkout('run');
    }
    navigation.navigate('Activity');
  };

  return (
    <View style={styles.container}>
      <SquareBlob />
      <View style={styles.overlay}>
        <View style={styles.row}>
          <View style={styles.titleRow}>
            <Text style={styles.title}>{cardTitle}</Text>
            {hasActiveSession ? (
              <View
                style={[
                  styles.liveBadge,
                  isPaused && styles.pausedBadge,
                ]}
              >
                <View
                  style={[
                    styles.liveDot,
                    isPaused && styles.pausedDot,
                  ]}
                />
                <Text style={styles.liveText}>
                  {isPaused ? 'PAUSED' : 'TRACKING'}
                </Text>
              </View>
            ) : null}
          </View>

          <View style={styles.row2}>
            <View style={styles.containerStats}>
              <View style={styles.distanceRow}>
                <Text
                  style={styles.distanceValue}
                  numberOfLines={1}
                  adjustsFontSizeToFit
                >
                  {displayDistance}
                </Text>
                <Text style={styles.distanceUnit}>km</Text>
              </View>

              <View style={styles.metaRow}>
                <View style={styles.metaItem}>
                  <Icon name="clock" size={16} color="#9FB3D8" />
                  <Text style={styles.metaText}>{displayDuration}</Text>
                </View>

                <View style={styles.metaItem}>
                  <Icon name="activity" size={16} color="#9FB3D8" />
                  <Text style={styles.metaText}>{displaySpeed}</Text>
                </View>
              </View>
            </View>
            <View>
              <RoundedButton
                label={buttonLabel}
                action={handleButtonTrigger}
              />
            </View>
          </View>
        </View>
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    height: 320,
    marginHorizontal: 16,
  },
  overlay: {
    position: 'absolute',
    top: 0,
    left: 0,
    right: 0,
    bottom: 0,
    width: '100%',
    height: '100%',
    zIndex: 1,
    color: '#F8FAFC',
  },
  row: {
    height: '100%',
    justifyContent: 'space-between',
    paddingHorizontal: 10,
    paddingVertical: 10,
    paddingBottom: 40,
  },
  titleRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
  },
  row2: {
    height: '100%',
    justifyContent: 'flex-end',
    gap: 32,
  },
  title: {
    color: '#F8FAFC',
    fontSize: 20,
    fontWeight: '700',
  },
  liveBadge: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
    backgroundColor: 'rgba(0, 230, 118, 0.16)',
    borderWidth: 1,
    borderColor: 'rgba(0, 230, 118, 0.45)',
    paddingHorizontal: 10,
    paddingVertical: 4,
    borderRadius: 999,
  },
  pausedBadge: {
    backgroundColor: 'rgba(250, 204, 21, 0.16)',
    borderColor: 'rgba(250, 204, 21, 0.45)',
  },
  liveDot: {
    width: 7,
    height: 7,
    borderRadius: 4,
    backgroundColor: '#00E676',
  },
  pausedDot: {
    backgroundColor: '#FACC15',
  },
  liveText: {
    color: '#F8FAFC',
    fontSize: 10,
    fontWeight: '700',
    letterSpacing: 0.5,
  },
  containerStats: {
    alignSelf: 'flex-start',
    gap: 8,
    maxWidth: '100%',
  },
  distanceRow: {
    flexDirection: 'row',
    alignItems: 'baseline',
  },
  distanceValue: {
    color: '#FFFFFF',
    fontSize: 64,
    fontWeight: '700',
    lineHeight: 70,
    letterSpacing: -1,
    fontVariant: ['tabular-nums'],
  },
  distanceUnit: {
    color: '#9FB3D8',
    fontSize: 22,
    fontWeight: '500',
    marginLeft: 6,
  },
  metaRow: {
    flexDirection: 'row',
    alignItems: 'center',
    marginTop: 4,
    gap: 18,
  },
  metaItem: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
  },
  metaText: {
    color: '#CBD8EE',
    fontSize: 15,
    fontWeight: '500',
    fontVariant: ['tabular-nums'],
  },
});

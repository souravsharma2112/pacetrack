import React from 'react';
import {
  ActivityIndicator,
  StyleSheet,
  Text,
  TouchableOpacity,
  View,
} from 'react-native';
import LinearGradient from 'react-native-linear-gradient';
import Icon from 'react-native-vector-icons/MaterialCommunityIcons';

export interface WorkoutDashboardProps {
  statusText: string;
  hasActiveSession: boolean;
  isTracking: boolean;
  isPaused: boolean;
  saving: boolean;
  distanceKm: number;
  duration: string;
  speedOrPaceLabel: string;
  speedOrPaceValue: string;
  elevationGainMeters: number;
  maxSpeed: number;
  calories: number;
  gpsPointsCount: number;
  hasSavedWorkout?: boolean;
  error?: string | null;
  onStart: () => void;
  onPause: () => void;
  onResume: () => void;
  onStopAndSave: () => void;
  onDiscard: () => void;
  onCaptureMoment?: () => void;
}

const WorkoutDashboard: React.FC<WorkoutDashboardProps> = ({
  statusText,
  hasActiveSession,
  isTracking,
  isPaused,
  saving,
  distanceKm,
  duration,
  speedOrPaceLabel,
  speedOrPaceValue,
  elevationGainMeters,
  maxSpeed,
  calories,
  gpsPointsCount,
  hasSavedWorkout = false,
  error,
  onStart,
  onPause,
  onResume,
  onStopAndSave,
  onDiscard,
  onCaptureMoment,
}) => {
  const statusDotColor = hasActiveSession
    ? isPaused
      ? '#FACC15'
      : '#00E676'
    : '#48B8FF';

  return (
    <View style={styles.container}>
      <View style={styles.handleBar} />

      {/* Header Row */}
      <View style={styles.headerRow}>
        <View style={styles.statusGroup}>
          <View
            style={[styles.statusDot, { backgroundColor: statusDotColor }]}
          />
          <Text style={styles.statusText} numberOfLines={1}>
            {statusText}
          </Text>
        </View>

        <View style={styles.headerBadges}>
          <View style={styles.gpsBadge}>
            <Icon name="crosshairs-gps" size={12} color="#7CC4FF" />
            <Text style={styles.gpsBadgeText}>{gpsPointsCount} pts</Text>
          </View>

          {hasActiveSession ? (
            <TouchableOpacity
              activeOpacity={0.8}
              onPress={onDiscard}
              style={styles.discardChip}
            >
              <Icon name="trash-can-outline" size={14} color="#FCA5A5" />
              <Text style={styles.discardText}>Discard</Text>
            </TouchableOpacity>
          ) : null}
        </View>
      </View>

      {/* Primary Metrics Grid */}
      <View style={styles.primaryGrid}>
        <View style={styles.primaryCard}>
          <View style={styles.metricLabelRow}>
            <Icon name="map-marker-distance" size={13} color="#48B8FF" />
            <Text style={styles.primaryLabel}>DISTANCE</Text>
          </View>
          <Text
            style={styles.primaryValue}
            numberOfLines={1}
            adjustsFontSizeToFit
          >
            {distanceKm.toFixed(2)}
            <Text style={styles.unitText}> km</Text>
          </Text>
        </View>

        <View style={styles.primaryCard}>
          <View style={styles.metricLabelRow}>
            <Icon name="timer-outline" size={13} color="#54E0B5" />
            <Text style={styles.primaryLabel}>DURATION</Text>
          </View>
          <Text
            style={styles.primaryValue}
            numberOfLines={1}
            adjustsFontSizeToFit
          >
            {duration}
          </Text>
        </View>

        <View style={styles.primaryCard}>
          <View style={styles.metricLabelRow}>
            <Icon name="speedometer" size={13} color="#A78BFA" />
            <Text style={styles.primaryLabel} numberOfLines={1}>
              {speedOrPaceLabel}
            </Text>
          </View>
          <Text
            style={styles.primaryValue}
            numberOfLines={1}
            adjustsFontSizeToFit
          >
            {speedOrPaceValue}
          </Text>
        </View>
      </View>

      {/* Secondary Metrics Strip */}
      <View style={styles.secondaryStrip}>
        <View style={styles.secondaryItem}>
          <View style={styles.secondaryLabelRow}>
            <Icon name="terrain" size={13} color="#34D399" />
            <Text style={styles.secondaryLabel}>ELEVATION</Text>
          </View>
          <Text style={styles.secondaryValue}>
            {elevationGainMeters > 0 ? `+${elevationGainMeters} m` : '0 m'}
          </Text>
        </View>

        <View style={styles.divider} />

        <View style={styles.secondaryItem}>
          <View style={styles.secondaryLabelRow}>
            <Icon name="flash" size={13} color="#FBBF24" />
            <Text style={styles.secondaryLabel}>MAX SPEED</Text>
          </View>
          <Text style={styles.secondaryValue}>{maxSpeed.toFixed(1)} km/h</Text>
        </View>

        <View style={styles.divider} />

        <View style={styles.secondaryItem}>
          <View style={styles.secondaryLabelRow}>
            <Icon name="fire" size={13} color="#FB7185" />
            <Text style={styles.secondaryLabel}>CALORIES</Text>
          </View>
          <Text style={styles.secondaryValue}>{calories} kcal</Text>
        </View>
      </View>

      {/* Error Banner */}
      {error ? (
        <View style={styles.errorBox}>
          <Icon name="alert-circle-outline" size={15} color="#FCA5A5" />
          <Text style={styles.errorText}>{error}</Text>
        </View>
      ) : null}

      {/* Action Controls */}
      {hasActiveSession ? (
        <View style={styles.buttonRow}>
          <TouchableOpacity
            activeOpacity={0.85}
            onPress={isPaused ? onResume : onPause}
            style={[
              styles.secondaryActionButton,
              isPaused ? styles.resumeButton : styles.pauseButton,
            ]}
          >
            <Icon
              name={isPaused ? 'play' : 'pause'}
              size={18}
              color={isPaused ? '#6EE7B7' : '#FDE68A'}
            />
            <Text
              style={[
                styles.secondaryActionText,
                isPaused ? styles.resumeText : styles.pauseText,
              ]}
            >
              {isPaused ? 'Resume' : isTracking ? 'Pause' : 'Resume'}
            </Text>
          </TouchableOpacity>

          <TouchableOpacity
            activeOpacity={0.85}
            onPress={onStopAndSave}
            disabled={saving}
            style={[styles.primaryActionWrapper, saving && styles.disabledBtn]}
          >
            <LinearGradient
              colors={['#EF4444', '#DC2626', '#B91C1C']}
              start={{ x: 0, y: 0 }}
              end={{ x: 1, y: 1 }}
              style={styles.gradientButton}
            >
              {saving ? (
                <ActivityIndicator size="small" color="#FFFFFF" />
              ) : (
                <Icon name="stop-circle-outline" size={18} color="#FFFFFF" />
              )}
              <Text style={styles.gradientButtonText}>
                {saving ? 'Saving...' : 'Stop & Save'}
              </Text>
            </LinearGradient>
          </TouchableOpacity>
        </View>
      ) : hasSavedWorkout && onCaptureMoment ? (
        <View style={styles.buttonRow}>
          <TouchableOpacity
            activeOpacity={0.85}
            onPress={onCaptureMoment}
            style={[styles.secondaryActionButton, styles.momentButton]}
          >
            <Icon name="camera-outline" size={18} color="#7CC4FF" />
            <Text style={[styles.secondaryActionText, styles.momentText]}>
              Capture Moment
            </Text>
          </TouchableOpacity>

          <TouchableOpacity
            activeOpacity={0.85}
            onPress={onStart}
            style={styles.primaryActionWrapper}
          >
            <LinearGradient
              colors={['#5B8CFF', '#3563E9', '#2146C7']}
              start={{ x: 0, y: 0 }}
              end={{ x: 1, y: 1 }}
              style={styles.gradientButton}
            >
              <Icon name="play-circle-outline" size={18} color="#FFFFFF" />
              <Text style={styles.gradientButtonText}>New Workout</Text>
            </LinearGradient>
          </TouchableOpacity>
        </View>
      ) : (
        <TouchableOpacity
          activeOpacity={0.85}
          onPress={onStart}
          style={styles.fullWidthAction}
        >
          <LinearGradient
            colors={['#5B8CFF', '#3563E9', '#2146C7']}
            start={{ x: 0, y: 0 }}
            end={{ x: 1, y: 1 }}
            style={styles.gradientButton}
          >
            <Icon name="play-circle-outline" size={20} color="#FFFFFF" />
            <Text style={styles.gradientButtonText}>Start New Workout</Text>
          </LinearGradient>
        </TouchableOpacity>
      )}
    </View>
  );
};

const styles = StyleSheet.create({
  container: {
    position: 'absolute',
    bottom: 16,
    left: 14,
    right: 14,
    backgroundColor: 'rgba(13, 19, 34, 0.94)',
    borderRadius: 24,
    borderWidth: 1,
    borderColor: 'rgba(255, 255, 255, 0.1)',
    paddingHorizontal: 16,
    paddingTop: 10,
    paddingBottom: 16,
    gap: 12,
    elevation: 14,
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 10 },
    shadowOpacity: 0.45,
    shadowRadius: 18,
  },
  handleBar: {
    width: 38,
    height: 4,
    borderRadius: 2,
    backgroundColor: 'rgba(148, 163, 184, 0.35)',
    alignSelf: 'center',
    marginBottom: 2,
  },
  headerRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    gap: 8,
  },
  statusGroup: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
    flex: 1,
  },
  statusDot: {
    width: 9,
    height: 9,
    borderRadius: 5,
  },
  statusText: {
    color: '#F8FAFC',
    fontSize: 14,
    fontWeight: '700',
    flex: 1,
  },
  headerBadges: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
  },
  gpsBadge: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 4,
    backgroundColor: 'rgba(30, 136, 229, 0.14)',
    borderWidth: 1,
    borderColor: 'rgba(72, 184, 255, 0.28)',
    paddingHorizontal: 8,
    paddingVertical: 4,
    borderRadius: 999,
  },
  gpsBadgeText: {
    color: '#BAE6FD',
    fontSize: 11,
    fontWeight: '600',
    fontVariant: ['tabular-nums'],
  },
  discardChip: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 4,
    backgroundColor: 'rgba(255, 59, 48, 0.14)',
    borderWidth: 1,
    borderColor: 'rgba(255, 59, 48, 0.35)',
    paddingHorizontal: 9,
    paddingVertical: 4,
    borderRadius: 999,
  },
  discardText: {
    color: '#FCA5A5',
    fontSize: 11,
    fontWeight: '700',
  },
  primaryGrid: {
    flexDirection: 'row',
    gap: 8,
  },
  primaryCard: {
    flex: 1,
    backgroundColor: '#151F33',
    borderRadius: 15,
    borderWidth: 1,
    borderColor: 'rgba(255, 255, 255, 0.06)',
    paddingVertical: 10,
    paddingHorizontal: 10,
    gap: 5,
  },
  metricLabelRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 4,
  },
  primaryLabel: {
    color: '#8E9BAE',
    fontSize: 10,
    fontWeight: '700',
    letterSpacing: 0.4,
    flexShrink: 1,
  },
  primaryValue: {
    color: '#FFFFFF',
    fontSize: 17,
    fontWeight: '800',
    fontVariant: ['tabular-nums'],
  },
  unitText: {
    fontSize: 12,
    fontWeight: '600',
    color: '#9FB3D8',
  },
  secondaryStrip: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: 'rgba(23, 31, 46, 0.85)',
    borderRadius: 14,
    borderWidth: 1,
    borderColor: 'rgba(255, 255, 255, 0.05)',
    paddingVertical: 10,
    paddingHorizontal: 8,
  },
  secondaryItem: {
    flex: 1,
    alignItems: 'center',
    gap: 3,
  },
  secondaryLabelRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 4,
  },
  secondaryLabel: {
    color: '#8E9BAF',
    fontSize: 9,
    fontWeight: '700',
    letterSpacing: 0.4,
  },
  secondaryValue: {
    color: '#E2E8F0',
    fontSize: 13,
    fontWeight: '700',
    fontVariant: ['tabular-nums'],
  },
  divider: {
    width: 1,
    height: 24,
    backgroundColor: 'rgba(255, 255, 255, 0.08)',
  },
  errorBox: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
    backgroundColor: 'rgba(220, 38, 38, 0.16)',
    borderWidth: 1,
    borderColor: 'rgba(248, 113, 113, 0.35)',
    borderRadius: 12,
    paddingHorizontal: 12,
    paddingVertical: 8,
  },
  errorText: {
    color: '#FCA5A5',
    fontSize: 12,
    fontWeight: '500',
    flex: 1,
  },
  buttonRow: {
    flexDirection: 'row',
    gap: 10,
  },
  secondaryActionButton: {
    flex: 1,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 7,
    minHeight: 48,
    borderRadius: 15,
    borderWidth: 1,
  },
  pauseButton: {
    backgroundColor: 'rgba(217, 119, 6, 0.18)',
    borderColor: 'rgba(251, 191, 36, 0.4)',
  },
  resumeButton: {
    backgroundColor: 'rgba(22, 163, 74, 0.18)',
    borderColor: 'rgba(74, 222, 128, 0.4)',
  },
  secondaryActionText: {
    fontSize: 14,
    fontWeight: '700',
  },
  pauseText: {
    color: '#FDE68A',
  },
  resumeText: {
    color: '#6EE7B7',
  },
  momentButton: {
    backgroundColor: 'rgba(30, 136, 229, 0.16)',
    borderColor: 'rgba(72, 184, 255, 0.4)',
  },
  momentText: {
    color: '#7CC4FF',
  },
  primaryActionWrapper: {
    flex: 1,
    borderRadius: 15,
    overflow: 'hidden',
  },
  fullWidthAction: {
    width: '100%',
    borderRadius: 15,
    overflow: 'hidden',
  },
  gradientButton: {
    minHeight: 48,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 8,
    paddingHorizontal: 16,
  },
  gradientButtonText: {
    color: '#FFFFFF',
    fontSize: 15,
    fontWeight: '700',
  },
  disabledBtn: {
    opacity: 0.65,
  },
});

export default WorkoutDashboard;

import React, { useEffect } from 'react';
import { StyleSheet, Text, TouchableOpacity, View } from 'react-native';
import { Logo } from '@/components/ui';
import MapSection from './_component/MapSection';
import { RouteProp, useNavigation, useRoute } from '@react-navigation/native';
import { RootStackParamList } from '@/navigation/RootStack';
import { useWorkouts, useWorkoutTracker } from '@/hooks';
import Ionicons from 'react-native-vector-icons/Ionicons';

const ActivityScreen = () => {
  const navigation = useNavigation();
  const route = useRoute<RouteProp<RootStackParamList, 'Activity'>>();
  const { setSelectedWorkout } = useWorkouts();
  const { hasActiveSession, isPaused } = useWorkoutTracker();
  const workoutId = route.params?.workoutId;

  useEffect(() => {
    if (workoutId) {
      setSelectedWorkout(workoutId);
    }
  }, [workoutId, setSelectedWorkout]);

  const badgeLabel = hasActiveSession
    ? isPaused
      ? 'PAUSED'
      : 'LIVE GPS'
    : 'OFFLINE READY';

  return (
    <View style={styles.screen}>
      {/* Floating Modern Glassmorphic Header */}
      <View style={styles.headerFixed}>
        <View style={styles.headerBar}>
          <TouchableOpacity
            activeOpacity={0.8}
            onPress={() => navigation.goBack()}
            style={styles.backButton}
          >
            <Ionicons name="chevron-back" size={20} color="#F8FAFC" />
          </TouchableOpacity>

          <Logo compact />

          <View
            style={[
              styles.statusPill,
              hasActiveSession
                ? isPaused
                  ? styles.statusPillPaused
                  : styles.statusPillLive
                : styles.statusPillReady,
            ]}
          >
            <View
              style={[
                styles.statusDot,
                hasActiveSession
                  ? isPaused
                    ? styles.dotPaused
                    : styles.dotLive
                  : styles.dotReady,
              ]}
            />
            <Text style={styles.statusText}>{badgeLabel}</Text>
          </View>
        </View>
      </View>

      {/* Background Content */}
      <View style={styles.container}>
        <MapSection />
      </View>
    </View>
  );
};

export default ActivityScreen;

const styles = StyleSheet.create({
  screen: {
    flex: 1,
  },

  headerFixed: {
    position: 'absolute',
    top: 12,
    left: 14,
    right: 14,
    zIndex: 999,
  },

  headerBar: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    backgroundColor: 'rgba(13, 19, 34, 0.9)',
    borderRadius: 20,
    borderWidth: 1,
    borderColor: 'rgba(255, 255, 255, 0.12)',
    paddingHorizontal: 10,
    paddingVertical: 8,
    elevation: 10,
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 6 },
    shadowOpacity: 0.35,
    shadowRadius: 12,
  },

  backButton: {
    width: 36,
    height: 36,
    borderRadius: 12,
    backgroundColor: '#182238',
    borderWidth: 1,
    borderColor: 'rgba(255, 255, 255, 0.1)',
    alignItems: 'center',
    justifyContent: 'center',
  },

  statusPill: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 5,
    paddingHorizontal: 10,
    paddingVertical: 6,
    borderRadius: 999,
    borderWidth: 1,
  },

  statusPillLive: {
    backgroundColor: 'rgba(0, 230, 118, 0.14)',
    borderColor: 'rgba(0, 230, 118, 0.4)',
  },

  statusPillPaused: {
    backgroundColor: 'rgba(250, 204, 21, 0.14)',
    borderColor: 'rgba(250, 204, 21, 0.4)',
  },

  statusPillReady: {
    backgroundColor: 'rgba(72, 184, 255, 0.14)',
    borderColor: 'rgba(72, 184, 255, 0.32)',
  },

  statusDot: {
    width: 7,
    height: 7,
    borderRadius: 4,
  },

  dotLive: {
    backgroundColor: '#00E676',
  },

  dotPaused: {
    backgroundColor: '#FACC15',
  },

  dotReady: {
    backgroundColor: '#48B8FF',
  },

  statusText: {
    color: '#F8FAFC',
    fontSize: 10,
    fontWeight: '700',
    letterSpacing: 0.5,
  },

  container: {
    flex: 1,
  },
});

/* eslint-disable react-native/no-inline-styles */
import HomeHeader from '@/components/header/HomeHeader';
import GreetingHeader from '@/components/ui/GreetingHeader';
import {
  RefreshControl,
  ScrollView,
  StyleSheet,
  Text,
  TouchableOpacity,
  View,
} from 'react-native';
import { SquareBlobCard } from './_components';
import { ShareYourActivitySection } from './_components/ShareYourActivitySection';
import { ActivitySlideItem } from '@/components/card/ActivitySlideCard';
import React, { useCallback, useMemo, useState } from 'react';
import StatsSection from '@/components/common/StatsSection';
import {
  useModal,
  useStats,
  useUserProfile,
  useWorkouts,
  useWorkoutTracker,
} from '@/hooks';
import { formatDistanceKm, formatDurationCard } from '@/utils/formatters';
import { useNavigation } from '@react-navigation/native';
import { NativeStackNavigationProp } from '@react-navigation/native-stack';
import { RootStackParamList } from '@/navigation/RootStack';

const HomeScreen = () => {
  const navigation =
    useNavigation<NativeStackNavigationProp<RootStackParamList>>();
  const { name, subtitle } = useUserProfile();
  const { selectedPeriod, formattedStats, changePeriod, refreshStats } =
    useStats();
  const {
    workouts,
    refreshWorkouts,
    setSelectedWorkout,
    discardRecoverableWorkout,
  } = useWorkouts();
  const { recoverableWorkout, resumeRecoverableWorkout } = useWorkoutTracker();
  const { showModal } = useModal();
  const [refreshing, setRefreshing] = useState(false);

  const activitySlides: ActivitySlideItem[] = useMemo(() => {
    if (workouts.length > 0) {
      return workouts.slice(0, 5).map(workout => ({
        id: workout.id,
        image: workout.momentImageUri
          ? { uri: workout.momentImageUri }
          : require('../../assets/icons/map_bg.png'),
        label: `${formatDistanceKm(workout.distanceMeters)} km · ${workout.title} (${formatDurationCard(workout.durationSec)})`,
      }));
    }

    return [
      {
        id: 'track-share-inspire',
        image: require('../../assets/icons/map_bg.png'),
        label: 'Track · Share · Inspire',
      },
      {
        id: 'morning-run',
        image: require('../../assets/icons/map_bg.png'),
        label: 'Start Your First Run',
      },
      {
        id: 'route-snap',
        image: require('../../assets/icons/map_bg.png'),
        label: 'Offline GPS Ready',
      },
    ];
  }, [workouts]);

  const handleRefresh = useCallback(async () => {
    setRefreshing(true);
    try {
      await Promise.all([refreshWorkouts(), refreshStats()]);
    } finally {
      setRefreshing(false);
    }
  }, [refreshStats, refreshWorkouts]);

  const handleCameraPress = () => {
    if (workouts.length > 0) {
      navigation.navigate('CaptureMoment', { workoutId: workouts[0].id });
      return;
    }
    showModal({
      title: 'No Activity Yet',
      message: 'Complete a run first to capture a moment with your route and stats.',
      variant: 'info',
      buttons: [{ label: 'Got It', variant: 'primary' }],
    });
  };

  const handleSlidePress = (item: ActivitySlideItem) => {
    const matched = workouts.find(w => w.id === item.id);
    if (matched) {
      setSelectedWorkout(matched.id);
      navigation.navigate('Activity', { workoutId: matched.id });
      return;
    }
    navigation.navigate('Activity');
  };

  const handleResumeRecovered = async () => {
    if (!recoverableWorkout) return;
    await resumeRecoverableWorkout(recoverableWorkout);
    navigation.navigate('Activity');
  };

  const handleDiscardRecovered = async () => {
    if (!recoverableWorkout) return;
    await discardRecoverableWorkout(recoverableWorkout.id);
  };

  return (
    <View style={styles.container}>
      <HomeHeader />
      <ScrollView
        showsVerticalScrollIndicator={false}
        contentContainerStyle={{ paddingBottom: 100 }}
        refreshControl={
          <RefreshControl
            refreshing={refreshing}
            onRefresh={handleRefresh}
            tintColor="#48B8FF"
          />
        }
      >
        <GreetingHeader
          name={name}
          subtitle={subtitle}
          avatar={require('../../assets/image/avatar.png')}
        />

        {recoverableWorkout ? (
          <View style={styles.recoveryBanner}>
            <View style={styles.recoveryInfo}>
              <Text style={styles.recoveryTitle}>
                Unfinished {recoverableWorkout.title} found
              </Text>
              <Text style={styles.recoveryMeta}>
                {formatDistanceKm(recoverableWorkout.distanceMeters)} km ·{' '}
                {formatDurationCard(recoverableWorkout.durationSec)} saved offline
              </Text>
            </View>
            <View style={styles.recoveryActions}>
              <TouchableOpacity
                style={styles.recoveryDiscardBtn}
                onPress={handleDiscardRecovered}
              >
                <Text style={styles.recoveryDiscardText}>Discard</Text>
              </TouchableOpacity>
              <TouchableOpacity
                style={styles.recoveryResumeBtn}
                onPress={handleResumeRecovered}
              >
                <Text style={styles.recoveryResumeText}>Resume</Text>
              </TouchableOpacity>
            </View>
          </View>
        ) : null}

        <SquareBlobCard />

        <StatsSection
          title="Your Stats"
          stats={formattedStats}
          selectedPeriod={selectedPeriod}
          onSelectPeriod={changePeriod}
        />

        <ShareYourActivitySection
          items={activitySlides}
          onCameraPress={handleCameraPress}
          onSlidePress={handleSlidePress}
        />
      </ScrollView>
    </View>
  );
};

export default HomeScreen;

const styles = StyleSheet.create({
  container: {
    flex: 1,
  },
  recoveryBanner: {
    marginHorizontal: 16,
    marginBottom: 12,
    padding: 12,
    borderRadius: 14,
    backgroundColor: '#132238',
    borderWidth: 1,
    borderColor: '#1E88E5',
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    gap: 10,
  },
  recoveryInfo: {
    flex: 1,
  },
  recoveryTitle: {
    color: '#F8FAFC',
    fontSize: 13,
    fontWeight: '700',
  },
  recoveryMeta: {
    color: '#9FB3D8',
    fontSize: 11,
    marginTop: 2,
  },
  recoveryActions: {
    flexDirection: 'row',
    gap: 8,
  },
  recoveryDiscardBtn: {
    paddingHorizontal: 10,
    paddingVertical: 6,
    borderRadius: 8,
    backgroundColor: 'rgba(255, 59, 48, 0.16)',
  },
  recoveryDiscardText: {
    color: '#FCA5A5',
    fontSize: 12,
    fontWeight: '600',
  },
  recoveryResumeBtn: {
    paddingHorizontal: 12,
    paddingVertical: 6,
    borderRadius: 8,
    backgroundColor: '#1E88E5',
  },
  recoveryResumeText: {
    color: '#FFFFFF',
    fontSize: 12,
    fontWeight: '700',
  },
});

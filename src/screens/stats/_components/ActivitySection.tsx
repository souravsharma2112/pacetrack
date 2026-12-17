/* eslint-disable react/no-unstable-nested-components */
import {
  FlatList,
  RefreshControl,
  StyleSheet,
  Text,
  TouchableOpacity,
  View,
} from 'react-native';
import React, { useCallback, useState } from 'react';
import ActivityCard from '@/components/card/ActivityCard';
import SectionWrapper from '@/components/common/SectionWrapper';
import { useNavigation } from '@react-navigation/native';
import { NativeStackNavigationProp } from '@react-navigation/native-stack';
import { RootStackParamList } from '@/navigation/RootStack';
import { useModal, useWorkouts } from '@/hooks';
import { Workout } from '@/types/workout';
import {
  formatActivityDate,
  formatDistanceKm,
  formatDurationCard,
  formatPace,
} from '@/utils/formatters';

const ActivitySection = () => {
  const navigation =
    useNavigation<NativeStackNavigationProp<RootStackParamList>>();
  const { workouts, refreshWorkouts, setSelectedWorkout, deleteWorkout } =
    useWorkouts();
  const { showModal } = useModal();
  const [refreshing, setRefreshing] = useState(false);

  const handleRefresh = useCallback(async () => {
    setRefreshing(true);
    try {
      await refreshWorkouts();
    } finally {
      setRefreshing(false);
    }
  }, [refreshWorkouts]);

  const handleSelectWorkout = (workout: Workout) => {
    setSelectedWorkout(workout.id);
    navigation.navigate('Activity', { workoutId: workout.id });
  };

  const handleCaptureMoment = (workout: Workout) => {
    navigation.navigate('CaptureMoment', { workoutId: workout.id });
  };

  const handleDeletePrompt = (workout: Workout) => {
    showModal({
      title: 'Delete Activity',
      message: `Remove "${workout.title}" (${formatDistanceKm(workout.distanceMeters)} km) from offline storage?`,
      variant: 'danger',
      buttons: [
        { label: 'Cancel', variant: 'secondary' },
        {
          label: 'Delete',
          variant: 'danger',
          onPress: () => {
            deleteWorkout(workout.id).catch(err => {
              showModal({
                title: 'Delete Failed',
                message: err?.message || 'Unable to delete workout',
                variant: 'danger',
                buttons: [{ label: 'OK', variant: 'primary' }],
              });
            });
          },
        },
      ],
    });
  };

  return (
    <SectionWrapper title="Recent Activities" style={styles.wrapper}>
      <FlatList
        style={styles.flatList}
        showsVerticalScrollIndicator={false}
        data={workouts}
        renderItem={({ item }) => (
          <ActivityCard
            date={formatActivityDate(item.startedAt)}
            activity={item.title}
            distance={`${formatDistanceKm(item.distanceMeters)} km`}
            duration={formatDurationCard(item.durationSec)}
            pace={formatPace(item.avgPaceSecPerKm, true)}
            routePoints={item.routePoints}
            hasMoment={Boolean(item.momentImageUri)}
            onPress={() => handleSelectWorkout(item)}
            onLongPress={() => handleDeletePrompt(item)}
            onCaptureMomentPress={() => handleCaptureMoment(item)}
          />
        )}
        keyExtractor={item => item.id}
        contentContainerStyle={styles.listContent}
        ItemSeparatorComponent={() => <View style={styles.separator} />}
        refreshControl={
          <RefreshControl
            refreshing={refreshing}
            onRefresh={handleRefresh}
            tintColor="#48B8FF"
          />
        }
        ListEmptyComponent={
          <View style={styles.emptyCard}>
            <Text style={styles.emptyTitle}>No workouts yet</Text>
            <Text style={styles.emptySubtitle}>
              Your runs and GPS routes are stored offline in SQLite. Start a
              workout to see your stats and route history here.
            </Text>
            <TouchableOpacity
              style={styles.startButton}
              onPress={() => navigation.navigate('Activity')}
            >
              <Text style={styles.startButtonText}>Go to Activity Map</Text>
            </TouchableOpacity>
          </View>
        }
        scrollEnabled={true}
      />
    </SectionWrapper>
  );
};

const styles = StyleSheet.create({
  wrapper: {
    flex: 1,
  },

  flatList: {
    flex: 1,
  },

  listContent: {
    paddingTop: 12,
    paddingBottom: 110,
  },

  separator: {
    height: 12,
  },

  emptyCard: {
    backgroundColor: '#161B2E',
    borderRadius: 16,
    borderWidth: 1,
    borderColor: 'rgba(255, 255, 255, 0.08)',
    padding: 20,
    alignItems: 'center',
    gap: 10,
    marginTop: 8,
  },

  emptyTitle: {
    color: '#F8FAFC',
    fontSize: 16,
    fontWeight: '700',
  },

  emptySubtitle: {
    color: '#94A3B8',
    fontSize: 13,
    textAlign: 'center',
    lineHeight: 19,
  },

  startButton: {
    marginTop: 6,
    backgroundColor: '#1E88E5',
    paddingHorizontal: 16,
    paddingVertical: 10,
    borderRadius: 12,
  },

  startButtonText: {
    color: '#FFFFFF',
    fontSize: 13,
    fontWeight: '700',
  },
});

export default ActivitySection;

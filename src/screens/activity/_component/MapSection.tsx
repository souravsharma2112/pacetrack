import React, { useRef, useEffect, useMemo, useState } from 'react';
import { View, Text, StyleSheet, TouchableOpacity } from 'react-native';
import MapView, {
  PROVIDER_GOOGLE,
  Marker,
  Polyline,
} from 'react-native-maps';
import Svg, { Path } from 'react-native-svg';
import Ionicons from 'react-native-vector-icons/Ionicons';
import { useNavigation } from '@react-navigation/native';
import { NativeStackNavigationProp } from '@react-navigation/native-stack';
import { RootStackParamList } from '@/navigation/RootStack';
import { useModal, useWorkouts, useWorkoutTracker } from '@/hooks';
import { Coordinate } from '@/types/workout';
import {
  calculateElevationGain,
  formatActivityDate,
  formatDistanceKm,
  formatDurationClock,
  formatPace,
} from '@/utils/formatters';
import WorkoutDashboard from './WorkoutDashboard';

const calculateBearing = (from: Coordinate, to: Coordinate): number => {
  const toRad = (deg: number) => (deg * Math.PI) / 180;
  const toDeg = (rad: number) => (rad * 180) / Math.PI;

  const lat1 = toRad(from.latitude);
  const lat2 = toRad(to.latitude);
  const dLon = toRad(to.longitude - from.longitude);

  const y = Math.sin(dLon) * Math.cos(lat2);
  const x =
    Math.cos(lat1) * Math.sin(lat2) -
    Math.sin(lat1) * Math.cos(lat2) * Math.cos(dLon);

  return (toDeg(Math.atan2(y, x)) + 360) % 360;
};

// Custom Start Marker
const StartMarker = () => (
  <View style={styles.startMarker}>
    <View style={styles.startInner} />
  </View>
);

// Custom Finish Marker
const FinishMarker = () => (
  <View style={styles.finishMarker}>
    <Text style={styles.finishText}>FINISH</Text>
  </View>
);

// Live Runner Position Marker
const LiveRunnerMarker = () => (
  <View style={styles.liveOuter}>
    <View style={styles.liveInner} />
  </View>
);

// Direction Arrow
const DirectionArrow = () => (
  <View style={styles.arrowContainer}>
    <Svg width={18} height={18} viewBox="0 0 24 24">
      <Path
        d="M12 3 L21 21 L12 16 L3 21 Z"
        fill="#FFFFFF"
        stroke="#FC4C02"
        strokeWidth={1.5}
        strokeLinejoin="round"
      />
    </Svg>
  </View>
);

const MapSection = () => {
  const mapRef = useRef<MapView>(null);
  const navigation =
    useNavigation<NativeStackNavigationProp<RootStackParamList>>();

  const {
    hasActiveSession,
    routeCoordinates: liveRoute,
    currentLocation,
    distanceKm: liveDistanceKm,
    elapsedSec: liveElapsedSec,
    speed: liveSpeed,
    maxSpeed: liveMaxSpeed,
    calories: liveCalories,
    isTracking,
    isPaused,
    saving,
    error,
    startWorkout,
    pauseWorkout,
    resumeWorkout,
    stopAndSaveWorkout,
    discardWorkout,
  } = useWorkoutTracker();

  const { selectedWorkout } = useWorkouts();
  const { showModal } = useModal();
  const [isFollowingUser, setIsFollowingUser] = useState(true);

  const displayedRoute = useMemo(() => {
    if (hasActiveSession) {
      return liveRoute;
    }
    return selectedWorkout?.routePoints ?? [];
  }, [hasActiveSession, liveRoute, selectedWorkout]);

  const polylineCoordinates = useMemo<Coordinate[]>(() => {
    return displayedRoute.map(pt => ({
      latitude: pt.latitude,
      longitude: pt.longitude,
    }));
  }, [displayedRoute]);

  const startPoint = polylineCoordinates[0];
  const endPoint = polylineCoordinates[polylineCoordinates.length - 1];

  const liveCoordinate = useMemo<Coordinate | undefined>(() => {
    if (currentLocation) {
      return {
        latitude: currentLocation.latitude,
        longitude: currentLocation.longitude,
      };
    }
    return endPoint;
  }, [currentLocation, endPoint]);

  const arrowMarkers = useMemo(() => {
    const arrows: Array<{ coordinate: Coordinate; rotation: number }> = [];
    for (let i = 1; i < polylineCoordinates.length; i++) {
      if (i % 3 === 0) {
        arrows.push({
          coordinate: polylineCoordinates[i],
          rotation: calculateBearing(
            polylineCoordinates[i - 1],
            polylineCoordinates[i]
          ),
        });
      }
    }
    return arrows;
  }, [polylineCoordinates]);

  const lastFittedKeyRef = useRef<string | null>(null);
  const currentFitKey = hasActiveSession
    ? 'active-session'
    : selectedWorkout?.id ?? 'none';

  // Reset follow mode when starting a new active workout
  useEffect(() => {
    if (hasActiveSession) {
      setIsFollowingUser(true);
    }
  }, [hasActiveSession]);

  // Smoothly follow runner in real time while tracking
  useEffect(() => {
    if (!hasActiveSession || !isTracking || isPaused || !isFollowingUser) {
      return;
    }

    const target = liveCoordinate;
    if (!target) {
      return;
    }

    mapRef.current?.animateCamera(
      {
        center: {
          latitude: target.latitude,
          longitude: target.longitude,
        },
        zoom: 17,
      },
      { duration: 450 }
    );
  }, [
    hasActiveSession,
    isTracking,
    isPaused,
    isFollowingUser,
    liveCoordinate,
    polylineCoordinates.length,
  ]);

  // Fit entire saved route when viewing completed workout history
  useEffect(() => {
    if (hasActiveSession || polylineCoordinates.length < 2) {
      return;
    }

    if (lastFittedKeyRef.current === currentFitKey) {
      return;
    }

    mapRef.current?.fitToCoordinates(polylineCoordinates, {
      edgePadding: {
        top: 100,
        right: 60,
        bottom: 270,
        left: 60,
      },
      animated: true,
    });

    lastFittedKeyRef.current = currentFitKey;
  }, [hasActiveSession, polylineCoordinates, currentFitKey]);

  const handleStart = async () => {
    lastFittedKeyRef.current = null;
    setIsFollowingUser(true);
    await startWorkout('run');
  };

  const handleRecenter = () => {
    setIsFollowingUser(true);
    if (liveCoordinate) {
      mapRef.current?.animateCamera(
        {
          center: liveCoordinate,
          zoom: 17,
        },
        { duration: 400 }
      );
    }
  };

  const handleStopAndSave = async () => {
    const saved = await stopAndSaveWorkout();
    if (saved) {
      showModal({
        title: 'Workout Saved Offline',
        message: `${saved.title}: ${formatDistanceKm(saved.distanceMeters)} km in ${formatDurationClock(saved.durationSec)}`,
        variant: 'success',
        buttons: [
          { label: 'Done', variant: 'secondary' },
          {
            label: 'Capture Moment',
            variant: 'primary',
            onPress: () =>
              navigation.navigate('CaptureMoment', { workoutId: saved.id }),
          },
        ],
      });
    }
  };

  const handleCaptureMoment = () => {
    if (!selectedWorkout) return;
    navigation.navigate('CaptureMoment', { workoutId: selectedWorkout.id });
  };

  const handleDiscard = () => {
    showModal({
      title: 'Discard Workout',
      message: 'Are you sure you want to discard this active workout?',
      variant: 'warning',
      buttons: [
        { label: 'Keep Running', variant: 'secondary' },
        {
          label: 'Discard',
          variant: 'danger',
          onPress: () => {
            discardWorkout();
          },
        },
      ],
    });
  };

  const shownDistanceKm = hasActiveSession
    ? liveDistanceKm
    : (selectedWorkout?.distanceMeters ?? 0) / 1000;

  const shownDuration = hasActiveSession
    ? formatDurationClock(liveElapsedSec)
    : formatDurationClock(selectedWorkout?.durationSec ?? 0);

  const shownSpeedOrPaceLabel = hasActiveSession ? 'CURRENT SPEED' : 'AVG PACE';
  const shownSpeedOrPaceValue = hasActiveSession
    ? `${liveSpeed.toFixed(1)} km/h`
    : formatPace(selectedWorkout?.avgPaceSecPerKm ?? 0, true);

  const shownElevationGainMeters = useMemo(
    () => calculateElevationGain(displayedRoute),
    [displayedRoute]
  );

  const shownMaxSpeed = hasActiveSession
    ? liveMaxSpeed
    : selectedWorkout?.maxSpeedKmh ?? 0;

  const shownCalories = hasActiveSession
    ? liveCalories
    : selectedWorkout?.calories ?? 0;

  const statusText = hasActiveSession
    ? isPaused
      ? 'Workout Paused (Saved Locally)'
      : 'GPS Tracking Active'
    : selectedWorkout
    ? `${formatActivityDate(selectedWorkout.startedAt)} • ${selectedWorkout.title}`
    : 'Ready to Track Offline';

  const initialRegion = startPoint
    ? {
        latitude: startPoint.latitude,
        longitude: startPoint.longitude,
        latitudeDelta: 0.008,
        longitudeDelta: 0.008,
      }
    : {
        latitude: 23.292435,
        longitude: 85.258908,
        latitudeDelta: 0.015,
        longitudeDelta: 0.015,
      };

  return (
    <View style={styles.container}>
      <MapView
        ref={mapRef}
        provider={PROVIDER_GOOGLE}
        style={StyleSheet.absoluteFill}
        initialRegion={initialRegion}
        onPanDrag={() => {
          if (hasActiveSession && isFollowingUser) {
            setIsFollowingUser(false);
          }
        }}
      >
        {/* Outer Route Casing + Vibrant Inner Polyline */}
        {polylineCoordinates.length > 1 && (
          <>
            <Polyline
              coordinates={polylineCoordinates}
              strokeColor="#0F172A"
              strokeWidth={9}
              lineCap="round"
              lineJoin="round"
              geodesic
              zIndex={1}
            />
            <Polyline
              coordinates={polylineCoordinates}
              strokeColor="#FC4C02"
              strokeWidth={5}
              lineCap="round"
              lineJoin="round"
              geodesic
              zIndex={2}
            />
          </>
        )}

        {/* Start Marker */}
        {startPoint && (
          <Marker
            coordinate={startPoint}
            anchor={{ x: 0.5, y: 0.5 }}
            tracksViewChanges={false}
          >
            <StartMarker />
          </Marker>
        )}

        {/* Live Runner Position Marker */}
        {hasActiveSession && liveCoordinate && (
          <Marker
            coordinate={liveCoordinate}
            anchor={{ x: 0.5, y: 0.5 }}
            tracksViewChanges={false}
            zIndex={5}
          >
            <LiveRunnerMarker />
          </Marker>
        )}

        {/* Finish Marker */}
        {!hasActiveSession &&
          polylineCoordinates.length > 1 &&
          endPoint && (
            <Marker
              coordinate={endPoint}
              anchor={{ x: 0.5, y: 0.5 }}
              tracksViewChanges={false}
            >
              <FinishMarker />
            </Marker>
          )}

        {/* Direction Arrows */}
        {arrowMarkers.map((arrow, index) => (
          <Marker
            key={`arrow-${index}`}
            coordinate={arrow.coordinate}
            anchor={{ x: 0.5, y: 0.5 }}
            flat
            rotation={arrow.rotation}
            tracksViewChanges={false}
          >
            <DirectionArrow />
          </Marker>
        ))}
      </MapView>

      {/* Follow GPS Recenter Button */}
      {hasActiveSession && !isFollowingUser ? (
        <TouchableOpacity
          activeOpacity={0.85}
          onPress={handleRecenter}
          style={styles.recenterButton}
        >
          <Ionicons name="locate" size={16} color="#48B8FF" />
          <Text style={styles.recenterText}>Follow GPS</Text>
        </TouchableOpacity>
      ) : null}

      {/* Modern Workout Dashboard */}
      <WorkoutDashboard
        statusText={statusText}
        hasActiveSession={hasActiveSession}
        isTracking={isTracking}
        isPaused={isPaused}
        saving={saving}
        distanceKm={shownDistanceKm}
        duration={shownDuration}
        speedOrPaceLabel={shownSpeedOrPaceLabel}
        speedOrPaceValue={shownSpeedOrPaceValue}
        elevationGainMeters={shownElevationGainMeters}
        maxSpeed={shownMaxSpeed}
        calories={shownCalories}
        gpsPointsCount={polylineCoordinates.length}
        hasSavedWorkout={Boolean(selectedWorkout)}
        error={error}
        onStart={handleStart}
        onPause={pauseWorkout}
        onResume={resumeWorkout}
        onStopAndSave={handleStopAndSave}
        onDiscard={handleDiscard}
        onCaptureMoment={handleCaptureMoment}
      />
    </View>
  );
};

const styles = StyleSheet.create({
  container: {
    flex: 1,
  },

  startMarker: {
    width: 22,
    height: 22,
    borderRadius: 11,
    backgroundColor: '#FFFFFF',
    borderWidth: 4,
    borderColor: '#00E676',
    alignItems: 'center',
    justifyContent: 'center',
  },

  startInner: {
    width: 6,
    height: 6,
    borderRadius: 3,
    backgroundColor: '#00E676',
  },

  liveOuter: {
    width: 26,
    height: 26,
    borderRadius: 13,
    backgroundColor: 'rgba(37, 99, 235, 0.28)',
    borderWidth: 2,
    borderColor: '#FFFFFF',
    alignItems: 'center',
    justifyContent: 'center',
  },

  liveInner: {
    width: 12,
    height: 12,
    borderRadius: 6,
    backgroundColor: '#2563EB',
  },

  finishMarker: {
    backgroundColor: '#FC4C02',
    paddingHorizontal: 10,
    paddingVertical: 6,
    borderRadius: 7,
    borderWidth: 2,
    borderColor: '#FFFFFF',
  },

  finishText: {
    color: '#FFFFFF',
    fontSize: 10,
    fontWeight: '900',
  },

  arrowContainer: {
    width: 22,
    height: 22,
    borderRadius: 11,
    backgroundColor: '#FC4C02',
    justifyContent: 'center',
    alignItems: 'center',
    borderWidth: 1.5,
    borderColor: '#FFFFFF',
  },

  recenterButton: {
    position: 'absolute',
    top: 82,
    right: 16,
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
    backgroundColor: 'rgba(13, 19, 34, 0.92)',
    borderWidth: 1,
    borderColor: 'rgba(72, 184, 255, 0.45)',
    paddingHorizontal: 12,
    paddingVertical: 8,
    borderRadius: 999,
    elevation: 8,
  },

  recenterText: {
    color: '#F8FAFC',
    fontSize: 12,
    fontWeight: '700',
  },
});

export default MapSection;

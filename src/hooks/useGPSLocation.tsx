
import { useEffect, useRef, useState } from 'react';

import {
  NativeModules,
  NativeEventEmitter,
  PermissionsAndroid,
  Platform,
} from 'react-native';

const { GPSLocation } = NativeModules;

// GPS Location Interface
interface GPSLocationData {
  latitude: number;
  longitude: number;
  accuracy: number;
  altitude: number;
  speed: number;
  bearing: number;
  timestamp: number;
}

// Route Coordinate Interface
interface RouteCoordinate {
  latitude: number;
  longitude: number;
}

// Earth Radius
const EARTH_RADIUS = 6371000;

// GPS Accuracy Limit
const MAX_ACCURACY = 20;

// Calculate Distance using Haversine Formula
const calculateDistance = (
  lat1: number,
  lon1: number,
  lat2: number,
  lon2: number
): number => {
  const toRad = (value: number) => (value * Math.PI) / 180;

  const dLat = toRad(lat2 - lat1);
  const dLon = toRad(lon2 - lon1);

  const a =
    Math.sin(dLat / 2) ** 2 +
    Math.cos(toRad(lat1)) *
      Math.cos(toRad(lat2)) *
      Math.sin(dLon / 2) ** 2;

  const c = 2 * Math.atan2(Math.sqrt(a), Math.sqrt(1 - a));

  return EARTH_RADIUS * c;
};

export const useGPSLocation = () => {
  const [location, setLocation] = useState<GPSLocationData | null>(null);

  // Complete Route Coordinates
  const [routeCoordinates, setRouteCoordinates] = useState<
    RouteCoordinate[]
  >([]);

  // Total Distance in Meters
  const [distance, setDistance] = useState(0);

  // Current Speed in km/h
  const [speed, setSpeed] = useState(0);

  // Maximum Speed in km/h
  const [maxSpeed, setMaxSpeed] = useState(0);

  const [isTracking, setIsTracking] = useState(false);

  const [error, setError] = useState<string | null>(null);

  const subscription = useRef<{ remove: () => void } | null>(null);

  // Previous Valid GPS Coordinate
  const previousLocation = useRef<GPSLocationData | null>(null);

  // Workout Start Time
  const workoutStartTime = useRef<number | null>(null);

  // Create Native Event Emitter
  const gpsEmitter = useRef(
    GPSLocation ? new NativeEventEmitter(GPSLocation) : null
  );

  // Request Location Permission
  const requestPermission = async (): Promise<boolean> => {
    if (Platform.OS !== 'android') {
      setError('GPS tracking is currently supported only on Android');
      return false;
    }

    const result = await PermissionsAndroid.request(
      PermissionsAndroid.PERMISSIONS.ACCESS_FINE_LOCATION
    );

    return result === PermissionsAndroid.RESULTS.GRANTED;
  };

  // Start GPS Tracking
  const startTracking = async () => {
    try {
      setError(null);

      if (!GPSLocation || !gpsEmitter.current) {
        throw new Error('GPS native module is not available');
      }

      if (isTracking) return;

      const granted = await requestPermission();

      if (!granted) {
        setError('Location permission denied');
        return;
      }

      subscription.current?.remove();
      subscription.current = null;

      // Start Workout Timer
      workoutStartTime.current = Date.now();

      subscription.current = gpsEmitter.current.addListener(
        'GPSLocationUpdate',
        (...args: readonly Object[]) => {
          const data = args[0] as GPSLocationData;

          // Validate GPS Data
          if (
            !Number.isFinite(data.latitude) ||
            !Number.isFinite(data.longitude) ||
            !Number.isFinite(data.accuracy) ||
            data.latitude < -90 ||
            data.latitude > 90 ||
            data.longitude < -180 ||
            data.longitude > 180
          ) {
            return;
          }

          // Ignore inaccurate GPS points
          if (data.accuracy > MAX_ACCURACY) {
            return;
          }

          // Update Current Location
          setLocation(data);

          // Convert m/s to km/h
          const currentSpeed = Math.max(0, data.speed * 3.6);

          setSpeed(currentSpeed);

          setMaxSpeed(prev =>
            Math.max(prev, currentSpeed)
          );

          const newCoordinate = {
            latitude: data.latitude,
            longitude: data.longitude,
          };

          const previous = previousLocation.current;

          // First GPS Coordinate
          if (!previous) {
            previousLocation.current = data;

            setRouteCoordinates([newCoordinate]);

            return;
          }

          // Calculate Distance Between GPS Points
          const segmentDistance = calculateDistance(
            previous.latitude,
            previous.longitude,
            data.latitude,
            data.longitude
          );

          // Ignore duplicate or very small movements
          if (segmentDistance < 2) {
            return;
          }

          // Ignore unrealistic GPS jumps
          const timeDifference =
            (data.timestamp - previous.timestamp) / 1000;

          if (timeDifference <= 0) {
            return;
          }

          const segmentSpeed = segmentDistance / timeDifference;

          // Ignore unrealistic movement above 15 m/s (54 km/h)
          if (segmentSpeed > 15) {
            return;
          }

          // Update Total Distance
          setDistance(prev => prev + segmentDistance);

          // Update Route
          setRouteCoordinates(prev => [
            ...prev,
            newCoordinate,
          ]);

          // Save Previous Valid Location
          previousLocation.current = data;
        }
      );

      await GPSLocation.startTracking();

      setIsTracking(true);

    } catch (e: any) {
      subscription.current?.remove();
      subscription.current = null;

      setIsTracking(false);

      setError(e?.message || 'GPS tracking failed');
    }
  };

  // Stop GPS Tracking
  const stopTracking = async () => {
    try {
      if (GPSLocation) {
        await GPSLocation.stopTracking();
      }

      subscription.current?.remove();
      subscription.current = null;

      setIsTracking(false);

    } catch (e: any) {
      setError(e?.message || 'Unable to stop GPS');
    }
  };

  // Reset Workout Data
  const resetRoute = () => {
    setRouteCoordinates([]);
    setLocation(null);

    setDistance(0);
    setSpeed(0);
    setMaxSpeed(0);

    previousLocation.current = null;
    workoutStartTime.current = null;

    setError(null);
  };

  // Average Speed in km/h
  const averageSpeed =
    workoutStartTime.current && distance > 0
      ? (distance / 1000) /
        ((Date.now() - workoutStartTime.current) / 3600000)
      : 0;

  // Distance in Kilometers
  const distanceKm = distance / 1000;

  // Cleanup on Component Unmount
  useEffect(() => {
    return () => {
      subscription.current?.remove();
      subscription.current = null;

      if (GPSLocation) {
        GPSLocation.stopTracking().catch(() => {});
      }
    };
  }, []);

  return {
    location,
    routeCoordinates,

    // Distance
    distance,
    distanceKm,

    // Speed
    speed,
    maxSpeed,
    averageSpeed,

    isTracking,
    error,

    startTracking,
    stopTracking,
    resetRoute,
  };
};

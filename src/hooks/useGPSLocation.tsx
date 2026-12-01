
import { useEffect, useRef, useState } from 'react';

import {
  NativeModules,
  NativeEventEmitter,
  PermissionsAndroid,
  Platform,
} from 'react-native';

const { GPSLocation } = NativeModules;

interface GPSLocationData {
  latitude: number;
  longitude: number;
  accuracy: number;
  altitude: number;
  speed: number;
  bearing: number;
  timestamp: number;
}

export const useGPSLocation = () => {
  const [location, setLocation] = useState<GPSLocationData | null>(null);
  const [isTracking, setIsTracking] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const subscription = useRef<{ remove: () => void } | null>(null);

  // Create emitter only when native module exists
  const gpsEmitter = useRef(
    GPSLocation ? new NativeEventEmitter(GPSLocation) : null
  );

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

  const startTracking = async () => {
    try {
      setError(null);

      if (!GPSLocation || !gpsEmitter.current) {
        throw new Error('GPS native module is not available');
      }

      const granted = await requestPermission();

      if (!granted) {
        setError('Location permission denied');
        return;
      }

      // Prevent duplicate event listeners
      subscription.current?.remove();

      // Listen for native GPS events
      subscription.current = gpsEmitter.current.addListener(
        'GPSLocationUpdate',
        (...args: readonly Object[]) => {
          const data = args[0] as GPSLocationData;
          setLocation(data);
        }
      );

      // Start native GPS tracking
      await GPSLocation.startTracking();

      setIsTracking(true);
    } catch (e: any) {
      subscription.current?.remove();
      subscription.current = null;

      setIsTracking(false);
      setError(e?.message || 'GPS tracking failed');
    }
  };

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
    isTracking,
    error,
    startTracking,
    stopTracking,
  };
};

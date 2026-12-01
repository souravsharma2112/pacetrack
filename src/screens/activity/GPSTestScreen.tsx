
import { useGPSLocation } from '@/hooks/useGPSLocation';
import React from 'react';

import {
  View,
  Text,
  Button,
  StyleSheet,
} from 'react-native';


const GPSTestScreen = () => {

  const {
    location,
    isTracking,
    error,
    startTracking,
    stopTracking,
  } = useGPSLocation();

  return (

    <View style={styles.container}>

      <Text style={styles.title}>
        Native GPS Tracking
      </Text>

      <Text>
        Latitude: {location?.latitude ?? '--'}
      </Text>

      <Text>
        Longitude: {location?.longitude ?? '--'}
      </Text>

      <Text>
        Accuracy: {location?.accuracy ?? '--'} meters
      </Text>

      <Text>
        Speed: {location?.speed ?? '--'} m/s
      </Text>

      <Text>
        Bearing: {location?.bearing ?? '--'}°
      </Text>

      <Text>
        Status: {isTracking ? 'Tracking' : 'Stopped'}
      </Text>

      {error && (
        <Text style={{ color: 'red' }}>
          {error}
        </Text>
      )}

      <Button
        title="Start GPS"
        onPress={startTracking}
      />

      <Button
        title="Stop GPS"
        onPress={stopTracking}
      />

    </View>

  );

};

const styles = StyleSheet.create({

  container: {
    flex: 1,
    justifyContent: 'center',
    padding: 20,
    gap: 15,
  },

  title: {
    fontSize: 24,
    fontWeight: 'bold',
  },

});

export default GPSTestScreen;

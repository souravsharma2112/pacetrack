
import React, { useRef, useEffect } from 'react';

import {
  View,
  Text,
  StyleSheet,
} from 'react-native';

import MapView, {
  PROVIDER_GOOGLE,
  Marker,
  Polyline,
} from 'react-native-maps';

import Svg, {
  Path,
} from 'react-native-svg';

const routeCoordinates = [
  { latitude: 23.292435, longitude: 85.258908 },
  { latitude: 23.293000, longitude: 85.259500 },
  { latitude: 23.294000, longitude: 85.260500 },
  { latitude: 23.295000, longitude: 85.261500 },
  { latitude: 23.296000, longitude: 85.262000 },
  { latitude: 23.297000, longitude: 85.263000 },
  { latitude: 23.298000, longitude: 85.264000 },
  { latitude: 23.299000, longitude: 85.265000 },
  { latitude: 23.300000, longitude: 85.266000 },
  { latitude: 23.301000, longitude: 85.267000 },
  { latitude: 23.302000, longitude: 85.268000 },
  { latitude: 23.302500, longitude: 85.269000 },
  { latitude: 23.302000, longitude: 85.270000 },
  { latitude: 23.301000, longitude: 85.271000 },
  { latitude: 23.300000, longitude: 85.272000 },
  { latitude: 23.2994203, longitude: 85.272333 },
];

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

// Direction Arrow
const DirectionArrow = () => (
  <View style={styles.arrowContainer}>
    <Svg width={22} height={22} viewBox="0 0 24 24">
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

  const startPoint = routeCoordinates[0];

  const endPoint =
    routeCoordinates[routeCoordinates.length - 1];

  useEffect(() => {
    const timer = setTimeout(() => {
      mapRef.current?.fitToCoordinates(
        routeCoordinates,
        {
          edgePadding: {
            top: 80,
            right: 60,
            bottom: 80,
            left: 60,
          },
          animated: true,
        },
      );
    }, 500);

    return () => clearTimeout(timer);
  }, []);

  return (
    <View style={styles.container}>
      <MapView
        ref={mapRef}
        provider={PROVIDER_GOOGLE}
        style={StyleSheet.absoluteFill}
        initialRegion={{
          latitude: 23.2959,
          longitude: 85.2656,
          latitudeDelta: 0.015,
          longitudeDelta: 0.015,
        }}
      >
        {/* Route Line */}
        <Polyline
          coordinates={routeCoordinates}
          strokeColor="#FC4C02"
          strokeWidth={6}
          lineCap="round"
          lineJoin="round"
        />

        {/* Start */}
        <Marker
          coordinate={startPoint}
          anchor={{ x: 0.5, y: 0.5 }}
          tracksViewChanges={false}
        >
          <StartMarker />
        </Marker>

        {/* Finish */}
        <Marker
          coordinate={endPoint}
          anchor={{ x: 0.5, y: 0.5 }}
          tracksViewChanges={false}
        >
          <FinishMarker />
        </Marker>

        {/* Direction Arrows */}
        {routeCoordinates
          .filter((_, index) => index % 3 === 0 && index > 0)
          .map((coordinate, index) => (
            <Marker
              key={`arrow-${index}`}
              coordinate={coordinate}
              anchor={{ x: 0.5, y: 0.5 }}
              flat
              rotation={0}
              tracksViewChanges={false}
            >
              <DirectionArrow />
            </Marker>
          ))}
      </MapView>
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
    borderColor: '#FC4C02',
    alignItems: 'center',
    justifyContent: 'center',
  },

  startInner: {
    width: 6,
    height: 6,
    borderRadius: 3,
    backgroundColor: '#FC4C02',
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
    width: 26,
    height: 26,
    borderRadius: 13,
    backgroundColor: '#FC4C02',
    justifyContent: 'center',
    alignItems: 'center',
    borderWidth: 2,
    borderColor: '#FFFFFF',
  },
});

export default MapSection;

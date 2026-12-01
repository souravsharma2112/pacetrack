import React from 'react';
import { StyleSheet, View } from 'react-native';
import { Logo } from '@/components/ui';
// import MapSection from './_component/MapSection';
import GPSTestScreen from './GPSTestScreen';

const ActivityScreen = () => {
  return (
    <View style={styles.screen}>
      {/* Absolute Header */}
      <View style={styles.headerFixed}>
        <Logo />
      </View>

      {/* Background Content */}
      <View style={styles.container}>
        {/* <MapSection /> */}
        <GPSTestScreen />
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
    top: 10,
    left: 0,
    right: 0,
    zIndex: 999,
    paddingHorizontal: 16,
    paddingVertical: 8,
  },

  container: {
    flex: 1,
  },
});

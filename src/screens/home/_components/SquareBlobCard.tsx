import { RoundedButton } from '@/components/ui';
import SquareBlob from '@/components/ui/SquareBlob';
import React from 'react';
import { View, StyleSheet, Text } from 'react-native';
import Icon from 'react-native-vector-icons/Feather';
export default function SquareBlobCard() {
  return (
    <View style={styles.container}>
      <SquareBlob />
      <View style={styles.overlay}>
        <View style={styles.row}>
          <View>
            <Text style={styles.title}>Today's Run</Text>
          </View>
          <View style={styles.row2}>
            <View style={styles.containerStats}>
              <View style={styles.distanceRow}>
                <Text style={styles.distanceValue}>{"12"}</Text>
                <Text style={styles.distanceUnit}>km</Text>
              </View>

              <View style={styles.metaRow}>
                <View style={styles.metaItem}>
                  <Icon name="clock" size={16} color="#9FB3D8" />
                  <Text style={styles.metaText}>{"00:30:00"}</Text>
                </View>

                <View style={styles.metaItem}>
                  <Icon name="activity" size={16} color="#9FB3D8" />
                  <Text style={styles.metaText}>{"6.5 km/h"}</Text>
                </View>
              </View>
            </View>
            <View>
              <RoundedButton
                label="Start Workout"
                action={() => console.log('Button Pressed')}
              />
            </View>
          </View>
        </View>
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    // backgroundColor: 'red',
    height: 320,
    marginHorizontal: 16,
  },
  overlay: {
    position: 'absolute',
    top: 0,
    left: 0,
    right: 0,
    bottom: 0,
    width: '100%',
    height: '100%',
    zIndex: 1,
    color: '#F8FAFC',
  },
  row: {
    height: '100%',
    justifyContent: 'space-between',
    paddingHorizontal: 10,
    paddingVertical: 10,
    paddingBottom: 40,
  },
  row2: {
    height: '100%',
    justifyContent: 'flex-end',
    gap:40,
  },
  title: {
    color: '#F8FAFC',
    fontSize: 20,
    fontWeight: '700',
  },

  containerStats: {
    alignSelf: 'flex-start',
    gap: 8,
  },
  distanceRow: {
    flexDirection: 'row',
    alignItems: 'baseline',
  },
  distanceValue: {
    color: '#FFFFFF',
    fontSize: 80,
    fontWeight: '700',
    lineHeight: 60,
    letterSpacing: -1,
    fontVariant: ['tabular-nums'],
  },
  distanceUnit: {
    color: '#9FB3D8',
    fontSize: 22,
    fontWeight: '500',
    marginLeft: 6,
  },
  metaRow: {
    flexDirection: 'row',
    alignItems: 'center',
    marginTop: 12,
    gap: 18,
  },
  metaItem: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
  },
  metaText: {
    color: '#CBD8EE',
    fontSize: 15,
    fontWeight: '500',
    fontVariant: ['tabular-nums'],
  },


});
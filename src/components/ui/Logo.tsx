import { Image, StyleSheet, Text, View } from 'react-native';
import React from 'react';
import { COLOR } from '@/theme/color';
import { FONTS } from '@/theme/font';

interface LogoProps {
  compact?: boolean;
}

const Logo = ({ compact = false }: LogoProps) => {
  return (
    <View style={styles.flexRow}>
      <Image
        source={require('../../assets/icons/logo.png')}
        style={compact ? styles.logoCompact : styles.logo}
        resizeMode="contain"
      />
      <View style={styles.flexRow}>
        <Text style={compact ? styles.logoTextCompact : styles.logoText}>
          Pace
        </Text>
        <Text
          style={[
            compact ? styles.logoTextCompact : styles.logoText,
            styles.accentText,
          ]}
        >
          Track
        </Text>
      </View>
    </View>
  );
};

export default Logo;

const styles = StyleSheet.create({
  flexRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
  },
  logo: {
    width: 80,
    height: 60,
  },
  logoCompact: {
    width: 34,
    height: 28,
    marginRight: 4,
  },
  logoText: {
    fontFamily: FONTS.bold,
    fontSize: 32,
    fontWeight: '700',
    fontStyle: 'italic',
    color: '#fff',
  },
  logoTextCompact: {
    fontFamily: FONTS.bold,
    fontSize: 19,
    fontWeight: '700',
    fontStyle: 'italic',
    color: '#fff',
  },
  accentText: {
    color: COLOR.accentBlue,
  },
});

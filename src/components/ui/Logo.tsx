import { Image, StyleSheet, Text, View } from 'react-native'
import React from 'react'
import { COLOR } from '@/theme/color'
import { FONTS } from '@/theme/font'

const Logo = () => {
  return (
    <View style={styles.flexRow}>
      <Image source={require('../../assets/icons/logo.png')} style={styles.logo} />
      <View style={styles.flexRow}>
        <Text style={styles.logoText}>Pace</Text>
        <Text style={[styles.logoText, { color: COLOR.accentBlue }]}>Track</Text>
      </View>
    </View>
  )
}

export default Logo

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
  logoText: {
    fontFamily: FONTS.bold,
    fontSize: 32,
    fontWeight: '700',
    fontStyle: 'italic',
    color: '#fff',
  }
})
import { StyleProp, StyleSheet, View, ViewStyle } from 'react-native'
import React from 'react'
import Ionicons from 'react-native-vector-icons/Ionicons'
import { IconBadge, Logo } from '../ui'

interface HomeHeaderProps {
  style?: StyleProp<ViewStyle>;
}

const HomeHeader = ({ style }: HomeHeaderProps) => {
  return ( 
    <View style={[styles.flexRow, style]}>
      <Logo />
      <IconBadge
        Icon={Ionicons}
        name="notifications"
        size={30}
        color="#fff"
        badgeCount={5}
        badgePosition="tRight"
      />
    </View>
  )
}

export default HomeHeader

const styles = StyleSheet.create({
  flexRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingHorizontal: 16,
    paddingVertical: 8,
  }
})
import { StyleSheet, View } from 'react-native'
import React from 'react'
import HomeHeader from '@/components/header/HomeHeader'
import StatsSection from '@/components/common/StatsSection'
import ActivitySection from './_components/ActivitySection'

const StatsScreen = () => {
  return (
    <View style={styles.container}>
      <HomeHeader />
      <StatsSection
        title="Your Stats"
        stats={{
          calories: 2450,
          duration: 320,
          durationUnit: 'min',
          distance: 18.5,
          distanceUnit: 'km',
          avgPace: '6:25',
        }}
        selectedPeriod="This Week"
        onPressPeriod={() => console.log('Open Period Selector')}
      />
      <ActivitySection />
      {/* <ActivityRoute
        width={300}
        height={400}
      /> */}
    </View>
  )
}

export default StatsScreen

const styles = StyleSheet.create({
  container: {
    flex: 1,
  },
})
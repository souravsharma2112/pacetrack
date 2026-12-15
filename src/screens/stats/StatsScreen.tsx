import { StyleSheet, View } from 'react-native';
import React from 'react';
import HomeHeader from '@/components/header/HomeHeader';
import StatsSection from '@/components/common/StatsSection';
import ActivitySection from './_components/ActivitySection';
import { useStats } from '@/hooks';

const StatsScreen = () => {
  const { selectedPeriod, formattedStats, changePeriod } = useStats();

  return (
    <View style={styles.container}>
      <HomeHeader />
      <StatsSection
        title="Your Stats"
        stats={formattedStats}
        selectedPeriod={selectedPeriod}
        onSelectPeriod={changePeriod}
      />
      <ActivitySection />
    </View>
  );
};

export default StatsScreen;

const styles = StyleSheet.create({
  container: {
    flex: 1,
  },
});

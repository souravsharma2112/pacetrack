/* eslint-disable react-native/no-inline-styles */
import HomeHeader from '@/components/header/HomeHeader';
import GreetingHeader from '@/components/ui/GreetingHeader';
import { ScrollView, StyleSheet, View } from 'react-native';
import { SquareBlobCard } from './_components';
import { ShareYourActivitySection } from './_components/ShareYourActivitySection';
import { ActivitySlideItem } from '@/components/card/ActivitySlideCard';
import { useMemo } from 'react';
import StatsSection from '@/components/common/StatsSection';

const HomeScreen = () => {
  const activitySlides: ActivitySlideItem[] = useMemo(
    () => [
      {
        id: 'track-share-inspire',
        image: require('../../assets/icons/map_bg.png'),
        label: 'Track · Share · Inspire',
      },
      {
        id: 'morning-run',
        image: require('../../assets/icons/map_bg.png'),
        label: 'Morning Miles',
      },
      {
        id: 'route-snap',
        image: require('../../assets/icons/map_bg.png'),
        label: 'Share Your Route',
      },
    ],
    []
  );

  const handleCameraPress = () => {
    // Yahan camera screen / photo overlay picker open karein
    // navigation.navigate('ActivityCamera');
    console.log('Camera button pressed');
  };

  const handleSlidePress = (item: ActivitySlideItem) => {
    // Slide tap karne par jo action chahiye (jaise story/template open karna)
    console.log('Pressed slide:', item.id, item.label);
  };
  return (
    <View style={styles.container}>
      <HomeHeader />
      <ScrollView
        showsVerticalScrollIndicator={false}
        contentContainerStyle={{ paddingBottom: 82 }}
      >
        <GreetingHeader
          name="Sourav"
          subtitle="Stay Active, Stay Healthy!"
          avatar={require('../../assets/image/avatar.png')}
        />
        <SquareBlobCard />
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

        <ShareYourActivitySection
          items={activitySlides}
          onCameraPress={handleCameraPress}
          onSlidePress={handleSlidePress}
        />
        {/* <Text style={{ fontSize: 24, fontWeight: 'bold' , color:'#fff', paddingHorizontal: 16 }}>HomeScreen</Text> */}
      </ScrollView>
    </View>
  );
};

export default HomeScreen;

const styles = StyleSheet.create({
  container: {
    flex: 1,
  },
});

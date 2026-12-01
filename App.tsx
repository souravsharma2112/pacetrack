/* eslint-disable react-native/no-inline-styles */
import { StatusBar, useColorScheme } from 'react-native';
import { SafeAreaProvider, SafeAreaView } from 'react-native-safe-area-context';
import { COLOR } from '@/theme/color';
import LinearGradient from 'react-native-linear-gradient';
import RootStack from '@/navigation/RootStack';
import { NavigationContainer } from '@react-navigation/native';

function App() {
  const isDarkMode = useColorScheme() === 'dark';

  return (
    <SafeAreaProvider>
      <StatusBar barStyle={isDarkMode ? 'light-content' : 'dark-content'} />
      <LinearGradient
        colors={COLOR.backgroundGradient}
        locations={[0, 0.5, 1]}
        start={{ x: 0, y: 0 }}
        end={{ x: 0, y: 1 }}
        style={{ flex: 1 }}
      >
        <SafeAreaView
          style={{ flex: 1 }}
          edges={['top', 'bottom', 'left', 'right']}
        >
         <NavigationContainer>  
          <RootStack />
         </NavigationContainer>
        </SafeAreaView>
      </LinearGradient>
    </SafeAreaProvider>
  );
}

export default App;

/* eslint-disable react-native/no-inline-styles */
import React, { useState } from 'react';
import {
  StatusBar,
  StyleSheet,
  Text,
  View,
  useColorScheme,
} from 'react-native';
import { SafeAreaProvider, SafeAreaView } from 'react-native-safe-area-context';
import LinearGradient from 'react-native-linear-gradient';
import { NavigationContainer } from '@react-navigation/native';
import { QueryClientProvider } from '@tanstack/react-query';
import { Provider } from 'react-redux';

import { COLOR } from '@/theme/color';
import RootStack from '@/navigation/RootStack';
import { store } from '@/store';
import { queryClient } from '@/lib/queryClient';
import { useAppInitialization } from '@/hooks';
import GlobalModal from '@/components/common/GlobalModal';
import SplashScreen from '@/screens/splash/SplashScreen';

const AppContent = () => {
  const { isReady, initializationError } = useAppInitialization();
  const [splashDone, setSplashDone] = useState(false);

  return (
    <View style={styles.root}>
      {isReady ? (
        <>
          {initializationError ? (
            <View style={styles.errorBanner}>
              <Text style={styles.errorBannerText}>{initializationError}</Text>
            </View>
          ) : null}
          <NavigationContainer>
            <RootStack />
          </NavigationContainer>
          <GlobalModal />
        </>
      ) : null}

      {!splashDone ? (
        <SplashScreen
          isAppReady={isReady}
          onFinish={() => setSplashDone(true)}
        />
      ) : null}
    </View>
  );
};

function App() {
  const isDarkMode = useColorScheme() === 'dark';

  return (
    <Provider store={store}>
      <QueryClientProvider client={queryClient}>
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
              <AppContent />
            </SafeAreaView>
          </LinearGradient>
        </SafeAreaProvider>
      </QueryClientProvider>
    </Provider>
  );
}

const styles = StyleSheet.create({
  root: {
    flex: 1,
  },
  errorBanner: {
    backgroundColor: 'rgba(255, 59, 48, 0.18)',
    paddingHorizontal: 16,
    paddingVertical: 8,
  },
  errorBannerText: {
    color: '#FCA5A5',
    fontSize: 12,
    textAlign: 'center',
  },
});

export default App;

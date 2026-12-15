import React, { useEffect, useRef } from 'react';
import {
  Animated,
  Easing,
  Image,
  StyleSheet,
  Text,
  View,
} from 'react-native';
import LinearGradient from 'react-native-linear-gradient';
import Svg, { Circle, Defs, LinearGradient as SvgGradient, Path, Stop } from 'react-native-svg';
import { COLOR } from '@/theme/color';
import { FONTS } from '@/theme/font';

interface SplashScreenProps {
  isAppReady: boolean;
  onFinish: () => void;
}

const MIN_SPLASH_DURATION_MS = 1600;

const SplashScreen: React.FC<SplashScreenProps> = ({
  isAppReady,
  onFinish,
}) => {
  const logoScale = useRef(new Animated.Value(0.78)).current;
  const logoOpacity = useRef(new Animated.Value(0)).current;
  const textTranslateY = useRef(new Animated.Value(18)).current;
  const textOpacity = useRef(new Animated.Value(0)).current;
  const pulseScale = useRef(new Animated.Value(1)).current;
  const pulseOpacity = useRef(new Animated.Value(0.45)).current;
  const progressValue = useRef(new Animated.Value(0)).current;
  const containerOpacity = useRef(new Animated.Value(1)).current;

  const minTimePassedRef = useRef(false);
  const isReadyRef = useRef(isAppReady);
  const hasFinishedRef = useRef(false);

  isReadyRef.current = isAppReady;

  const triggerExit = () => {
    if (hasFinishedRef.current || !minTimePassedRef.current || !isReadyRef.current) {
      return;
    }
    hasFinishedRef.current = true;

    Animated.timing(progressValue, {
      toValue: 1,
      duration: 220,
      useNativeDriver: false,
    }).start(() => {
      Animated.timing(containerOpacity, {
        toValue: 0,
        duration: 320,
        easing: Easing.out(Easing.cubic),
        useNativeDriver: true,
      }).start(() => {
        onFinish();
      });
    });
  };

  useEffect(() => {
    Animated.parallel([
      Animated.spring(logoScale, {
        toValue: 1,
        tension: 48,
        friction: 7,
        useNativeDriver: true,
      }),
      Animated.timing(logoOpacity, {
        toValue: 1,
        duration: 500,
        easing: Easing.out(Easing.cubic),
        useNativeDriver: true,
      }),
      Animated.timing(textTranslateY, {
        toValue: 0,
        duration: 600,
        delay: 180,
        easing: Easing.out(Easing.cubic),
        useNativeDriver: true,
      }),
      Animated.timing(textOpacity, {
        toValue: 1,
        duration: 600,
        delay: 180,
        useNativeDriver: true,
      }),
      Animated.timing(progressValue, {
        toValue: 0.78,
        duration: MIN_SPLASH_DURATION_MS - 200,
        easing: Easing.out(Easing.cubic),
        useNativeDriver: false,
      }),
    ]).start();

    const pulseLoop = Animated.loop(
      Animated.parallel([
        Animated.timing(pulseScale, {
          toValue: 1.38,
          duration: 1400,
          easing: Easing.out(Easing.quad),
          useNativeDriver: true,
        }),
        Animated.timing(pulseOpacity, {
          toValue: 0,
          duration: 1400,
          easing: Easing.out(Easing.quad),
          useNativeDriver: true,
        }),
      ])
    );
    pulseLoop.start();

    const timer = setTimeout(() => {
      minTimePassedRef.current = true;
      triggerExit();
    }, MIN_SPLASH_DURATION_MS);

    return () => {
      clearTimeout(timer);
      pulseLoop.stop();
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  useEffect(() => {
    if (isAppReady) {
      triggerExit();
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [isAppReady]);

  const progressWidth = progressValue.interpolate({
    inputRange: [0, 1],
    outputRange: ['8%', '100%'],
  });

  return (
    <Animated.View style={[styles.overlay, { opacity: containerOpacity }]}>
      <LinearGradient
        colors={COLOR.backgroundGradient}
        locations={[0, 0.5, 1]}
        start={{ x: 0, y: 0 }}
        end={{ x: 0, y: 1 }}
        style={styles.container}
      >
        {/* Ambient Glow Orbs */}
        <View style={styles.glowTop} />
        <View style={styles.glowBottom} />

        {/* Center Brand & Animated Radar */}
        <View style={styles.centerContent}>
          <View style={styles.radarContainer}>
            <Animated.View
              style={[
                styles.pulseRing,
                {
                  transform: [{ scale: pulseScale }],
                  opacity: pulseOpacity,
                },
              ]}
            />

            <Animated.View
              style={[
                styles.logoBadge,
                {
                  transform: [{ scale: logoScale }],
                  opacity: logoOpacity,
                },
              ]}
            >
              <Image
                source={require('../../assets/icons/logo.png')}
                style={styles.logoImage}
                resizeMode="contain"
              />
            </Animated.View>
          </View>

          <Animated.View
            style={[
              styles.brandBlock,
              {
                opacity: textOpacity,
                transform: [{ translateY: textTranslateY }],
              },
            ]}
          >
            <View style={styles.brandRow}>
              <Text style={styles.brandText}>Pace</Text>
              <Text style={[styles.brandText, styles.brandAccent]}>Track</Text>
            </View>

            <Text style={styles.tagline}>
              Track Every Mile • Offline First
            </Text>

            {/* Decorative Mini Route Graphic */}
            <View style={styles.routePreview}>
              <Svg width={150} height={32} viewBox="0 0 150 32">
                <Defs>
                  <SvgGradient id="splashRoute" x1="0%" y1="0%" x2="100%" y2="0%">
                    <Stop offset="0%" stopColor="#48B8FF" />
                    <Stop offset="100%" stopColor="#00E676" />
                  </SvgGradient>
                </Defs>
                <Path
                  d="M 10 22 Q 42 4 74 17 T 140 10"
                  stroke="url(#splashRoute)"
                  strokeWidth={3}
                  strokeLinecap="round"
                  fill="none"
                />
                <Circle cx={10} cy={22} r={4} fill="#48B8FF" />
                <Circle cx={140} cy={10} r={4} fill="#00E676" />
              </Svg>
            </View>
          </Animated.View>
        </View>

        {/* Bottom Progress Footer */}
        <View style={styles.footer}>
          <View style={styles.progressTrack}>
            <Animated.View
              style={[styles.progressFill, { width: progressWidth }]}
            />
          </View>
          <Text style={styles.footerText}>
            {isAppReady ? 'Ready to run' : 'Preparing offline storage...'}
          </Text>
        </View>
      </LinearGradient>
    </Animated.View>
  );
};

export default SplashScreen;

const styles = StyleSheet.create({
  overlay: {
    position: 'absolute',
    top: 0,
    left: 0,
    right: 0,
    bottom: 0,
    zIndex: 2000,
  },
  container: {
    flex: 1,
    justifyContent: 'space-between',
    alignItems: 'center',
    paddingVertical: 56,
    paddingHorizontal: 28,
  },
  glowTop: {
    position: 'absolute',
    top: -90,
    right: -70,
    width: 260,
    height: 260,
    borderRadius: 130,
    backgroundColor: 'rgba(0, 114, 255, 0.16)',
  },
  glowBottom: {
    position: 'absolute',
    bottom: -100,
    left: -80,
    width: 280,
    height: 280,
    borderRadius: 140,
    backgroundColor: 'rgba(0, 229, 255, 0.1)',
  },
  centerContent: {
    flex: 1,
    justifyContent: 'center',
    alignItems: 'center',
    gap: 24,
  },
  radarContainer: {
    width: 150,
    height: 150,
    justifyContent: 'center',
    alignItems: 'center',
  },
  pulseRing: {
    position: 'absolute',
    width: 126,
    height: 126,
    borderRadius: 63,
    borderWidth: 2,
    borderColor: '#48B8FF',
    backgroundColor: 'rgba(72, 184, 255, 0.08)',
  },
  logoBadge: {
    width: 118,
    height: 118,
    borderRadius: 59,
    backgroundColor: '#101829',
    borderWidth: 1.5,
    borderColor: 'rgba(72, 184, 255, 0.4)',
    justifyContent: 'center',
    alignItems: 'center',
    elevation: 14,
    shadowColor: '#0072ff',
    shadowOffset: { width: 0, height: 8 },
    shadowOpacity: 0.45,
    shadowRadius: 18,
  },
  logoImage: {
    width: 78,
    height: 60,
  },
  brandBlock: {
    alignItems: 'center',
    gap: 8,
  },
  brandRow: {
    flexDirection: 'row',
    alignItems: 'center',
  },
  brandText: {
    fontFamily: FONTS.bold,
    fontSize: 40,
    fontWeight: '800',
    fontStyle: 'italic',
    color: '#FFFFFF',
    letterSpacing: 0.3,
  },
  brandAccent: {
    color: COLOR.accentBlue,
  },
  tagline: {
    color: '#9FB3D8',
    fontSize: 14,
    fontWeight: '500',
    letterSpacing: 0.6,
  },
  routePreview: {
    marginTop: 8,
    opacity: 0.9,
  },
  footer: {
    width: '100%',
    maxWidth: 240,
    alignItems: 'center',
    gap: 10,
  },
  progressTrack: {
    width: '100%',
    height: 5,
    borderRadius: 999,
    backgroundColor: 'rgba(255, 255, 255, 0.1)',
    overflow: 'hidden',
  },
  progressFill: {
    height: '100%',
    borderRadius: 999,
    backgroundColor: '#48B8FF',
  },
  footerText: {
    color: '#8E9BAF',
    fontSize: 12,
    fontWeight: '500',
  },
});

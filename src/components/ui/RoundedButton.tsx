import React, {useRef} from 'react';
import {
  Pressable,
  Text,
  StyleSheet,
  Animated,
} from 'react-native';
import LinearGradient from 'react-native-linear-gradient';

interface RoundedButtonProps {
  label: string;
  action: () => void;
}

export default function RoundedButton({label, action}: RoundedButtonProps) {
  const scale = useRef(new Animated.Value(1)).current;

  const onPressIn = () => {
    Animated.spring(scale, {
      toValue: 0.96,
      useNativeDriver: true,
      speed: 30,
      bounciness: 0,
    }).start();
  };

  const onPressOut = () => {
    Animated.spring(scale, {
      toValue: 1,
      useNativeDriver: true,
      speed: 20,
      bounciness: 6,
    }).start();
  };

  return (
    <Animated.View style={{transform: [{scale}]}}>
      <Pressable
        onPress={action}
        onPressIn={onPressIn}
        onPressOut={onPressOut}
        style={styles.button}>
        <LinearGradient
          colors={['#5B8CFF', '#3563E9', '#2146C7']}
          start={{x: 0, y: 0}}
          end={{x: 1, y: 1}}
          style={styles.gradient}>
          <Text style={styles.label}>{label}</Text>
        </LinearGradient>
      </Pressable>
    </Animated.View>
  );
}

const styles = StyleSheet.create({
  button: {
    borderRadius: 16,
    overflow: 'hidden',
  },

  gradient: {
    paddingVertical: 16,
    alignItems: 'center',
    justifyContent: 'center',
    borderRadius: 16,
  },

  label: {
    color: '#FFFFFF',
    fontSize: 16,
    fontWeight: '700',
  },
});
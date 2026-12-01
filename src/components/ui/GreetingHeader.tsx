
import React from 'react';
import { View, Text, Image, StyleSheet, ImageSourcePropType } from 'react-native';

interface GreetingHeaderProps {
  name: string;
  subtitle: string;
  avatar: ImageSourcePropType;
}

const GreetingHeader: React.FC<GreetingHeaderProps> = ({
  name,
  subtitle,
  avatar,
}) => {
  return (
    <View style={styles.container}>
      <Image source={avatar} style={styles.avatar} />

      <View style={styles.textContainer}>
        <Text style={styles.greeting}>
          Hey {name} 👋
        </Text>

        <Text style={styles.subtitle}>
          {subtitle}
        </Text>
      </View>
    </View>
  );
};

const styles = StyleSheet.create({
  container: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 16,
    paddingHorizontal: 16,
    paddingVertical: 8,
  },
  avatar: {
    width: 90,
    height: 90,
    borderRadius: 45,
    borderWidth: 2,
    borderColor: '#526B91',
  },
  textContainer: {
    justifyContent: 'center',
    gap: 4,
  },
  greeting: {
    fontSize: 24,
    fontWeight: '500',
    color: '#FFFFFF',
  },
  subtitle: {
    fontSize: 16,
    color: '#A5B1C8',
  },
});

export default GreetingHeader;

import React from 'react';
import { View, Text, StyleSheet, ViewStyle } from 'react-native';

interface StatCardProps {
  icon: React.ReactNode;
  count: number | string;
  label: string;
  containerStyle?: ViewStyle;
}

const StatCard: React.FC<StatCardProps> = ({
  icon,
  count,
  label,
  containerStyle,
}) => {
  return (
    <View style={[styles.card, containerStyle]}>
      <View style={styles.iconContainer}>{icon}</View>

      <View style={styles.textContainer}>
        <Text style={styles.countText} numberOfLines={1}>
          {count}
        </Text>
        <Text style={styles.labelText} numberOfLines={1}>
          {label}
        </Text>
      </View>
    </View>
  );
};

const styles = StyleSheet.create({
  card: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: '#161B2E', // Dark navy card background
    borderRadius: 16,
    paddingVertical: 14,
    paddingHorizontal: 18,
    borderWidth: 1,
    borderColor: 'rgba(255, 255, 255, 0.06)',
    gap: 14,
  },
  iconContainer: {
    justifyContent: 'center',
    alignItems: 'center',
  },
  textContainer: {
    flexDirection: 'column',
    justifyContent: 'center',
  },
  countText: {
    color: '#F8FAFC',
    fontSize: 22,
    fontWeight: '700',
    lineHeight: 26,
  },
  labelText: {
    color: '#8E9BAE',
    fontSize: 13,
    fontWeight: '500',
    lineHeight: 18,
    marginTop: 2,
  },
});

export default StatCard;
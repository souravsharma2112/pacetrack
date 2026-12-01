import React from 'react';
import { View, Text, StyleSheet } from 'react-native';

type BadgePosition = 'tLeft' | 'tRight' | 'bLeft' | 'bRight';

interface IconBadgeProps {
  name: string;
  size?: number;
  color?: string;
  badgeCount?: number;
  badgePosition?: BadgePosition;
  badgeColor?: string;
  badgeTextColor?: string;
  Icon: React.ElementType;
}

const IconBadge: React.FC<IconBadgeProps> = ({
  name,
  size = 24,
  color = '#000',
  badgeCount = 0,
  badgePosition = 'tRight',
  badgeColor = '#FF3B30',
  badgeTextColor = '#fff',
  Icon : Icon
}) => {
  const positionStyle = {
    tLeft: { top: -6, left: -8 },
    tRight: { top: -6, right: -8 },
    bLeft: { bottom: -6, left: -8 },
    bRight: { bottom: -6, right: -8 },
  };

  return (
    <View style={styles.container}>
      <Icon name={name} size={size} color={color} />

      {badgeCount > 0 && (
        <View
          style={[
            styles.badge,
            { backgroundColor: badgeColor },
            positionStyle[badgePosition],
          ]}
        >
          <Text style={[styles.badgeText, { color: badgeTextColor }]}>
            {badgeCount > 99 ? '99+' : badgeCount}
          </Text>
        </View>
      )}
    </View>
  );
};

const styles = StyleSheet.create({
  container: {
    position: 'relative',
    alignSelf: 'center',
  },
  badge: {
    position: 'absolute',
    minWidth: 18,
    height: 18,
    borderRadius: 10,
    justifyContent: 'center',
    alignItems: 'center',
    paddingHorizontal: 4,
    borderWidth: 1.5,
    borderColor: '#fff',
  },
  badgeText: {
    fontSize: 10,
    fontWeight: '700',
  },
});

export default IconBadge;
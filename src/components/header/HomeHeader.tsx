import React from 'react';
import {
  StyleProp,
  StyleSheet,
  TouchableOpacity,
  View,
  ViewStyle,
} from 'react-native';
import Ionicons from 'react-native-vector-icons/Ionicons';
import { IconBadge, Logo } from '../ui';
import { useModal, useUserProfile } from '@/hooks';

interface HomeHeaderProps {
  style?: StyleProp<ViewStyle>;
}

const HomeHeader = ({ style }: HomeHeaderProps) => {
  const { pendingSyncCount, isOfflineReady } = useUserProfile();
  const { showModal } = useModal();

  const handleSyncBadgePress = () => {
    const statusLine = isOfflineReady
      ? 'Offline SQLite storage is active.'
      : 'Initializing local storage...';
    const queueLine =
      pendingSyncCount > 0
        ? `${pendingSyncCount} local ${pendingSyncCount === 1 ? 'change is' : 'changes are'} saved offline and queued for sync.`
        : 'All local activities and profile data are up to date.';

    showModal({
      title: 'Offline Storage & Sync',
      message: `${statusLine}\n\n${queueLine}`,
      variant: 'info',
      buttons: [{ label: 'OK', variant: 'primary' }],
    });
  };

  return (
    <View style={[styles.flexRow, style]}>
      <Logo />
      <TouchableOpacity activeOpacity={0.75} onPress={handleSyncBadgePress}>
        <IconBadge
          Icon={Ionicons}
          name="notifications"
          size={30}
          color="#fff"
          badgeCount={pendingSyncCount}
          badgePosition="tRight"
        />
      </TouchableOpacity>
    </View>
  );
};

export default HomeHeader;

const styles = StyleSheet.create({
  flexRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingHorizontal: 16,
    paddingVertical: 8,
  },
});

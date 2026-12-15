import React from 'react';
import {
  Modal,
  Pressable,
  StyleSheet,
  Text,
  TouchableOpacity,
  View,
} from 'react-native';
import LinearGradient from 'react-native-linear-gradient';
import Icon from 'react-native-vector-icons/MaterialCommunityIcons';

export type ModalVariant = 'info' | 'success' | 'warning' | 'danger';
export type ModalButtonVariant = 'primary' | 'secondary' | 'danger';

export interface CustomModalButton {
  id?: string;
  label: string;
  variant?: ModalButtonVariant;
  onPress?: () => void;
}

interface CustomModalProps {
  visible: boolean;
  title: string;
  message?: string;
  variant?: ModalVariant;
  dismissible?: boolean;
  buttons?: CustomModalButton[];
  onClose: () => void;
  children?: React.ReactNode;
}

const VARIANT_CONFIG: Record<
  ModalVariant,
  { icon: string; color: string; bg: string; border: string }
> = {
  info: {
    icon: 'information-outline',
    color: '#48B8FF',
    bg: 'rgba(72, 184, 255, 0.14)',
    border: 'rgba(72, 184, 255, 0.35)',
  },
  success: {
    icon: 'check-circle-outline',
    color: '#00E676',
    bg: 'rgba(0, 230, 118, 0.14)',
    border: 'rgba(0, 230, 118, 0.35)',
  },
  warning: {
    icon: 'alert-outline',
    color: '#FACC15',
    bg: 'rgba(250, 204, 21, 0.14)',
    border: 'rgba(250, 204, 21, 0.35)',
  },
  danger: {
    icon: 'alert-circle-outline',
    color: '#FF4D4F',
    bg: 'rgba(255, 77, 79, 0.14)',
    border: 'rgba(255, 77, 79, 0.35)',
  },
};

const CustomModal: React.FC<CustomModalProps> = ({
  visible,
  title,
  message,
  variant = 'info',
  dismissible = true,
  buttons,
  onClose,
  children,
}) => {
  const palette = VARIANT_CONFIG[variant];
  const resolvedButtons: CustomModalButton[] =
    buttons && buttons.length > 0
      ? buttons
      : [{ id: 'ok', label: 'OK', variant: 'primary' }];

  const handleBackdropPress = () => {
    if (dismissible) {
      onClose();
    }
  };

  return (
    <Modal
      visible={visible}
      transparent
      statusBarTranslucent
      animationType="fade"
      onRequestClose={handleBackdropPress}
    >
      <Pressable style={styles.backdrop} onPress={handleBackdropPress}>
        <Pressable style={styles.card} onPress={() => {}}>
          <View
            style={[
              styles.iconBadge,
              {
                backgroundColor: palette.bg,
                borderColor: palette.border,
              },
            ]}
          >
            <Icon name={palette.icon} size={26} color={palette.color} />
          </View>

          <Text style={styles.title}>{title}</Text>

          {message ? <Text style={styles.message}>{message}</Text> : null}

          {children ? <View style={styles.body}>{children}</View> : null}

          {resolvedButtons.length > 0 ? (
            <View
              style={[
                styles.actionsRow,
                resolvedButtons.length > 2 && styles.actionsColumn,
              ]}
            >
              {resolvedButtons.map((btn, index) => {
                const btnVariant = btn.variant ?? 'primary';
                const handlePress = () => {
                  onClose();
                  btn.onPress?.();
                };

                if (btnVariant === 'primary') {
                  return (
                    <TouchableOpacity
                      key={btn.id ?? `${btn.label}-${index}`}
                      activeOpacity={0.85}
                      onPress={handlePress}
                      style={[
                        styles.actionButton,
                        resolvedButtons.length <= 2 && styles.actionFlex,
                      ]}
                    >
                      <LinearGradient
                        colors={['#4B83FF', '#2957E2', '#1B3FB8']}
                        start={{ x: 0, y: 0 }}
                        end={{ x: 1, y: 1 }}
                        style={styles.primaryGradient}
                      >
                        <Text style={styles.primaryText}>{btn.label}</Text>
                      </LinearGradient>
                    </TouchableOpacity>
                  );
                }

                return (
                  <TouchableOpacity
                    key={btn.id ?? `${btn.label}-${index}`}
                    activeOpacity={0.82}
                    onPress={handlePress}
                    style={[
                      styles.actionButton,
                      resolvedButtons.length <= 2 && styles.actionFlex,
                      btnVariant === 'danger'
                        ? styles.dangerButton
                        : styles.secondaryButton,
                    ]}
                  >
                    <Text
                      style={
                        btnVariant === 'danger'
                          ? styles.dangerText
                          : styles.secondaryText
                      }
                    >
                      {btn.label}
                    </Text>
                  </TouchableOpacity>
                );
              })}
            </View>
          ) : null}
        </Pressable>
      </Pressable>
    </Modal>
  );
};

const styles = StyleSheet.create({
  backdrop: {
    flex: 1,
    backgroundColor: 'rgba(4, 8, 18, 0.76)',
    justifyContent: 'center',
    alignItems: 'center',
    paddingHorizontal: 24,
  },
  card: {
    width: '100%',
    maxWidth: 360,
    backgroundColor: '#121824',
    borderRadius: 22,
    borderWidth: 1,
    borderColor: '#263246',
    paddingHorizontal: 20,
    paddingTop: 22,
    paddingBottom: 18,
    alignItems: 'center',
    elevation: 14,
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 10 },
    shadowOpacity: 0.4,
    shadowRadius: 18,
  },
  iconBadge: {
    width: 52,
    height: 52,
    borderRadius: 26,
    borderWidth: 1,
    alignItems: 'center',
    justifyContent: 'center',
    marginBottom: 14,
  },
  title: {
    color: '#F8FAFC',
    fontSize: 18,
    fontWeight: '700',
    textAlign: 'center',
    marginBottom: 8,
  },
  message: {
    color: '#9FB3D8',
    fontSize: 14,
    lineHeight: 20,
    textAlign: 'center',
    marginBottom: 18,
  },
  body: {
    width: '100%',
    marginBottom: 16,
  },
  actionsRow: {
    width: '100%',
    flexDirection: 'row',
    gap: 10,
  },
  actionsColumn: {
    flexDirection: 'column',
  },
  actionFlex: {
    flex: 1,
  },
  actionButton: {
    borderRadius: 13,
    overflow: 'hidden',
    minHeight: 44,
    justifyContent: 'center',
    alignItems: 'center',
  },
  primaryGradient: {
    width: '100%',
    minHeight: 44,
    justifyContent: 'center',
    alignItems: 'center',
    paddingHorizontal: 14,
  },
  primaryText: {
    color: '#FFFFFF',
    fontSize: 14,
    fontWeight: '700',
  },
  secondaryButton: {
    backgroundColor: '#1A2334',
    borderWidth: 1,
    borderColor: '#2B3A55',
    paddingHorizontal: 14,
  },
  secondaryText: {
    color: '#CBD8EE',
    fontSize: 14,
    fontWeight: '600',
  },
  dangerButton: {
    backgroundColor: 'rgba(255, 59, 48, 0.16)',
    borderWidth: 1,
    borderColor: 'rgba(255, 59, 48, 0.45)',
    paddingHorizontal: 14,
  },
  dangerText: {
    color: '#FCA5A5',
    fontSize: 14,
    fontWeight: '700',
  },
});

export default CustomModal;

import React, { useEffect, useMemo, useRef, useState } from 'react';
import {
  ActivityIndicator,
  Image,
  Linking,
  StyleSheet,
  Text,
  TouchableOpacity,
  View,
} from 'react-native';
import {
  RouteProp,
  useIsFocused,
  useNavigation,
  useRoute,
} from '@react-navigation/native';
import {
  Camera,
  FlashMode,
  TargetCameraPosition,
  useCameraDevice,
  useCameraPermission,
  usePhotoOutput,
} from 'react-native-vision-camera';
import ViewShot, { captureRef, ViewShotRef } from 'react-native-view-shot';
import LinearGradient from 'react-native-linear-gradient';
import Ionicons from 'react-native-vector-icons/Ionicons';
import Icon from 'react-native-vector-icons/MaterialCommunityIcons';

import { RootStackParamList } from '@/navigation/RootStack';
import { useModal, useWorkouts } from '@/hooks';
import { shareService } from '@/services/shareService';
import { formatDistanceKm, formatDurationClock } from '@/utils/formatters';
import MomentOverlay, {
  MomentOverlayVariant,
} from './_components/MomentOverlay';

const OVERLAY_STYLES: Array<{ id: MomentOverlayVariant; label: string }> = [
  { id: 'glass', label: 'Glass' },
  { id: 'minimal', label: 'Minimal' },
  { id: 'hero', label: 'Poster' },
];

const CaptureMomentScreen = () => {
  const navigation = useNavigation();
  const isFocused = useIsFocused();
  const route = useRoute<RouteProp<RootStackParamList, 'CaptureMoment'>>();
  const { workouts, attachWorkoutMoment } = useWorkouts();
  const { showModal } = useModal();

  const workout = useMemo(() => {
    const id = route.params?.workoutId;
    return workouts.find(w => w.id === id) ?? workouts[0] ?? null;
  }, [route.params?.workoutId, workouts]);

  const { hasPermission, canRequestPermission, requestPermission } =
    useCameraPermission();

  const [cameraPosition, setCameraPosition] =
    useState<TargetCameraPosition>('back');
  const [flashMode, setFlashMode] = useState<FlashMode>('off');
  const [capturedUri, setCapturedUri] = useState<string | null>(null);
  const [capturing, setCapturing] = useState(false);
  const [saving, setSaving] = useState(false);
  const [sharing, setSharing] = useState(false);

  const [overlayVariant, setOverlayVariant] =
    useState<MomentOverlayVariant>('glass');
  const [showRoute, setShowRoute] = useState(true);
  const [showStats, setShowStats] = useState(true);

  const device = useCameraDevice(cameraPosition);
  const photoOutput = usePhotoOutput({ qualityPrioritization: 'quality' });
  const viewShotRef = useRef<ViewShotRef>(null);

  useEffect(() => {
    if (!hasPermission && canRequestPermission) {
      requestPermission();
    }
  }, [hasPermission, canRequestPermission, requestPermission]);

  const handleToggleCamera = () => {
    setCameraPosition(prev => (prev === 'back' ? 'front' : 'back'));
  };

  const handleCycleFlash = () => {
    setFlashMode(prev =>
      prev === 'off' ? 'on' : prev === 'on' ? 'auto' : 'off',
    );
  };

  const handleCapture = async () => {
    if (capturing || !device) return;
    setCapturing(true);
    try {
      const photoFile = await photoOutput.capturePhotoToFile(
        {
          flashMode: device.hasFlash ? flashMode : 'off',
          enableShutterSound: true,
        },
        {},
      );
      const uri = photoFile.filePath.startsWith('file://')
        ? photoFile.filePath
        : `file://${photoFile.filePath}`;
      setCapturedUri(uri);
    } catch (error: any) {
      showModal({
        title: 'Capture Failed',
        message: error?.message || 'Unable to capture photo. Please try again.',
        variant: 'danger',
        buttons: [{ label: 'OK', variant: 'primary' }],
      });
    } finally {
      setCapturing(false);
    }
  };

  const composeMomentImageUri = async (): Promise<string> => {
    if (!capturedUri) {
      throw new Error('No captured photo available');
    }

    // Wait one animation frame so Image + SVG route overlay are fully painted
    await new Promise<void>(resolve =>
      requestAnimationFrame(() => resolve())
    );

    if (viewShotRef.current?.capture) {
      const snapshotUri = await viewShotRef.current.capture();
      return snapshotUri.startsWith('file://')
        ? snapshotUri
        : `file://${snapshotUri}`;
    }

    if (viewShotRef.current) {
      const snapshotUri = await captureRef(viewShotRef, {
        format: 'jpg',
        quality: 0.92,
        result: 'tmpfile',
      });
      return snapshotUri.startsWith('file://')
        ? snapshotUri
        : `file://${snapshotUri}`;
    }

    throw new Error('Overlay snapshot view is not ready yet');
  };

  const handleSaveMoment = async () => {
    if (!workout || !capturedUri || saving) return;
    setSaving(true);
    try {
      const composedUri = await composeMomentImageUri();
      const saveResult = await shareService.persistMomentImage(
        composedUri,
        workout.id,
      );
      await attachWorkoutMoment(workout.id, saveResult.localUri);
      const selectedStyleLabel =
        OVERLAY_STYLES.find(s => s.id === overlayVariant)?.label ?? 'Glass';

      showModal({
        title: 'Moment Saved',
        message: saveResult.savedToGallery
          ? `Your ${workout.title} (${selectedStyleLabel} style) image with route & stats is saved to your device Gallery (Pictures/PaceTrack) and offline storage.`
          : `Your ${workout.title} (${selectedStyleLabel} style) moment with route & stats is saved offline.`,
        variant: 'success',
        buttons: [
          {
            label: 'Done',
            variant: 'primary',
            onPress: () => navigation.goBack(),
          },
        ],
      });
    } catch (error: any) {
      showModal({
        title: 'Save Failed',
        message: error?.message || 'Could not save moment to offline storage.',
        variant: 'danger',
        buttons: [{ label: 'OK', variant: 'primary' }],
      });
    } finally {
      setSaving(false);
    }
  };

  const handleShareMoment = async () => {
    if (!workout || !capturedUri || sharing) return;
    setSharing(true);
    try {
      const finalUri = await composeMomentImageUri();
      await shareService.shareMomentImage({
        imageUri: finalUri,
        title: `${workout.title} — PaceTrack`,
        message: `Completed ${formatDistanceKm(
          workout.distanceMeters,
        )} km in ${formatDurationClock(workout.durationSec)} with PaceTrack!`,
      });
    } catch (error: any) {
      showModal({
        title: 'Share Failed',
        message: error?.message || 'Unable to open share sheet.',
        variant: 'danger',
        buttons: [{ label: 'OK', variant: 'primary' }],
      });
    } finally {
      setSharing(false);
    }
  };

  if (!workout) {
    return (
      <View style={styles.fallbackScreen}>
        <Text style={styles.fallbackTitle}>Workout Not Found</Text>
        <Text style={styles.fallbackSubtitle}>
          Complete a workout first to capture and attach a moment.
        </Text>
        <TouchableOpacity
          style={styles.fallbackBtn}
          onPress={() => navigation.goBack()}
        >
          <Text style={styles.fallbackBtnText}>Go Back</Text>
        </TouchableOpacity>
      </View>
    );
  }

  // Editor Preview Mode after photo capture
  if (capturedUri) {
    return (
      <View style={styles.container}>
        <View style={styles.canvasWrapper}>
          <ViewShot
            ref={viewShotRef}
            style={styles.viewShot}
            options={{ format: 'jpg', quality: 0.92, result: 'tmpfile' }}
          >
            <Image
              source={{ uri: capturedUri }}
              style={styles.capturedImage}
              resizeMode="cover"
            />
            <MomentOverlay
              workout={workout}
              variant={overlayVariant}
              showRoute={showRoute}
              showStats={showStats}
            />
          </ViewShot>

          {/* Floating Top Controls (outside ViewShot) */}
          <View style={styles.editorTopBar}>
            <TouchableOpacity
              activeOpacity={0.85}
              onPress={() => setCapturedUri(null)}
              style={styles.glassPillBtn}
            >
              <Ionicons
                name="camera-reverse-outline"
                size={16}
                color="#F8FAFC"
              />
              <Text style={styles.glassPillText}>Retake</Text>
            </TouchableOpacity>

            <View style={styles.toggleGroup}>
              <TouchableOpacity
                activeOpacity={0.85}
                onPress={() => setShowRoute(prev => !prev)}
                style={[
                  styles.toggleChip,
                  showRoute && styles.toggleChipActive,
                ]}
              >
                <Icon
                  name="map-marker-path"
                  size={14}
                  color={showRoute ? '#48B8FF' : '#94A3B8'}
                />
                <Text
                  style={[
                    styles.toggleChipText,
                    showRoute && styles.toggleChipTextActive,
                  ]}
                >
                  Route
                </Text>
              </TouchableOpacity>

              <TouchableOpacity
                activeOpacity={0.85}
                onPress={() => setShowStats(prev => !prev)}
                style={[
                  styles.toggleChip,
                  showStats && styles.toggleChipActive,
                ]}
              >
                <Icon
                  name="chart-box-outline"
                  size={14}
                  color={showStats ? '#00E676' : '#94A3B8'}
                />
                <Text
                  style={[
                    styles.toggleChipText,
                    showStats && styles.toggleChipTextActive,
                  ]}
                >
                  Stats
                </Text>
              </TouchableOpacity>
            </View>
          </View>
        </View>

        {/* Bottom Dock */}
        <View style={styles.editorDock}>
          <View style={styles.styleSwitcher}>
            {OVERLAY_STYLES.map(styleOpt => {
              const active = overlayVariant === styleOpt.id;
              return (
                <TouchableOpacity
                  key={styleOpt.id}
                  activeOpacity={0.85}
                  onPress={() => setOverlayVariant(styleOpt.id)}
                  style={[styles.styleTab, active && styles.styleTabActive]}
                >
                  <Text
                    style={[
                      styles.styleTabText,
                      active && styles.styleTabTextActive,
                    ]}
                  >
                    {styleOpt.label}
                  </Text>
                </TouchableOpacity>
              );
            })}
          </View>

          <View style={styles.editorActionsRow}>
            <TouchableOpacity
              activeOpacity={0.85}
              onPress={handleShareMoment}
              disabled={sharing}
              style={styles.shareBtn}
            >
              {sharing ? (
                <ActivityIndicator size="small" color="#E2E8F0" />
              ) : (
                <Ionicons
                  name="share-social-outline"
                  size={18}
                  color="#E2E8F0"
                />
              )}
              <Text style={styles.shareBtnText}>Share</Text>
            </TouchableOpacity>

            <TouchableOpacity
              activeOpacity={0.85}
              onPress={handleSaveMoment}
              disabled={saving}
              style={styles.saveBtnWrapper}
            >
              <LinearGradient
                colors={['#5B8CFF', '#3563E9', '#2146C7']}
                start={{ x: 0, y: 0 }}
                end={{ x: 1, y: 1 }}
                style={styles.saveBtnGradient}
              >
                {saving ? (
                  <ActivityIndicator size="small" color="#FFFFFF" />
                ) : (
                  <Icon
                    name="content-save-check-outline"
                    size={18}
                    color="#FFFFFF"
                  />
                )}
                <Text style={styles.saveBtnText}>
                  {saving ? 'Saving...' : 'Save Moment'}
                </Text>
              </LinearGradient>
            </TouchableOpacity>
          </View>
        </View>
      </View>
    );
  }

  // Permission Prompt
  if (!hasPermission) {
    return (
      <View style={styles.permissionScreen}>
        <TouchableOpacity
          style={styles.permissionClose}
          onPress={() => navigation.goBack()}
        >
          <Ionicons name="chevron-back" size={22} color="#F8FAFC" />
        </TouchableOpacity>

        <View style={styles.permissionCard}>
          <View style={styles.permissionIconCircle}>
            <Icon name="camera-outline" size={34} color="#48B8FF" />
          </View>
          <Text style={styles.permissionTitle}>Camera Access Needed</Text>
          <Text style={styles.permissionDesc}>
            Allow camera access to capture your post-workout photo and overlay
            your GPS route and stats.
          </Text>

          <TouchableOpacity
            activeOpacity={0.85}
            style={styles.permissionBtn}
            onPress={() => {
              if (canRequestPermission) {
                requestPermission();
              } else {
                Linking.openSettings();
              }
            }}
          >
            <LinearGradient
              colors={['#5B8CFF', '#3563E9', '#2146C7']}
              start={{ x: 0, y: 0 }}
              end={{ x: 1, y: 1 }}
              style={styles.permissionBtnGrad}
            >
              <Text style={styles.permissionBtnText}>
                {canRequestPermission ? 'Enable Camera' : 'Open Settings'}
              </Text>
            </LinearGradient>
          </TouchableOpacity>
        </View>
      </View>
    );
  }

  // Live Vision Camera Mode
  return (
    <View style={styles.container}>
      {device ? (
        <Camera
          style={StyleSheet.absoluteFill}
          device={device}
          outputs={[photoOutput]}
          isActive={isFocused && !capturedUri}
          enableNativeZoomGesture
          enableNativeTapToFocusGesture
        />
      ) : (
        <View style={styles.noDeviceBox}>
          <ActivityIndicator size="large" color="#48B8FF" />
          <Text style={styles.noDeviceText}>Initializing Camera...</Text>
        </View>
      )}

      {/* Top Floating Camera Header */}
      <View style={styles.cameraTopBar}>
        <TouchableOpacity
          activeOpacity={0.8}
          onPress={() => navigation.goBack()}
          style={styles.iconGlassBtn}
        >
          <Ionicons name="close" size={22} color="#FFFFFF" />
        </TouchableOpacity>

        <View style={styles.workoutContextPill}>
          <Icon name="run-fast" size={15} color="#48B8FF" />
          <Text style={styles.workoutContextText} numberOfLines={1}>
            {workout.title} • {formatDistanceKm(workout.distanceMeters)} km
          </Text>
        </View>

        <View style={styles.cameraRightControls}>
          <TouchableOpacity
            activeOpacity={0.8}
            onPress={handleCycleFlash}
            style={styles.iconGlassBtn}
          >
            <Ionicons
              name={
                flashMode === 'on'
                  ? 'flash'
                  : flashMode === 'auto'
                  ? 'flash-outline'
                  : 'flash-off'
              }
              size={19}
              color={flashMode === 'off' ? '#CBD8EE' : '#FACC15'}
            />
          </TouchableOpacity>

          <TouchableOpacity
            activeOpacity={0.8}
            onPress={handleToggleCamera}
            style={styles.iconGlassBtn}
          >
            <Ionicons name="camera-reverse" size={20} color="#FFFFFF" />
          </TouchableOpacity>
        </View>
      </View>

      {/* Bottom Camera Shutter Controls */}
      <View style={styles.cameraBottomBar}>
        <Text style={styles.cameraHint}>
          Snap a photo — your route & stats overlay next
        </Text>

        <TouchableOpacity
          activeOpacity={0.8}
          onPress={handleCapture}
          disabled={capturing || !device}
          style={styles.shutterOuter}
        >
          <View style={styles.shutterInner}>
            {capturing ? (
              <ActivityIndicator size="small" color="#0B1120" />
            ) : null}
          </View>
        </TouchableOpacity>
      </View>
    </View>
  );
};

export default CaptureMomentScreen;

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: '#050914',
  },
  cameraTopBar: {
    position: 'absolute',
    top: 14,
    left: 14,
    right: 14,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    gap: 8,
    zIndex: 20,
  },
  iconGlassBtn: {
    width: 40,
    height: 40,
    borderRadius: 20,
    backgroundColor: 'rgba(11, 17, 32, 0.75)',
    borderWidth: 1,
    borderColor: 'rgba(255, 255, 255, 0.16)',
    alignItems: 'center',
    justifyContent: 'center',
  },
  workoutContextPill: {
    flex: 1,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 6,
    backgroundColor: 'rgba(11, 17, 32, 0.78)',
    borderWidth: 1,
    borderColor: 'rgba(72, 184, 255, 0.3)',
    paddingHorizontal: 12,
    paddingVertical: 9,
    borderRadius: 999,
  },
  workoutContextText: {
    color: '#F8FAFC',
    fontSize: 12,
    fontWeight: '700',
  },
  cameraRightControls: {
    flexDirection: 'row',
    gap: 8,
  },
  cameraBottomBar: {
    position: 'absolute',
    bottom: 28,
    left: 16,
    right: 16,
    alignItems: 'center',
    gap: 16,
  },
  cameraHint: {
    color: '#E2E8F0',
    fontSize: 12,
    fontWeight: '600',
    backgroundColor: 'rgba(11, 17, 32, 0.65)',
    paddingHorizontal: 14,
    paddingVertical: 6,
    borderRadius: 999,
    overflow: 'hidden',
  },
  shutterOuter: {
    width: 78,
    height: 78,
    borderRadius: 39,
    borderWidth: 4,
    borderColor: '#FFFFFF',
    alignItems: 'center',
    justifyContent: 'center',
    backgroundColor: 'rgba(255, 255, 255, 0.15)',
  },
  shutterInner: {
    width: 60,
    height: 60,
    borderRadius: 30,
    backgroundColor: '#FFFFFF',
    alignItems: 'center',
    justifyContent: 'center',
  },

  // Editor Mode
  canvasWrapper: {
    flex: 1,
    margin: 12,
    borderRadius: 24,
    overflow: 'hidden',
    backgroundColor: '#0B1120',
    borderWidth: 1,
    borderColor: 'rgba(255, 255, 255, 0.1)',
  },
  viewShot: {
    flex: 1,
  },
  capturedImage: {
    width: '100%',
    height: '100%',
  },
  editorTopBar: {
    position: 'absolute',
    top: 12,
    left: 12,
    right: 12,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    zIndex: 30,
  },
  glassPillBtn: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
    backgroundColor: 'rgba(11, 17, 32, 0.8)',
    borderWidth: 1,
    borderColor: 'rgba(255, 255, 255, 0.18)',
    paddingHorizontal: 12,
    paddingVertical: 7,
    borderRadius: 999,
  },
  glassPillText: {
    color: '#F8FAFC',
    fontSize: 12,
    fontWeight: '700',
  },
  toggleGroup: {
    flexDirection: 'row',
    gap: 8,
  },
  toggleChip: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 5,
    backgroundColor: 'rgba(11, 17, 32, 0.78)',
    borderWidth: 1,
    borderColor: 'rgba(255, 255, 255, 0.14)',
    paddingHorizontal: 10,
    paddingVertical: 7,
    borderRadius: 999,
  },
  toggleChipActive: {
    borderColor: 'rgba(72, 184, 255, 0.5)',
    backgroundColor: 'rgba(19, 34, 56, 0.9)',
  },
  toggleChipText: {
    color: '#94A3B8',
    fontSize: 11,
    fontWeight: '700',
  },
  toggleChipTextActive: {
    color: '#F8FAFC',
  },
  editorDock: {
    paddingHorizontal: 16,
    paddingBottom: 16,
    paddingTop: 4,
    gap: 12,
  },
  styleSwitcher: {
    flexDirection: 'row',
    backgroundColor: '#121824',
    borderRadius: 14,
    borderWidth: 1,
    borderColor: '#263246',
    padding: 4,
    gap: 4,
  },
  styleTab: {
    flex: 1,
    paddingVertical: 8,
    borderRadius: 10,
    alignItems: 'center',
  },
  styleTabActive: {
    backgroundColor: '#1E2D47',
    borderWidth: 1,
    borderColor: '#3B82F6',
  },
  styleTabText: {
    color: '#8E9BAF',
    fontSize: 12,
    fontWeight: '700',
  },
  styleTabTextActive: {
    color: '#FFFFFF',
  },
  editorActionsRow: {
    flexDirection: 'row',
    gap: 10,
  },
  shareBtn: {
    flex: 1,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 7,
    minHeight: 48,
    borderRadius: 15,
    backgroundColor: '#171F2E',
    borderWidth: 1,
    borderColor: '#2B3A55',
  },
  shareBtnText: {
    color: '#E2E8F0',
    fontSize: 14,
    fontWeight: '700',
  },
  saveBtnWrapper: {
    flex: 1.5,
    borderRadius: 15,
    overflow: 'hidden',
  },
  saveBtnGradient: {
    minHeight: 48,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 8,
    paddingHorizontal: 16,
  },
  saveBtnText: {
    color: '#FFFFFF',
    fontSize: 14,
    fontWeight: '700',
  },

  // Permission & Fallback States
  permissionScreen: {
    flex: 1,
    backgroundColor: '#070B14',
    justifyContent: 'center',
    paddingHorizontal: 24,
  },
  permissionClose: {
    position: 'absolute',
    top: 16,
    left: 16,
    width: 40,
    height: 40,
    borderRadius: 14,
    backgroundColor: '#121824',
    borderWidth: 1,
    borderColor: '#263246',
    alignItems: 'center',
    justifyContent: 'center',
  },
  permissionCard: {
    backgroundColor: '#121824',
    borderRadius: 24,
    borderWidth: 1,
    borderColor: '#263246',
    padding: 24,
    alignItems: 'center',
    gap: 12,
  },
  permissionIconCircle: {
    width: 68,
    height: 68,
    borderRadius: 34,
    backgroundColor: 'rgba(72, 184, 255, 0.14)',
    borderWidth: 1,
    borderColor: 'rgba(72, 184, 255, 0.35)',
    alignItems: 'center',
    justifyContent: 'center',
    marginBottom: 4,
  },
  permissionTitle: {
    color: '#F8FAFC',
    fontSize: 19,
    fontWeight: '700',
    textAlign: 'center',
  },
  permissionDesc: {
    color: '#94A3B8',
    fontSize: 13,
    lineHeight: 20,
    textAlign: 'center',
    marginBottom: 6,
  },
  permissionBtn: {
    width: '100%',
    borderRadius: 15,
    overflow: 'hidden',
  },
  permissionBtnGrad: {
    minHeight: 48,
    alignItems: 'center',
    justifyContent: 'center',
  },
  permissionBtnText: {
    color: '#FFFFFF',
    fontSize: 15,
    fontWeight: '700',
  },
  noDeviceBox: {
    flex: 1,
    justifyContent: 'center',
    alignItems: 'center',
    gap: 12,
  },
  noDeviceText: {
    color: '#CBD8EE',
    fontSize: 14,
    fontWeight: '600',
  },
  fallbackScreen: {
    flex: 1,
    justifyContent: 'center',
    alignItems: 'center',
    paddingHorizontal: 28,
    gap: 10,
  },
  fallbackTitle: {
    color: '#F8FAFC',
    fontSize: 18,
    fontWeight: '700',
  },
  fallbackSubtitle: {
    color: '#94A3B8',
    fontSize: 13,
    textAlign: 'center',
  },
  fallbackBtn: {
    marginTop: 8,
    backgroundColor: '#1E88E5',
    paddingHorizontal: 18,
    paddingVertical: 10,
    borderRadius: 12,
  },
  fallbackBtnText: {
    color: '#FFFFFF',
    fontSize: 13,
    fontWeight: '700',
  },
});

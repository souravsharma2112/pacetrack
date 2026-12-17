import {
  NativeModules,
  PermissionsAndroid,
  Platform,
  Share,
} from 'react-native';

export interface SaveMomentResult {
  localUri: string;
  galleryUri: string | null;
  savedToGallery: boolean;
}

interface NativeMediaShareModule {
  shareImage: (
    imageUri: string,
    message: string,
    title: string
  ) => Promise<boolean>;
  saveToPermanentMomentFile: (
    sourceUri: string,
    workoutId: string
  ) => Promise<SaveMomentResult | string>;
}

const MediaShare = NativeModules.MediaShare as
  | NativeMediaShareModule
  | undefined;

export const shareService = {
  async shareMomentImage(params: {
    imageUri: string;
    message: string;
    title: string;
  }): Promise<void> {
    if (Platform.OS === 'android') {
      if (!MediaShare?.shareImage) {
        throw new Error(
          'Native image sharing module is not built into this APK yet. Please rebuild the Android app using "npx react-native run-android".'
        );
      }
      await MediaShare.shareImage(
        params.imageUri,
        params.message,
        params.title
      );
      return;
    }

    await Share.share({
      title: params.title,
      message: params.message,
      url: params.imageUri,
    });
  },

  async persistMomentImage(
    sourceUri: string,
    workoutId: string
  ): Promise<SaveMomentResult> {
    if (Platform.OS === 'android') {
      if (!MediaShare?.saveToPermanentMomentFile) {
        throw new Error(
          'Native moment save module is not built into this APK yet. Please rebuild the Android app using "npx react-native run-android".'
        );
      }

      if (typeof Platform.Version === 'number' && Platform.Version < 29) {
        await PermissionsAndroid.request(
          PermissionsAndroid.PERMISSIONS.WRITE_EXTERNAL_STORAGE
        ).catch(() => {});
      }

      const result = await MediaShare.saveToPermanentMomentFile(
        sourceUri,
        workoutId
      );
      if (typeof result === 'string') {
        return {
          localUri: result,
          galleryUri: null,
          savedToGallery: false,
        };
      }
      return result;
    }

    return {
      localUri: sourceUri,
      galleryUri: null,
      savedToGallery: false,
    };
  },
};

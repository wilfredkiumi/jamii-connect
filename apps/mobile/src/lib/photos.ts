import { ImageManipulator, SaveFormat } from 'expo-image-manipulator';
import * as ImagePicker from 'expo-image-picker';

/** Matches MAX_SHARED_PHOTO_BYTES on the API (1 MB). */
const MAX_BYTES = 1024 * 1024;
const LONG_EDGE = 1600;

export interface PickedPhoto {
  uri: string;
  width: number;
  height: number;
}

/**
 * Lets the member take or choose a photo, then shrinks it to a JPEG the API
 * accepts: 1600 px on the long edge, re-compressed until it is under 1 MB.
 */
export async function pickPhoto(options: { source: 'camera' | 'library'; square?: boolean }): Promise<PickedPhoto | null> {
  const pickerOptions: ImagePicker.ImagePickerOptions = {
    mediaTypes: ['images'],
    allowsEditing: options.square ?? false,
    aspect: options.square ? [1, 1] : undefined,
    quality: 1,
  };

  if (options.source === 'camera') {
    const permission = await ImagePicker.requestCameraPermissionsAsync();
    if (!permission.granted) return null;
  }

  const result =
    options.source === 'camera'
      ? await ImagePicker.launchCameraAsync(pickerOptions)
      : await ImagePicker.launchImageLibraryAsync(pickerOptions);
  if (result.canceled || !result.assets[0]) return null;

  const asset = result.assets[0];
  const resize =
    asset.width >= asset.height
      ? { width: Math.min(asset.width, LONG_EDGE) }
      : { height: Math.min(asset.height, LONG_EDGE) };

  for (const compress of [0.8, 0.65, 0.5]) {
    const context = ImageManipulator.manipulate(asset.uri).resize(resize);
    const image = await context.renderAsync();
    const saved = await image.saveAsync({ format: SaveFormat.JPEG, compress });
    const size = (await (await fetch(saved.uri)).blob()).size;
    if (size <= MAX_BYTES) return { uri: saved.uri, width: saved.width, height: saved.height };
  }
  throw new Error('That photo is too large. Please choose another.');
}

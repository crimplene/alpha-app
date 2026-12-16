import { beforeEach, expect, it, jest } from '@jest/globals';
import AsyncStorage from '@react-native-async-storage/async-storage';
import { loadAppTheme, saveAppTheme } from '../appearancePreferences';
import { loadDrawingPreferences } from '../drawingPreferences';

jest.mock('@react-native-async-storage/async-storage', () =>
  jest.requireActual('@react-native-async-storage/async-storage/jest/async-storage-mock'),
);

beforeEach(async () => {
  await AsyncStorage.clear();
});

it('ignores stored preferences that are not valid drawing options', async () => {
  await AsyncStorage.setItem(
    'drawing-preferences',
    JSON.stringify({ inkColor: '#ffffff', penWidth: 3 }),
  );

  await expect(loadDrawingPreferences()).resolves.toEqual({});
});

it('persists the selected theme and falls back for invalid values', async () => {
  await expect(loadAppTheme()).resolves.toBe('light');
  await saveAppTheme('dark');
  await expect(loadAppTheme()).resolves.toBe('dark');

  await AsyncStorage.setItem('app-theme', 'invalid');
  await expect(loadAppTheme()).resolves.toBe('light');
});

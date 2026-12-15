import AsyncStorage from '@react-native-async-storage/async-storage';

export type AppTheme = 'light' | 'dark';

const STORAGE_KEY = 'app-theme';

export const loadAppTheme = async (): Promise<AppTheme> => {
  const storedTheme = await AsyncStorage.getItem(STORAGE_KEY);
  return storedTheme === 'dark' ? 'dark' : 'light';
};

export const saveAppTheme = (theme: AppTheme) =>
  AsyncStorage.setItem(STORAGE_KEY, theme);

import i18n from 'i18next';
import { initReactI18next } from 'react-i18next';
import AsyncStorage from '@react-native-async-storage/async-storage';

import en from './locales/en.json';
import uk from './locales/uk.json';
import ru from './locales/ru.json';
import pl from './locales/pl.json';
import de from './locales/de.json';

export const LANGUAGES = [
  { code: 'en', label: 'English' },
  { code: 'uk', label: 'Українська' },
  { code: 'ru', label: 'Русский' },
  { code: 'pl', label: 'Polski' },
  { code: 'de', label: 'Deutsch' },
];

const STORAGE_KEY = 'app-language';
const supported = LANGUAGES.map((l) => l.code);

// Стартовый язык приложения — английский. Другие языки выбираются вручную
// (экран выбора языка и настройки). Язык устройства больше не подставляется.
export const DEFAULT_LANGUAGE = 'en';

i18n.use(initReactI18next).init({
  resources: {
    en: { translation: en },
    uk: { translation: uk },
    ru: { translation: ru },
    pl: { translation: pl },
    de: { translation: de },
  },
  lng: DEFAULT_LANGUAGE,
  fallbackLng: 'en',
  interpolation: { escapeValue: false },
  compatibilityJSON: 'v4',
});

AsyncStorage.getItem(STORAGE_KEY).then((saved) => {
  if (saved && supported.includes(saved)) i18n.changeLanguage(saved);
});

export async function setLanguage(code: string) {
  await AsyncStorage.setItem(STORAGE_KEY, code);
  await i18n.changeLanguage(code);
}
export async function hasChosenLanguage() {
  const saved = await AsyncStorage.getItem(STORAGE_KEY);
  return saved !== null;
}

export async function clearSavedLanguage() {
  await AsyncStorage.removeItem(STORAGE_KEY);
  await i18n.changeLanguage(DEFAULT_LANGUAGE);
}
export default i18n;

import type { Messages } from '../types';
import type { Locale } from '../config';

import en from './en';

// Only served locales are loaded (see `locales` in ../config.ts). English is
// the only one today: to add a language, translate en.ts into <code>.ts,
// import it here and add it to the map.
export const messages: Record<Locale, Messages> = {
  en,
};

export function getMessages(locale: Locale): Messages {
  return messages[locale] ?? messages.en;
}

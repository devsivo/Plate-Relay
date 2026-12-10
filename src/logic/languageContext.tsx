import React, { createContext, useContext } from 'react';
import type { Language } from '../types';
import { TRANSLATIONS, UI_COPY, type TranslationPack, type UiCopyPack } from '../data/translations';

interface LanguageContextValue {
  language: Language;
  t: TranslationPack;
  copy: UiCopyPack;
}

const LanguageContext = createContext<LanguageContextValue>({
  language: 'en',
  t: TRANSLATIONS.en,
  copy: UI_COPY.en,
});

export const LanguageProvider: React.FC<{
  language: Language;
  children: React.ReactNode;
}> = ({ language, children }) => {
  const value: LanguageContextValue = {
    language,
    t: TRANSLATIONS[language],
    copy: UI_COPY[language],
  };
  return <LanguageContext.Provider value={value}>{children}</LanguageContext.Provider>;
};

export function useLanguageCopy(): LanguageContextValue {
  return useContext(LanguageContext);
}

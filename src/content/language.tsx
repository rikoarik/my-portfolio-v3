import { createContext, useContext, useLayoutEffect, useState, type ReactNode } from 'react';
import translations from '../../content/id.json' with { type: 'json' };

type Language = 'en' | 'id';
const key = 'arik.language';
const dictionary = new Map<string, string>(Object.entries(translations));
const english = (text: string) => text;
const indonesian = (text: string) => dictionary.get(text) ?? text;
const LanguageContext = createContext({ language: 'en' as Language, t: english, toggle: () => {} });

export function LanguageProvider({ children }: { children: ReactNode }) {
  const [language, setLanguage] = useState<Language>(() => {
    if (typeof window === 'undefined') return 'en';
    try { return localStorage.getItem(key) === 'id' ? 'id' : 'en'; }
    catch { return 'en'; }
  });
  useLayoutEffect(() => {
    document.documentElement.lang = language;
    try { localStorage.setItem(key, language); } catch { /* Storage may be disabled. */ }
  }, [language]);
  const toggle = () => setLanguage(current => current === 'en' ? 'id' : 'en');
  return <LanguageContext.Provider value={{ language, toggle, t: language === 'id' ? indonesian : english }}>
    {children}
  </LanguageContext.Provider>;
}

export function useLanguage() {
  return useContext(LanguageContext);
}

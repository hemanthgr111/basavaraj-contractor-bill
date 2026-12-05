import { createContext, useContext, useState, useEffect } from 'react';
import type { Lang } from '../types';
import { kn, en } from './strings';

type Ctx = { lang: Lang; t: (k: string) => string; toggle: () => void; setLang: (l: Lang) => void };
const I18nCtx = createContext<Ctx>(null as any);

export function I18nProvider({ children }: { children: React.ReactNode }) {
  const [lang, setLang] = useState<Lang>(() => (localStorage.getItem('lang') as Lang) || 'kn');
  useEffect(() => { localStorage.setItem('lang', lang); document.documentElement.lang = lang; }, [lang]);
  const dict = lang === 'kn' ? kn : en;
  const t = (k: string) => dict[k] || en[k] || k;
  const toggle = () => setLang(l => l === 'kn' ? 'en' : 'kn');
  return <I18nCtx.Provider value={{ lang, t, toggle, setLang }}>{children}</I18nCtx.Provider>;
}
export const useI18n = () => useContext(I18nCtx);

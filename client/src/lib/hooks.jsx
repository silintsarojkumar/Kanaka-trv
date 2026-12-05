import { createContext, useContext, useEffect, useState, useCallback } from 'react';
import { api } from './api.js';
import { CheckCircle2, AlertCircle } from 'lucide-react';

export function useFetch(path) {
  const [s, setS] = useState({ data: null, loading: true, error: null });
  useEffect(() => {
    let on = true;
    setS((x) => ({ ...x, loading: true, error: null }));
    api(path).then((data) => on && setS({ data, loading: false, error: null })).catch((e) => on && setS({ data: null, loading: false, error: e.message }));
    return () => { on = false; };
  }, [path]);
  return s;
}

const SettingsCtx = createContext({});
export function SettingsProvider({ children }) {
  const [settings, setSettings] = useState({
    businessName: 'Kanaka Travels', phone: '9449534330', whatsapp: '919449534330', tagline: 'Bus & Taxi Travel in Mysuru, Karnataka',
    address: '345/A, 11th Cross Road, Vivekanandana Nagar, Block G, Ramakrishnanagar, Mysuru, Karnataka 570034, India',
    mapsUrl: 'https://www.google.com/maps/place/Kanaka+travels/@12.2766922,76.62014,17z/',
    mapsEmbedUrl: 'https://www.google.com/maps?q=12.2766922,76.62014&z=17&output=embed',
    heroHeadline: 'Reliable Bus & Taxi Travel Across Your Journey', heroSubtext: '', whyChoose: [],
  });
  const [ready, setReady] = useState(false);
  useEffect(() => { api('/settings').then((s) => setSettings((p) => ({ ...p, ...s }))).catch(() => {}).finally(() => setReady(true)); }, []);
  return <SettingsCtx.Provider value={{ settings, setSettings, ready }}>{children}</SettingsCtx.Provider>;
}
export const useSettings = () => useContext(SettingsCtx);

const ToastCtx = createContext(() => {});
export function ToastProvider({ children }) {
  const [list, setList] = useState([]);
  const push = useCallback((message, type = 'success') => {
    const id = Math.random();
    setList((l) => [...l, { id, message, type }]);
    setTimeout(() => setList((l) => l.filter((t) => t.id !== id)), 4000);
  }, []);
  return (
    <ToastCtx.Provider value={push}>
      {children}
      <div className="fixed bottom-4 left-1/2 z-[100] flex w-[92%] max-w-sm -translate-x-1/2 flex-col gap-2" role="status" aria-live="polite">
        {list.map((t) => (
          <div key={t.id} className={`flex items-start gap-2 rounded-xl px-4 py-3 text-sm font-medium text-white shadow-lg ${t.type === 'error' ? 'bg-red-600' : 'bg-navy'}`}>
            {t.type === 'error' ? <AlertCircle size={18} className="mt-0.5 shrink-0" /> : <CheckCircle2 size={18} className="mt-0.5 shrink-0 text-gold" />}
            {t.message}
          </div>
        ))}
      </div>
    </ToastCtx.Provider>
  );
}
export const useToast = () => useContext(ToastCtx);

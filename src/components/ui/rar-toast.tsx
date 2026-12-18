import { useEffect, useState, type CSSProperties, type ReactNode } from 'react';
import { createPortal } from 'react-dom';
import { useLanguageCopy } from '../../logic/languageContext';

export type ToastType = 'default' | 'success' | 'error' | 'warning' | 'info' | 'loading' | 'celebration';
type ToastItem = { id: number; type: ToastType; title: ReactNode; description?: ReactNode; duration: number; exiting?: boolean };

let nextId = 1;
let lastEmissionKey = '';
let lastEmissionAt = 0;

const getToastText = (value: ReactNode): string => {
  if (typeof value === 'string' || typeof value === 'number') return String(value);
  if (value == null || typeof value === 'boolean') return '';
  return '[rich-content]';
};

const emit = (type: ToastType, title: ReactNode, description?: ReactNode, duration = 4200) => {
  const now = Date.now();
  const emissionKey = [type, getToastText(title), getToastText(description)].join('|');
  if (emissionKey === lastEmissionKey && now - lastEmissionAt < 1200) {
    return nextId - 1;
  }
  lastEmissionKey = emissionKey;
  lastEmissionAt = now;

  const id = nextId++;
  if (typeof window !== 'undefined') {
    window.dispatchEvent(new CustomEvent<ToastItem>('plate-relay:toast', { detail: { id, type, title, description, duration } }));
  }
  return id;
};

const typed = (type: ToastType) => (title: ReactNode, options?: { description?: ReactNode; duration?: number }) =>
  emit(type, title, options?.description, options?.duration);
export const toast = Object.assign(
  typed('default'),
  {
    success: typed('success'),
    error: typed('error'),
    warning: typed('warning'),
    info: typed('info'),
    loading: (title: ReactNode, options?: { description?: ReactNode }) => typed('loading')(title, { ...options, duration: 0 }),
    celebrate: (title: ReactNode, description?: ReactNode) => emit('celebration', title, description, 4000),
    dismiss: (id?: number) => {
      if (typeof window !== 'undefined') window.dispatchEvent(new CustomEvent('plate-relay:toast-dismiss', { detail: id }));
    },
  },
);

const iconFor: Record<ToastType, string> = {
  default: '✦', success: '✓', error: '×', warning: '!', info: 'i', loading: '◌', celebration: '★',
};

export function Toaster({ position = 'top-center' }: { position?: 'top-center' | 'top-right' | 'bottom-right' }) {
  const { translate } = useLanguageCopy();
  const [items, setItems] = useState<ToastItem[]>([]);
  useEffect(() => {
    const add = (event: Event) => {
      const item = (event as CustomEvent<ToastItem>).detail;
      setItems(current => {
        const keep = current.filter(entry => entry.id !== item.id &&
          !(item.type === 'celebration' && entry.type === 'celebration'));
        return [...keep, item].slice(-3);
      });
      if (item.duration > 0) window.setTimeout(() => {
        setItems((current) => current.map((entry) => entry.id === item.id ? { ...entry, exiting: true } : entry));
        window.setTimeout(() => setItems((current) => current.filter((entry) => entry.id !== item.id)), 260);
      }, item.duration);
    };
    const dismiss = (event: Event) => {
      const id = (event as CustomEvent<number | undefined>).detail;
      setItems((current) => current.map((entry) => id == null || entry.id === id ? { ...entry, exiting: true } : entry));
      window.setTimeout(() => setItems((current) => id == null ? [] : current.filter((entry) => entry.id !== id)), 260);
    };
    window.addEventListener('plate-relay:toast', add);
    window.addEventListener('plate-relay:toast-dismiss', dismiss);
    return () => {
      window.removeEventListener('plate-relay:toast', add);
      window.removeEventListener('plate-relay:toast-dismiss', dismiss);
    };
  }, []);
  if (typeof document === 'undefined') return null;
  return createPortal(
    <>
      {items.some((item) => item.type === 'celebration') && (
        <div className="pr-rare-celebration-screen" aria-hidden="true">
          {Array.from({ length: 28 }, (_, index) => (
            <i key={index} style={{ '--burst-x': `${Math.cos((index / 28) * Math.PI * 2) * (150 + (index % 5) * 45)}px`, '--burst-y': `${Math.sin((index / 28) * Math.PI * 2) * (120 + (index % 4) * 55)}px`, '--burst-delay': `${(index % 7) * 22}ms` } as CSSProperties} />
          ))}
        </div>
      )}
      <div className={`pr-rare-toaster pr-rare-toaster--${position}`} aria-live="polite" aria-atomic="false">
      {items.map((item) => (
        <div key={item.id} className={`pr-rare-toast pr-rare-toast--${item.type}${item.exiting ? ' pr-rare-toast--exit' : ''}`} role={item.type === 'error' ? 'alert' : 'status'} aria-hidden={item.exiting || undefined}>
          {item.type === 'celebration' && <div className="pr-rare-burst" aria-hidden="true">{Array.from({ length: 18 }, (_, index) => <i key={index} style={{ '--burst-angle': `${index * 20}deg`, '--burst-distance': `${42 + (index % 4) * 13}px` } as CSSProperties} />)}</div>}
          <span className="pr-rare-toast-icon" aria-hidden="true">{iconFor[item.type]}</span>
          <div className="pr-rare-toast-copy">
            <p>{typeof item.title === 'string' ? translate(item.title) : item.title}</p>
            {item.description && <span>{typeof item.description === 'string' ? translate(item.description) : item.description}</span>}
          </div>
          <button type="button" aria-label={translate("Dismiss notification")} onClick={(event) => { event.preventDefault(); event.stopPropagation(); toast.dismiss(item.id); }}>×</button>
        </div>
      ))}
      </div>
    </>,
    document.body,
  );
}

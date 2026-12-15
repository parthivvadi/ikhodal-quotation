import { Minus, Plus, X } from 'lucide-react';
import { useEffect, useId, useRef, useState, useSyncExternalStore, type ButtonHTMLAttributes, type ReactNode } from 'react';
import { num, parseAmount } from '../lib/format';
import { tr, type Key } from '../lib/i18n';
import { useSettings } from '../lib/store';

export const cx = (...c: (string | false | null | undefined)[]) => c.filter(Boolean).join(' ');

export function useT() {
  const lang = useSettings().uiLang;
  return { lang, t: (k: Key, v?: Record<string, string | number>) => tr(lang, k, v) };
}

// ---------- Button ----------
type BtnProps = ButtonHTMLAttributes<HTMLButtonElement> & {
  variant?: 'primary' | 'gold' | 'ghost' | 'outline' | 'danger' | 'dark-ghost';
  size?: 'sm' | 'md' | 'lg';
  icon?: ReactNode;
  iconOnly?: boolean;
};
export function Button({ variant = 'outline', size = 'md', icon, iconOnly, className, children, type = 'button', ...rest }: BtnProps) {
  return (
    <button type={type} className={cx('btn', `btn-${variant}`, `btn-${size}`, iconOnly && 'btn-icon', className)} {...rest}>
      {icon}
      {children && <span className="btn-label">{children}</span>}
    </button>
  );
}

// ---------- Field ----------
export function Field({ label, hint, error, optional, children, className }: { label: ReactNode; hint?: ReactNode; error?: string; optional?: boolean; children: (id: string) => ReactNode; className?: string }) {
  const id = useId();
  const { t } = useT();
  return (
    <div className={cx('field', error && 'has-error', className)}>
      <label htmlFor={id} className="field-label">
        {label}
        {optional && <span className="field-opt"> · {t('f.optional')}</span>}
      </label>
      {children(id)}
      {error ? (
        <div className="field-error" role="alert">
          {error}
        </div>
      ) : hint ? (
        <div className="field-hint">{hint}</div>
      ) : null}
    </div>
  );
}

/** ₹ amount input that accepts "1,50,000" and shows grouping when not focused. */
export function MoneyInput({ value, onChange, id, placeholder, className, 'aria-label': ariaLabel }: { value: number; onChange: (n: number) => void; id?: string; placeholder?: string; className?: string; 'aria-label'?: string }) {
  const [focus, setFocus] = useState(false);
  const [text, setText] = useState(value ? String(value) : '');
  useEffect(() => {
    if (!focus) setText(value ? String(value) : '');
  }, [value, focus]);
  return (
    <div className={cx('money', className)}>
      <span className="money-sym">₹</span>
      <input
        id={id}
        aria-label={ariaLabel}
        className="input"
        inputMode="numeric"
        placeholder={placeholder ?? '0'}
        value={focus ? text : value ? num(value) : ''}
        onFocus={(e) => {
          setFocus(true);
          setText(value ? String(value) : '');
          requestAnimationFrame(() => e.target.select());
        }}
        onBlur={() => setFocus(false)}
        onChange={(e) => {
          const clean = e.target.value.replace(/[^\d]/g, '');
          setText(clean);
          onChange(parseAmount(clean));
        }}
      />
    </div>
  );
}

export function NumberInput({ value, onChange, min = 0, max, id, suffix, className, 'aria-label': ariaLabel }: { value: number; onChange: (n: number) => void; min?: number; max?: number; id?: string; suffix?: string; className?: string; 'aria-label'?: string }) {
  const [text, setText] = useState(String(value));
  useEffect(() => setText(String(value)), [value]);
  return (
    <div className={cx('numin', className)}>
      <input
        id={id}
        aria-label={ariaLabel}
        className="input"
        inputMode="decimal"
        value={text}
        onChange={(e) => {
          const v = e.target.value.replace(/[^\d.]/g, '');
          setText(v);
          let n = Number(v) || 0;
          n = Math.max(min, max !== undefined ? Math.min(max, n) : n);
          onChange(n);
        }}
        onBlur={() => setText(String(value))}
      />
      {suffix && <span className="numin-suffix">{suffix}</span>}
    </div>
  );
}

export function Stepper({ value, onChange, min = 1, max = 99, label }: { value: number; onChange: (n: number) => void; min?: number; max?: number; label?: string }) {
  return (
    <div className="stepper" role="group" aria-label={label}>
      <button type="button" aria-label="−" onClick={() => onChange(Math.max(min, value - 1))} disabled={value <= min}>
        <Minus size={15} />
      </button>
      <span aria-live="polite">{value}</span>
      <button type="button" aria-label="+" onClick={() => onChange(Math.min(max, value + 1))} disabled={value >= max}>
        <Plus size={15} />
      </button>
    </div>
  );
}

export function Switch({ checked, onChange, label, hint }: { checked: boolean; onChange: (v: boolean) => void; label: ReactNode; hint?: ReactNode }) {
  return (
    <label className="switch-row">
      <span className="switch-text">
        <span className="switch-label">{label}</span>
        {hint && <span className="switch-hint">{hint}</span>}
      </span>
      <input type="checkbox" className="switch-input" checked={checked} onChange={(e) => onChange(e.target.checked)} />
      <span className="switch" aria-hidden />
    </label>
  );
}

export function Segmented<T extends string | number>({ value, onChange, options, size = 'md', className, label }: { value: T; onChange: (v: T) => void; options: { value: T; label: ReactNode }[]; size?: 'sm' | 'md'; className?: string; label?: string }) {
  return (
    <div className={cx('seg', `seg-${size}`, className)} role="radiogroup" aria-label={label}>
      {options.map((o) => (
        <button key={String(o.value)} type="button" role="radio" aria-checked={o.value === value} className={cx(o.value === value && 'on')} onClick={() => onChange(o.value)}>
          {o.label}
        </button>
      ))}
    </div>
  );
}

// ---------- Modal ----------
export function Modal({ open, onClose, title, children, footer, wide }: { open: boolean; onClose: () => void; title?: ReactNode; children: ReactNode; footer?: ReactNode; wide?: boolean }) {
  const ref = useRef<HTMLDivElement>(null);
  useEffect(() => {
    if (!open) return;
    const onKey = (e: KeyboardEvent) => e.key === 'Escape' && onClose();
    document.addEventListener('keydown', onKey);
    const prev = document.body.style.overflow;
    document.body.style.overflow = 'hidden';
    setTimeout(() => ref.current?.querySelector<HTMLElement>('input, textarea, button:not(.modal-x)')?.focus(), 30);
    return () => {
      document.removeEventListener('keydown', onKey);
      document.body.style.overflow = prev;
    };
  }, [open, onClose]);
  if (!open) return null;
  return (
    <div className="modal-back" onMouseDown={(e) => e.target === e.currentTarget && onClose()}>
      <div className={cx('modal', wide && 'modal-wide')} role="dialog" aria-modal="true" ref={ref}>
        <div className="modal-head">
          {title && <h2 className="modal-title">{title}</h2>}
          <button className="modal-x" onClick={onClose} aria-label="Close">
            <X size={18} />
          </button>
        </div>
        <div className="modal-body">{children}</div>
        {footer && <div className="modal-foot">{footer}</div>}
      </div>
    </div>
  );
}

// ---------- Confirm (promise based) ----------
type Ask = { message: string; danger?: boolean; resolve: (v: boolean) => void } | null;
let ask: Ask = null;
const askSubs = new Set<() => void>();
export function confirmAsk(message: string, danger = false) {
  return new Promise<boolean>((resolve) => {
    ask = { message, danger, resolve };
    askSubs.forEach((f) => f());
  });
}
export function ConfirmHost() {
  const cur = useSyncExternalStore(
    (f) => {
      askSubs.add(f);
      return () => askSubs.delete(f);
    },
    () => ask,
  );
  const { t } = useT();
  const done = (v: boolean) => {
    cur?.resolve(v);
    ask = null;
    askSubs.forEach((f) => f());
  };
  return (
    <Modal
      open={!!cur}
      onClose={() => done(false)}
      footer={
        <>
          <Button variant="ghost" onClick={() => done(false)}>
            {t('act.cancel')}
          </Button>
          <Button variant={cur?.danger ? 'danger' : 'primary'} onClick={() => done(true)}>
            {cur?.danger ? t('act.delete') : t('act.confirm')}
          </Button>
        </>
      }
    >
      <p className="confirm-msg">{cur?.message}</p>
    </Modal>
  );
}

// ---------- Toasts ----------
let toasts: { id: number; text: string }[] = [];
const toastSubs = new Set<() => void>();
export function toast(text: string) {
  const id = Date.now() + Math.random();
  toasts = [...toasts, { id, text }];
  toastSubs.forEach((f) => f());
  setTimeout(() => {
    toasts = toasts.filter((x) => x.id !== id);
    toastSubs.forEach((f) => f());
  }, 2800);
}
export function ToastHost() {
  const list = useSyncExternalStore(
    (f) => {
      toastSubs.add(f);
      return () => toastSubs.delete(f);
    },
    () => toasts,
  );
  return (
    <div className="toasts no-print" aria-live="polite">
      {list.map((x) => (
        <div className="toast" key={x.id}>
          {x.text}
        </div>
      ))}
    </div>
  );
}

export function Empty({ icon, title, sub, action }: { icon: ReactNode; title: string; sub?: string; action?: ReactNode }) {
  return (
    <div className="empty">
      <div className="empty-ico">{icon}</div>
      <div className="empty-title">{title}</div>
      {sub && <div className="empty-sub">{sub}</div>}
      {action}
    </div>
  );
}

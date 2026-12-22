import { createContext, useCallback, useContext, useState, type ReactNode } from 'react';
import { FiAlertTriangle, FiCheckCircle, FiInfo, FiX, FiXCircle } from 'react-icons/fi';
import type { NotificationTone } from '../components/common/Notifications';

interface ToastItem {
  id: string;
  tone: NotificationTone;
  title: string;
  message?: string;
}

interface ToastContextValue {
  notify: (toast: Omit<ToastItem, 'id'>) => void;
  dismiss: (id: string) => void;
}

const ToastContext = createContext<ToastContextValue | undefined>(undefined);

const iconMap: Record<NotificationTone, { Icon: typeof FiInfo; color: string }> = {
  success: { Icon: FiCheckCircle, color: 'var(--nb-success)' },
  warning: { Icon: FiAlertTriangle, color: 'var(--nb-gold)' },
  danger: { Icon: FiXCircle, color: 'var(--nb-danger)' },
  info: { Icon: FiInfo, color: 'var(--nb-navy)' },
};

export function ToastProvider({ children }: { children: ReactNode }) {
  const [toasts, setToasts] = useState<ToastItem[]>([]);

  const dismiss = useCallback((id: string) => {
    setToasts((prev) => prev.filter((item) => item.id !== id));
  }, []);

  const notify = useCallback(
    ({ tone, title, message }: Omit<ToastItem, 'id'>) => {
      const id = `${Date.now()}-${Math.random().toString(36).slice(2, 8)}`;
      setToasts((prev) => [...prev.slice(-3), { id, tone, title, message }]);
      window.setTimeout(() => {
        dismiss(id);
      }, 4200);
    },
    [dismiss]
  );

  return (
    <ToastContext.Provider value={{ notify, dismiss }}>
      {children}
      <div className="nb-toast-stack" aria-live="polite" aria-atomic="true">
        {toasts.map((toast) => {
          const { Icon, color } = iconMap[toast.tone];
          return (
            <div key={toast.id} className={`nb-toast-item nb-toast-${toast.tone}`}>
              <div className="d-flex align-items-start gap-2">
                <Icon size={18} className="flex-shrink-0 mt-1" style={{ color }} />
                <div className="flex-grow-1 small">
                  <div className="fw-semibold" style={{ color: 'var(--nb-text)' }}>
                    {toast.title}
                  </div>
                  {toast.message && <div className="text-muted mt-1">{toast.message}</div>}
                </div>
                <button
                  type="button"
                  className="btn btn-sm btn-nb-ghost p-1"
                  aria-label="Close notification"
                  onClick={() => dismiss(toast.id)}
                >
                  <FiX size={14} />
                </button>
              </div>
            </div>
          );
        })}
      </div>
    </ToastContext.Provider>
  );
}

export function useToast(): ToastContextValue {
  const ctx = useContext(ToastContext);
  if (!ctx) {
    throw new Error('useToast must be used within a ToastProvider');
  }
  return ctx;
}

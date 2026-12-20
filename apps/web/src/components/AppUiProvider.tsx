'use client';

import {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useMemo,
  useState,
  type ReactNode,
} from 'react';
import type { Property } from '../lib/api/types';
import {
  getStoredSavedPropertyLists,
  type StoredSavedPropertyList,
} from '../lib/savedListsStorage';
import { IconCheck, IconClose } from './Icons';

export interface ToastMessage {
  id: number;
  text: string;
  tone?: 'default' | 'error';
}

interface AppUiContextValue {
  showToast: (text: string, tone?: 'default' | 'error') => void;
  savedLists: StoredSavedPropertyList[];
  refreshSavedLists: () => void;
  isListsDrawerOpen: boolean;
  openListsDrawer: () => void;
  closeListsDrawer: () => void;
  compareList: Property[];
  isCompared: (propertyId: string) => boolean;
  toggleCompare: (property: Property) => void;
  removeCompare: (propertyId: string) => void;
  clearCompare: () => void;
  isCompareModalOpen: boolean;
  openCompareModal: () => void;
  closeCompareModal: () => void;
  whatsappDigits: string;
  businessName: string;
}

const AppUiContext = createContext<AppUiContextValue | null>(null);

const MAX_COMPARE = 3;

export function AppUiProvider({
  children,
  whatsappDigits = '',
  businessName = 'Liseth Valladares',
}: {
  children: ReactNode;
  whatsappDigits?: string;
  businessName?: string;
}) {
  const [toasts, setToasts] = useState<ToastMessage[]>([]);
  const [savedLists, setSavedLists] = useState<StoredSavedPropertyList[]>([]);
  const [isListsDrawerOpen, setIsListsDrawerOpen] = useState(false);
  const [compareList, setCompareList] = useState<Property[]>([]);
  const [isCompareModalOpen, setIsCompareModalOpen] = useState(false);

  const refreshSavedLists = useCallback(() => {
    setSavedLists(getStoredSavedPropertyLists());
  }, []);

  useEffect(() => {
    refreshSavedLists();
    const onStorage = () => refreshSavedLists();
    window.addEventListener('storage', onStorage);
    return () => window.removeEventListener('storage', onStorage);
  }, [refreshSavedLists]);

  const showToast = useCallback((text: string, tone: 'default' | 'error' = 'default') => {
    const id = Date.now() + Math.floor(Math.random() * 1000);
    setToasts((prev) => [...prev.slice(-2), { id, text, tone }]);
    window.setTimeout(() => {
      setToasts((prev) => prev.filter((item) => item.id !== id));
    }, 3200);
  }, []);

  const isCompared = useCallback(
    (propertyId: string) => compareList.some((item) => item.id === propertyId),
    [compareList],
  );

  const toggleCompare = useCallback(
    (property: Property) => {
      setCompareList((prev) => {
        if (prev.some((item) => item.id === property.id)) {
          showToast('Propiedad quitada del comparador.');
          return prev.filter((item) => item.id !== property.id);
        }
        if (prev.length >= MAX_COMPARE) {
          showToast(`Puedes comparar hasta ${MAX_COMPARE} propiedades a la vez.`, 'error');
          return prev;
        }
        showToast('Añadida al comparador.');
        return [...prev, property];
      });
    },
    [showToast],
  );

  const removeCompare = useCallback((propertyId: string) => {
    setCompareList((prev) => {
      const next = prev.filter((item) => item.id !== propertyId);
      if (next.length === 0) setIsCompareModalOpen(false);
      return next;
    });
  }, []);

  const clearCompare = useCallback(() => {
    setCompareList([]);
    setIsCompareModalOpen(false);
  }, []);

  const value = useMemo<AppUiContextValue>(
    () => ({
      showToast,
      savedLists,
      refreshSavedLists,
      isListsDrawerOpen,
      openListsDrawer: () => {
        refreshSavedLists();
        setIsListsDrawerOpen(true);
      },
      closeListsDrawer: () => setIsListsDrawerOpen(false),
      compareList,
      isCompared,
      toggleCompare,
      removeCompare,
      clearCompare,
      isCompareModalOpen,
      openCompareModal: () => setIsCompareModalOpen(true),
      closeCompareModal: () => setIsCompareModalOpen(false),
      whatsappDigits,
      businessName,
    }),
    [
      showToast,
      savedLists,
      refreshSavedLists,
      isListsDrawerOpen,
      compareList,
      isCompared,
      toggleCompare,
      removeCompare,
      clearCompare,
      isCompareModalOpen,
      whatsappDigits,
      businessName,
    ],
  );

  return (
    <AppUiContext.Provider value={value}>
      {children}
      {toasts.length > 0 && (
        <div className="toast-stack" role="status" aria-live="polite">
          {toasts.map((toast) => (
            <div
              key={toast.id}
              className={`toast-item${toast.tone === 'error' ? ' is-error' : ''}`}
            >
              {toast.tone === 'error' ? <IconClose size={16} /> : <IconCheck size={16} />}
              <span>{toast.text}</span>
            </div>
          ))}
        </div>
      )}
    </AppUiContext.Provider>
  );
}

export function useAppUi(): AppUiContextValue {
  const ctx = useContext(AppUiContext);
  if (!ctx) {
    return {
      showToast: () => undefined,
      savedLists: [],
      refreshSavedLists: () => undefined,
      isListsDrawerOpen: false,
      openListsDrawer: () => undefined,
      closeListsDrawer: () => undefined,
      compareList: [],
      isCompared: () => false,
      toggleCompare: () => undefined,
      removeCompare: () => undefined,
      clearCompare: () => undefined,
      isCompareModalOpen: false,
      openCompareModal: () => undefined,
      closeCompareModal: () => undefined,
      whatsappDigits: '',
      businessName: 'Liseth Valladares',
    };
  }
  return ctx;
}

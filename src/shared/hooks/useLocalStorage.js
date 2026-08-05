import { useState, useCallback } from "react";

/**
 * Hook para persistir estado en localStorage.
 * IMPORTANTE: Usa removeValue() para limpiar solo esta key,
 * NUNCA uses localStorage.clear() que borraria tokens de Supabase.
 */
export function useLocalStorage(key, initialValue) {
  const [storedValue, setStoredValue] = useState(() => {
    try {
      const item = window.localStorage.getItem(key);
      return item ? JSON.parse(item) : initialValue;
    } catch (err) {
      console.warn(`useLocalStorage (${key}): No se pudo leer del localStorage, usando valor inicial:`, err.message);
      return initialValue;
    }
  });

  const setValue = useCallback(
    (value) => {
      try {
        const valueToStore = value instanceof Function ? value(storedValue) : value;
        setStoredValue(valueToStore);
        window.localStorage.setItem(key, JSON.stringify(valueToStore));
      } catch (err) {
        console.error(`Error guardando en localStorage (${key}):`, err);
      }
    },
    [key, storedValue],
  );

  const removeValue = useCallback(() => {
    try {
      window.localStorage.removeItem(key);
      setStoredValue(initialValue);
    } catch (err) {
      console.error(`Error eliminando de localStorage (${key}):`, err);
    }
  }, [key, initialValue]);

  // clearStorage ahora solo limpia esta key, NO todo el localStorage
  const clearValue = useCallback(() => {
    try {
      window.localStorage.removeItem(key);
      setStoredValue(initialValue);
    } catch (err) {
      console.error(`Error limpiando localStorage (${key}):`, err);
    }
  }, [key, initialValue]);

  return [storedValue, setValue, removeValue, clearValue];
}

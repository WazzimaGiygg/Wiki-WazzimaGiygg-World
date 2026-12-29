import { useState, useEffect } from 'react';

/**
 * Delays updating a value until the user stops changing it for `delayMs`.
 * Reduces unnecessary Firestore queries and re-renders during typing.
 */
export function useDebounce<T>(value: T, delayMs = 300): T {
  const [debounced, setDebounced] = useState<T>(value);

  useEffect(() => {
    const timer = setTimeout(() => {
      setDebounced(value);
    }, delayMs);

    return () => {
      clearTimeout(timer);
    };
  }, [value, delayMs]);

  return debounced;
}

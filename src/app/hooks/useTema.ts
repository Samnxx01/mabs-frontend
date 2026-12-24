/** Tema claro/oscuro: estado del documento y preferencia guardada (cookie `theme`). */
import { useState } from 'react';
import { guardarTema } from '@/app/providers/TemaProvider';

export type Tema = 'light' | 'dark';

export function useTema() {
  // El tema inicial se lee del documento al crear el estado (sin efecto de sincronización posterior).
  const [theme, setTheme] = useState<Tema>(() => (
    typeof document !== 'undefined' && document.documentElement.classList.contains('dark') ? 'dark' : 'light'
  ));

  const toggleTheme = (): void => {
    const nuevo: Tema = theme === 'light' ? 'dark' : 'light';
    document.documentElement.classList.toggle('dark', nuevo === 'dark');
    guardarTema(nuevo);
    setTheme(nuevo);
  };

  return { theme, toggleTheme };
}

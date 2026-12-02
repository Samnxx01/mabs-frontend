/** Tema claro/oscuro: estado del documento y preferencia guardada. */
import { useEffect, useState } from 'react';

export type Tema = 'light' | 'dark';

export function useTema() {
  const [theme, setTheme] = useState<Tema>('light');

  useEffect(() => {
    setTheme(document.documentElement.classList.contains('dark') ? 'dark' : 'light');
  }, []);

  const toggleTheme = (): void => {
    const nuevo: Tema = theme === 'light' ? 'dark' : 'light';
    document.documentElement.classList.toggle('dark', nuevo === 'dark');
    localStorage.setItem('theme', nuevo);
    setTheme(nuevo);
  };

  return { theme, toggleTheme };
}

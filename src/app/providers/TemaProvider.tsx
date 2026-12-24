/**
 * Proveedor de tema claro/oscuro/sistema.
 *
 * Reemplaza a `next-themes`: ese paquete renderiza un `<script>` dentro del árbol de React y React 19 lo reporta como
 * error en consola. Aquí no se renderiza ningún script: el tema inicial se aplica antes del primer pintado con el
 * script estático de `index.html` y este proveedor solo mantiene el estado y la clase `dark` del `<html>`.
 *
 * La preferencia se guarda en una cookie (`theme`), no en localStorage. Es una preferencia visual sin datos
 * personales; `SameSite=Lax` y un año de vigencia.
 */
import { createContext, useCallback, useContext, useEffect, useMemo, useState, type ReactNode } from 'react';

export type PreferenciaTema = 'light' | 'dark' | 'system';

const COOKIE_TEMA = 'theme';
const UN_ANIO_SEGUNDOS = 60 * 60 * 24 * 365;
const CONSULTA_OSCURO = '(prefers-color-scheme: dark)';

interface ContextoTema {
  theme: PreferenciaTema;
  resolvedTheme: 'light' | 'dark';
  systemTheme: 'light' | 'dark';
  themes: PreferenciaTema[];
  setTheme: (tema: PreferenciaTema | ((anterior: PreferenciaTema) => PreferenciaTema)) => void;
}

const TEMAS: PreferenciaTema[] = ['light', 'dark', 'system'];

const esTema = (valor: unknown): valor is PreferenciaTema => TEMAS.includes(valor as PreferenciaTema);

/** Lee la preferencia guardada en la cookie; devuelve null si no existe o no es válida. */
export const leerTemaGuardado = (): PreferenciaTema | null => {
  if (typeof document === 'undefined') return null;
  const par = document.cookie.split('; ').find((fila) => fila.startsWith(`${COOKIE_TEMA}=`));
  const valor = par ? decodeURIComponent(par.slice(COOKIE_TEMA.length + 1)) : null;
  return esTema(valor) ? valor : null;
};

/** Guarda la preferencia en la cookie `theme`. */
export const guardarTema = (tema: PreferenciaTema): void => {
  if (typeof document === 'undefined') return;
  const segura = typeof location !== 'undefined' && location.protocol === 'https:' ? '; Secure' : '';
  document.cookie = `${COOKIE_TEMA}=${encodeURIComponent(tema)}; Path=/; Max-Age=${UN_ANIO_SEGUNDOS}; SameSite=Lax${segura}`;
};

const temaDelSistema = (): 'light' | 'dark' => (
  typeof window !== 'undefined' && window.matchMedia(CONSULTA_OSCURO).matches ? 'dark' : 'light'
);

/** Aplica la clase `dark` y el `color-scheme` al elemento raíz. */
const aplicarAlDocumento = (resuelto: 'light' | 'dark'): void => {
  const raiz = document.documentElement;
  raiz.classList.toggle('dark', resuelto === 'dark');
  raiz.classList.toggle('light', resuelto === 'light');
  raiz.style.colorScheme = resuelto;
};

const Contexto = createContext<ContextoTema | null>(null);

interface TemaProviderProps {
  children: ReactNode;
  /** Preferencia cuando no hay cookie. Por defecto, la del sistema. */
  defaultTheme?: PreferenciaTema;
}

export function ThemeProvider({ children, defaultTheme = 'system' }: TemaProviderProps) {
  const [theme, setThemeEstado] = useState<PreferenciaTema>(() => leerTemaGuardado() ?? defaultTheme);
  const [systemTheme, setSystemTheme] = useState<'light' | 'dark'>(temaDelSistema);

  useEffect(() => {
    const consulta = window.matchMedia(CONSULTA_OSCURO);
    const alCambiar = (): void => setSystemTheme(consulta.matches ? 'dark' : 'light');
    consulta.addEventListener('change', alCambiar);
    return () => consulta.removeEventListener('change', alCambiar);
  }, []);

  const resolvedTheme = theme === 'system' ? systemTheme : theme;

  useEffect(() => {
    aplicarAlDocumento(resolvedTheme);
  }, [resolvedTheme]);

  const setTheme = useCallback<ContextoTema['setTheme']>((valor) => {
    setThemeEstado((anterior) => {
      const siguiente = typeof valor === 'function' ? valor(anterior) : valor;
      if (!esTema(siguiente)) return anterior;
      guardarTema(siguiente);
      return siguiente;
    });
  }, []);

  const valor = useMemo<ContextoTema>(
    () => ({ theme, resolvedTheme, systemTheme, themes: TEMAS, setTheme }),
    [theme, resolvedTheme, systemTheme, setTheme],
  );

  return <Contexto.Provider value={valor}>{children}</Contexto.Provider>;
}

/** Tema actual y su setter. Fuera del proveedor devuelve un valor inerte (igual que `next-themes`). */
export function useTheme(): ContextoTema {
  return useContext(Contexto) ?? {
    theme: 'system',
    resolvedTheme: temaDelSistema(),
    systemTheme: temaDelSistema(),
    themes: TEMAS,
    setTheme: () => {},
  };
}

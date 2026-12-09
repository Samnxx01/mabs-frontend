interface ComponentRoute {
  path: string;
  component: string;
  children?: ComponentRoute[];
}

/** Los aliases solo identifican un formulario cuando el catálogo es inequívoco. */
export function registeredComponentRoute(routes: ComponentRoute[], component: string): string | undefined {
  const paths = new Set<string>();
  const normalize = (path: string) => `/${path.replace(/^\/+|\/+$/g, '')}`;
  const walk = (items: ComponentRoute[], parent = ''): void => {
    for (const route of items) {
      const own = normalize(route.path);
      const path = !parent || own === parent || own.startsWith(`${parent}/`)
        ? own : `${parent}${own}`;
      if (route.component.replace(/\.(tsx?|jsx?)$/i, '') === component) paths.add(path);
      walk(route.children ?? [], path);
    }
  };
  walk(routes);
  return paths.size === 1 ? [...paths][0] : undefined;
}

/**
 * Vista con la que una página pide sus APIs (cabecera x-mabs-vista): el path guardado en BD y, si la ruta no lo trae,
 * el path de React Router con el prefijo de su bloque (las rutas del panel van relativas a `/admin`).
 */
export function rutaVistaConsumidora(pathGuardado: string | undefined, routeFullPath: string, prefijo = ''): string {
  const limpio = (valor: string) => valor.replace(/^\/+|\/+$/g, '');
  if (pathGuardado && limpio(pathGuardado)) return `/${limpio(pathGuardado)}`;
  const propio = limpio(routeFullPath);
  const base = limpio(prefijo);
  if (!base || propio === base || propio.startsWith(`${base}/`)) return `/${propio}`;
  return propio ? `/${base}/${propio}` : `/${base}`;
}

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

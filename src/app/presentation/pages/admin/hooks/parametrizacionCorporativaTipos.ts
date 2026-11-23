import { type ReactElement } from 'react';
import RepresentanteEmpresarial from '@/app/presentation/pages/admin/RepresentanteEmpresarial';
import SociedadesCorporativas from '@/app/presentation/pages/admin/SociedadesCorporativas';
import DireccionCorporativa from '@/app/presentation/pages/admin/DireccionCorporativa';
import DocumentosCorporativos from '@/app/presentation/pages/admin/DocumentosCorporativos';
import LogosCorporativos from '@/app/presentation/pages/admin/LogosCorporativos';
import SectorIndustriaEmpresa from '@/app/presentation/pages/admin/SectorIndustriaEmpresa';
import PerfilCorporativo from '@/app/presentation/pages/admin/PerfilCorporativo';
import DesactivarPerfilCorporativo from '@/app/presentation/pages/admin/DesactivarPerfilCorporativo';
import { type GobernanzaModuloConfigApi, type GobernanzaModuloMenuAccion } from '@/app/presentation/pages/admin/gobernanza/gobernanzaModuloApiTypes';

/** Tipos, constantes y utilidades de ParametrizacionCorporativa, separados del componente y de su hook. */
export type TabComponent = () => ReactElement;


/** Solo resolución de componente React por nombre publicado en rutaseguridads (no define el menú). */
export const EMPRESAS_COMPONENT_REGISTRY: Record<string, TabComponent> = {
  RepresentanteEmpresarial,
  ParametrizacionRepresentante: RepresentanteEmpresarial,
  SociedadesCorporativas,
  ParametrizacionSociedades: SociedadesCorporativas,
  DireccionCorporativa,
  DocumentosCorporativos,
  LogosCorporativos,
  CargaLogoCorporativo: LogosCorporativos,
  SectorIndustriaEmpresa,
  SectorIndustrial: SectorIndustriaEmpresa,
  PerfilCorporativo,
  ParametrizacionCorporativa: PerfilCorporativo,
  DesactivarPerfilCorporativo,
  DesactivarPerfil: DesactivarPerfilCorporativo,
};


export type EmpresasTab = {
  value: string;
  label: string;
  path?: string;
  order: number;
  formularioComponent: string;
  destructive?: boolean;
};


export const normalizeComponentKey = (value: string): string =>
  String(value || '')
    .replace(/\.(jsx|tsx|js|ts)$/i, '')
    .trim();


export const resolveEmpresasTabComponent = (formularioComponent: string): TabComponent | null => {
  const key = normalizeComponentKey(formularioComponent);
  if (!key) return null;
  return EMPRESAS_COMPONENT_REGISTRY[key] ?? null;
};


export const mapConfigToTab = (cfg: GobernanzaModuloConfigApi): EmpresasTab | null => {
  const formularioComponent = normalizeComponentKey(String(cfg.formularioComponent || '').trim());
  const label = String(cfg.nombre || cfg.label || '').trim();
  const path = String(cfg.menuPath || cfg.frontPath || cfg.rutaPath || '').trim();
  const value = String(cfg.slug || path || formularioComponent).trim();
  if (!formularioComponent || !label || !value) return null;
  if (!resolveEmpresasTabComponent(formularioComponent)) return null;
  return {
    value,
    label,
    path: path || undefined,
    order: Number(cfg.orden ?? 0),
    formularioComponent,
    destructive: /desactivar/i.test(formularioComponent) || /desactivar/i.test(label),
  };
};


export const mapAccionToTab = (accion: GobernanzaModuloMenuAccion): EmpresasTab | null => {
  const formularioComponent = normalizeComponentKey(String(accion.formularioComponent || '').trim());
  const label = String(accion.shortLabel || accion.title || '').trim();
  const path = String(accion.menuPath || accion.path || '').trim();
  const value = String(accion.configSlug || accion.id || path || formularioComponent).trim();
  if (!formularioComponent || !label || !value) return null;
  if (!resolveEmpresasTabComponent(formularioComponent)) return null;
  return {
    value,
    label,
    path: path || undefined,
    order: Number(accion.orden ?? 0),
    formularioComponent,
    destructive: /desactivar/i.test(formularioComponent) || /desactivar/i.test(label),
  };
};


export const dedupeTabs = (tabs: EmpresasTab[]): EmpresasTab[] =>
  tabs.filter((tab, index, array) => array.findIndex((candidate) => candidate.value === tab.value) === index);


export const sortTabs = (tabs: EmpresasTab[]): EmpresasTab[] =>
  [...tabs].sort(
    (a, b) =>
      Number(a.order ?? 0) - Number(b.order ?? 0) ||
      String(a.label || '').localeCompare(String(b.label || '')),
  );


export const buildTabsFromOperativo = (
  configs: GobernanzaModuloConfigApi[],
  acciones: GobernanzaModuloMenuAccion[],
): EmpresasTab[] => {
  const fromAcciones = acciones
    .map(mapAccionToTab)
    .filter((item): item is EmpresasTab => item !== null);
  if (fromAcciones.length) return sortTabs(dedupeTabs(fromAcciones));

  return sortTabs(
    dedupeTabs(
      configs
        .map(mapConfigToTab)
        .filter((item): item is EmpresasTab => item !== null),
    ),
  );
};


export const headerStyle: React.CSSProperties = {
  background: 'linear-gradient(135deg, hsl(var(--card)), hsl(var(--secondary)))',
};

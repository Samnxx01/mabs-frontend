/**
 * Libros fiscales y sus catálogos (tipos, periodicidades y formatos).
 */

import type { InventarioLibroFiscalCatalogoHijo, InventarioLibroFiscalConfig } from './inventarioConfigTipos';
import { apiFetch } from '../api';

/** Operaciones de libros fiscales. */
export const inventarioLibrosFiscalesApi = {
  async listarTiposLibroFiscalCatalogo(): Promise<InventarioLibroFiscalCatalogoHijo[]> {
    const resp = await apiFetch('/api/inventario/config/libros-fiscales/catalogos/tipos-libro', { method: 'GET' });
    return (resp?.data ?? []) as InventarioLibroFiscalCatalogoHijo[];
  },

  async guardarTiposLibroFiscalCatalogo(tipos: InventarioLibroFiscalCatalogoHijo[]): Promise<InventarioLibroFiscalCatalogoHijo[]> {
    const resp = await apiFetch('/api/inventario/config/libros-fiscales/catalogos/tipos-libro', {
      method: 'PUT',
      body: { tipos },
    });
    return (resp?.data ?? []) as InventarioLibroFiscalCatalogoHijo[];
  },

  async listarPeriodicidadesLibroFiscalCatalogo(): Promise<InventarioLibroFiscalCatalogoHijo[]> {
    const resp = await apiFetch('/api/inventario/config/libros-fiscales/catalogos/periodicidades', { method: 'GET' });
    return (resp?.data ?? []) as InventarioLibroFiscalCatalogoHijo[];
  },

  async guardarPeriodicidadesLibroFiscalCatalogo(periodicidades: InventarioLibroFiscalCatalogoHijo[]): Promise<InventarioLibroFiscalCatalogoHijo[]> {
    const resp = await apiFetch('/api/inventario/config/libros-fiscales/catalogos/periodicidades', {
      method: 'PUT',
      body: { periodicidades },
    });
    return (resp?.data ?? []) as InventarioLibroFiscalCatalogoHijo[];
  },

  async listarLibrosFiscales(): Promise<InventarioLibroFiscalConfig[]> {
    const resp = await apiFetch('/api/inventario/config/libros-fiscales', { method: 'GET' });
    return (resp?.data ?? []) as InventarioLibroFiscalConfig[];
  },

  async guardarLibrosFiscales(libros: InventarioLibroFiscalConfig[]): Promise<InventarioLibroFiscalConfig[]> {
    const resp = await apiFetch('/api/inventario/config/libros-fiscales', {
      method: 'PUT',
      body: { libros },
    });
    return (resp?.data ?? []) as InventarioLibroFiscalConfig[];
  },

  async listarPeriodicidadesLibroFiscal(libroFiscalConfigId: string): Promise<InventarioLibroFiscalCatalogoHijo[]> {
    const resp = await apiFetch(`/api/inventario/config/libros-fiscales/${encodeURIComponent(libroFiscalConfigId)}/periodicidades`, { method: 'GET' });
    return (resp?.data ?? []) as InventarioLibroFiscalCatalogoHijo[];
  },

  async guardarPeriodicidadesLibroFiscal(libroFiscalConfigId: string, periodicidades: InventarioLibroFiscalCatalogoHijo[]): Promise<InventarioLibroFiscalCatalogoHijo[]> {
    const resp = await apiFetch(`/api/inventario/config/libros-fiscales/${encodeURIComponent(libroFiscalConfigId)}/periodicidades`, {
      method: 'PUT',
      body: { periodicidades },
    });
    return (resp?.data ?? []) as InventarioLibroFiscalCatalogoHijo[];
  },

  async listarFormatosLibroFiscal(libroFiscalConfigId: string): Promise<InventarioLibroFiscalCatalogoHijo[]> {
    const resp = await apiFetch(`/api/inventario/config/libros-fiscales/${encodeURIComponent(libroFiscalConfigId)}/formatos`, { method: 'GET' });
    return (resp?.data ?? []) as InventarioLibroFiscalCatalogoHijo[];
  },

  async guardarFormatosLibroFiscal(libroFiscalConfigId: string, formatos: InventarioLibroFiscalCatalogoHijo[]): Promise<InventarioLibroFiscalCatalogoHijo[]> {
    const resp = await apiFetch(`/api/inventario/config/libros-fiscales/${encodeURIComponent(libroFiscalConfigId)}/formatos`, {
      method: 'PUT',
      body: { formatos },
    });
    return (resp?.data ?? []) as InventarioLibroFiscalCatalogoHijo[];
  },
};

import React from 'react';
import { toast } from 'sonner';
import servicio, { type AlcanceCaja, type CatalogoCaja, type ContenidoPoliticaCaja, type PoliticaCaja, type ValorRegla } from '@/app/services/cajasParametrizacionService';
import { borradorPolitica, mensajeError } from '../cajas/cajasUtils';

/** Borrador de una política (nueva o siguiente versión). La validación definitiva la hace el backend. */
export function usePoliticaCajaModal(catalogo: CatalogoCaja, politica: PoliticaCaja | null, alGuardar: (codigo: string, nueva: boolean) => Promise<void>) {
  const [codigo, setCodigo] = React.useState(politica?.codigo ?? '');
  const [borrador, setBorrador] = React.useState<ContenidoPoliticaCaja>(() => borradorPolitica(catalogo, politica));
  const [guardando, setGuardando] = React.useState(false);
  const [error, setError] = React.useState('');
  // Pestaña abierta: la usa la ayuda contextual del formulario.
  const [pestana, setPestana] = React.useState('general');

  const cambiar = (cambios: Partial<ContenidoPoliticaCaja>) => setBorrador((p) => ({ ...p, ...cambios }));
  const cambiarAlcance = (cambios: Partial<AlcanceCaja>) => setBorrador((p) => ({ ...p, alcance: { ...p.alcance, ...cambios } }));
  const cambiarRegla = (seccion: string, campo: string, valor: ValorRegla) => setBorrador((p) => ({
    ...p, reglas: { ...p.reglas, [seccion]: { ...p.reglas[seccion], [campo]: valor } },
  }));

  const guardar = async () => {
    setGuardando(true);
    setError('');
    try {
      const guardada = politica
        ? await servicio.versionar(politica.codigo, politica.version, borrador)
        : await servicio.crear(codigo, borrador);
      toast.success('Política guardada.');
      await alGuardar(guardada?.codigo || politica?.codigo || codigo.trim().toUpperCase(), !politica);
    } catch (err) {
      setError(mensajeError(err, 'No se pudo guardar la política.'));
    } finally {
      setGuardando(false);
    }
  };

  return { codigo, setCodigo, borrador, cambiar, cambiarAlcance, cambiarRegla, guardar, guardando, error, pestana, setPestana };
}

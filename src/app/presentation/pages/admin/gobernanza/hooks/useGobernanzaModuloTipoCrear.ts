import { useCallback, useEffect, useMemo, useState } from 'react';
import { toast } from 'react-toastify';
import { upsertGobernanzaModuloTipo } from '../gobernanzaModuloService';
import type { GobernanzaModuloTipoApi } from '../gobernanzaModuloApiTypes';
import {
  defaultsTipoDesdeComponente,
  esSectionSlugValido,
  GOBERNANZA_MODULO_SECTION_NUEVA,
  normalizarSectionInput,
  resolverSectionParaUpsert,
} from '../gobernanzaModuloTipoDefaults';
import { useGobernanzaModuloTiposSections } from '../useGobernanzaModuloTiposSections';

interface Opciones {
  section: string;
  formularioComponentHint: string | null;
  open: boolean;
  onOpenChange: (open: boolean) => void;
  onCreated?: (tipo: GobernanzaModuloTipoApi) => void;
}

/**
 * Formulario de alta de un tipo de gobernanza: sugerencias según el componente, sections disponibles,
 * validación y guardado (upsert).
 * @returns Estado de los campos y las acciones del diálogo.
 */
export function useGobernanzaModuloTipoCrear({
  section: sectionProp, formularioComponentHint, open, onOpenChange, onCreated,
}: Opciones) {
  const hints = useMemo(
    () => defaultsTipoDesdeComponente(formularioComponentHint),
    [formularioComponentHint]
  );

  const sectionSugerida = useMemo(() => {
    const fromProp = normalizarSectionInput(sectionProp);
    if (esSectionSlugValido(fromProp)) return fromProp;
    if (hints.section) return hints.section;
    return 'permisos';
  }, [sectionProp, hints.section]);

  const { sections, loading: sectionsLoading, refresh: refreshSections } =
    useGobernanzaModuloTiposSections(open, sectionSugerida);

  const sectionInicial = useMemo(() => {
    if (sections.includes(sectionSugerida)) return sectionSugerida;
    return sections[0] || sectionSugerida;
  }, [sections, sectionSugerida]);

  const [nombre, setNombre] = useState('');
  const [codigo, setCodigo] = useState('');
  const [sectionModo, setSectionModo] = useState<'existente' | 'nueva'>('existente');
  const [sectionExistente, setSectionExistente] = useState(sectionInicial);
  const [sectionNueva, setSectionNueva] = useState('');
  const [guardando, setGuardando] = useState(false);

  const hintCodigo = hints.codigo;
  const aplicarDefaults = useCallback(() => {
    setNombre('');
    setCodigo(hintCodigo);
    setSectionModo('existente');
    setSectionExistente(sectionInicial);
    setSectionNueva('');
  }, [hintCodigo, sectionInicial]);

  useEffect(() => {
    if (!open) return;
    aplicarDefaults();
  }, [open, aplicarDefaults]);

  useEffect(() => {
    if (!open || sectionModo === 'nueva') return;
    if (sections.includes(sectionExistente)) return;
    setSectionExistente(sectionInicial);
  }, [open, sections, sectionInicial, sectionModo, sectionExistente]);

  const guardar = async () => {
    const nombreTrim = nombre.trim();
    if (!nombreTrim) {
      toast.error('El nombre del tipo es obligatorio.');
      return;
    }

    const section = resolverSectionParaUpsert(
      sectionModo === 'nueva' ? 'custom' : 'catalog',
      sectionExistente,
      sectionNueva,
      sectionInicial
    );

    if (!esSectionSlugValido(section)) {
      toast.error('Section inválida. Usa minúsculas y guiones (ej. permisos, reglas-tenant).');
      return;
    }

    const component = String(hints.formularioComponent || '').trim();

    setGuardando(true);
    try {
      const tipo = await upsertGobernanzaModuloTipo({
        section,
        nombre: nombreTrim,
        ...(codigo.trim() ? { codigo: codigo.trim() } : {}),
        ...(component ? { formularioComponent: component } : {}),
      });
      toast.success(`Tipo «${tipo.nombre}» guardado (section «${section}»).`);
      await refreshSections();
      onCreated?.(tipo);
      aplicarDefaults();
      onOpenChange(false);
    } catch (err: unknown) {
      toast.error(err instanceof Error ? err.message : 'No se pudo guardar el tipo');
    } finally {
      setGuardando(false);
    }
  };

  /** Cambia entre una section existente y la captura de una nueva. */
  const seleccionarSection = (value: string): void => {
    if (value === GOBERNANZA_MODULO_SECTION_NUEVA) {
      setSectionModo('nueva');
      setSectionNueva(sectionExistente);
      return;
    }
    setSectionModo('existente');
    setSectionExistente(value);
  };

  return {
    hints, sections, sectionsLoading, nombre, setNombre, codigo, setCodigo, sectionModo, sectionExistente,
    sectionNueva, setSectionNueva, seleccionarSection, guardando, guardar,
  };
}

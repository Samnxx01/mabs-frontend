import { useMemo } from 'react';
import {
    accionesParaSelectorModulo,
    opcionesConfigModulo,
    opcionesRutaModulo,
} from '@/app/services/gobernanza/moduloParametrizarOpciones';
import type { useGobernanzaModuloParametrizar } from '../useGobernanzaModuloParametrizar';
import { useGobernanzaModuloTiposSections } from '../useGobernanzaModuloTiposSections';

/** Datos derivados y reacciones de los campos de parametrización de un módulo de gobernanza. */
export function useGobernanzaModuloParametrizarFields(state: ReturnType<typeof useGobernanzaModuloParametrizar>) {
    const {
        tipoSectionFiltro,
        seleccionarTipoSectionFiltro,
        seleccionarTipoModulo,
        refrescarTipos,
        cargandoAccionesModulo,
        cargandoAccionesCatalogo,
        configCargada,
        accionesPublicables,
        accionesPublicadas,
        rutas,
        tiposOpciones,
        configsOpciones,
    } = state;

    const { sections: sectionsBd, loading: sectionsLoading, refresh: refreshSectionsBd } =
        useGobernanzaModuloTiposSections(true, tipoSectionFiltro);

    const accionesParaSelector = useMemo(() => accionesParaSelectorModulo(accionesPublicables), [accionesPublicables]);
    const rutasOpciones = useMemo(() => opcionesRutaModulo(rutas), [rutas]);
    const configsConDetalle = useMemo(() => opcionesConfigModulo(configsOpciones), [configsOpciones]);
    const tiposSelectOptions = useMemo(
        () => tiposOpciones.map((o) => ({ value: o.value, searchText: o.label, label: o.label })),
        [tiposOpciones],
    );

    /** Tras crear un tipo: refresca las secciones y los tipos, cambia el filtro si hace falta y lo selecciona. */
    const alCrearTipo = (tipo: { id?: string; section?: string }) => {
        const sec = String(tipo.section || tipoSectionFiltro).trim().toLowerCase();
        void refreshSectionsBd();
        if (sec && sec !== tipoSectionFiltro) {
            seleccionarTipoSectionFiltro(sec);
        }
        void refrescarTipos(sec);
        if (tipo.id) seleccionarTipoModulo(tipo.id);
    };

    return {
        sectionsBd,
        sectionsLoading,
        cargandoInicial: (cargandoAccionesModulo && !configCargada) || cargandoAccionesCatalogo,
        accionesParaSelector,
        registradasCount: accionesPublicadas.filter((a) => a.id).length,
        rutasOpciones,
        configsConDetalle,
        tiposSelectOptions,
        alCrearTipo,
    };
}

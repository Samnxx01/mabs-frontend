import { useCallback, useEffect, useMemo, useState } from 'react';
import auditoriaCrudService, { type AuditoriaCatalogo } from '@/app/services/auditoriaCrudService';
import { AUDITORIA_CRUD_BROWSER_EVENT } from '@/app/realtime/dataRealtime';
import { VACIA } from './auditoriaCrudPageTipos';
import { useAjustarAlCambiar } from './useAjustarAlCambiar';

/**
 * Estado, efectos y acciones de AuditoriaCrudPage. Las llamadas HTTP van por los servicios;
 * el componente solo pinta con lo que devuelve este hook.
 */
export function useAuditoriaCrudPage() {
  const [catalogo, setCatalogo] = useState<AuditoriaCatalogo | null>(null);

  const [cargandoCatalogo, setCargandoCatalogo] = useState(true);

  const [cargandoResultados, setCargandoResultados] = useState(false);

  const [rutaId, setRutaId] = useState('');

  const [configId, setConfigId] = useState('');

  const [accion, setAccion] = useState('TODAS');

  const [pagina, setPagina] = useState(1);

  const [consultado, setConsultado] = useState(false);

  const [resultados, setResultados] = useState(VACIA);


  const consultar = useCallback(async (paginaSolicitada = pagina, silencioso = false) => {
    if (!rutaId) return;
    if (!silencioso) setCargandoResultados(true);
    try {
      const data = await auditoriaCrudService.listarPorFormulario({ pagina: paginaSolicitada, limite: 10, accion: accion === 'TODAS' ? '' : accion });
      setResultados(data); setPagina(data.pagina); setConsultado(true);
    } finally { if (!silencioso) setCargandoResultados(false); }
  }, [accion, pagina, rutaId]);


  useEffect(() => {
    let activo = true;
    auditoriaCrudService.catalogoFormularios().then((data) => { if (activo) setCatalogo(data); }).finally(() => { if (activo) setCargandoCatalogo(false); });
    return () => { activo = false; };
  }, []);

  useEffect(() => {
    const listener = (): void => { if (consultado) void consultar(pagina, true); };
    window.addEventListener(AUDITORIA_CRUD_BROWSER_EVENT, listener);
    return () => window.removeEventListener(AUDITORIA_CRUD_BROWSER_EVENT, listener);
  }, [consultado, consultar, pagina]);


  const vista = useMemo(() => catalogo?.vistas.find((item) => item.rutaId === rutaId) || null, [catalogo, rutaId]);

  const formulario = useMemo(() => vista?.formularios.find((item) => item.configId === configId) || null, [vista, configId]);

  // Al cambiar de vista se elige su primer formulario y se limpia la consulta anterior.
  useAjustarAlCambiar([vista], () => { setConfigId(vista?.formularios[0]?.configId || ''); setPagina(1); setConsultado(false); }, { incluirMontaje: true });

  const botones = [...(formulario?.botones || []), ...(vista?.botonesRuta || [])];

  // Preparacion de opciones; los valores siguen siendo IDs del catalogo.
  const opcionesVista = useMemo(() => (catalogo?.vistas || []).map(item => ({
    value: item.rutaId, label: item.nombre + ' · ' + item.path,
    searchText: [item.nombre, item.path, item.rutaId].join(' '),
  })), [catalogo]);
  const opcionesFormulario = useMemo(() => (vista?.formularios || []).map(item => ({
    value: item.configId, label: item.nombre + ' · ' + (item.formularioComponent || 'sin componente'),
    searchText: [item.nombre, item.formularioComponent, item.configId, item.slug].join(' '),
  })), [vista]);
  const opcionesAccion = useMemo(() => [{ value: 'TODAS', label: 'Todas las acciones', searchText: 'Todas las acciones' },
    ...['CREAR', 'MODIFICAR', 'DESACTIVAR', 'REACTIVAR', 'ELIMINAR'].map(value => ({ value, label: value }))], []);

  return {
    opcionesVista,
    opcionesFormulario,
    opcionesAccion,
    consultar,
    vista,
    formulario,
    botones,
    catalogo,
    cargandoCatalogo,
    cargandoResultados,
    rutaId,
    setRutaId,
    configId,
    setConfigId,
    accion,
    setAccion,
    pagina,
    setPagina,
    consultado,
    resultados,
  };
}

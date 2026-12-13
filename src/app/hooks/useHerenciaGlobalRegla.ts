import React, { useCallback, useEffect, useMemo, useState, useRef } from 'react';
import { toast } from 'react-toastify';
import { useCambiosHerenciaGlobal } from '@/app/hooks/gobernanza/useCambiosHerenciaGlobal';
import { getCatalogo, getTenants, postApi, deleteApi } from '@/app/services/admin/herenciaGlobalReglaService';

interface TenantGlobalOpcion {
  id: string;
  label: string;
}

interface VistaCatalogo {
  id: string;
  name?: string;
  path?: string;
}

interface AccionCatalogo {
  id: string;
  method: string;
  etiquetas?: unknown;
}

interface AsignacionUsuario {
  id: string;
  vistas: string[];
  acciones: string[];
  fechaAsignacion?: string | null;
}

interface UsuarioTenantGlobal {
  id: string;
  correo: string;
  nombre?: string | null;
  rol?: string | null;
  asignacion: AsignacionUsuario | null;
}

interface CatalogoHerenciaGlobal {
  tenantGlobal: string;
  reglaGlobal: { total: number; referenciaId: string | null };
  /** Marco por tenant: aplica a todos los usuarios del TG sin herencia propia. */
  tenantAsignacion: AsignacionUsuario | null;
  vistas: VistaCatalogo[];
  acciones: AccionCatalogo[];
  usuarios: UsuarioTenantGlobal[];
}

const mensajeError = (error: unknown, porDefecto: string): string =>
  (error as { message?: string })?.message || porDefecto;


/** Coordina cat?logo y asignaciones de herencia del tenant, sin renderizado. */
export function useHerenciaGlobalRegla() {
  const [tenants, setTenants] = useState<TenantGlobalOpcion[]>([]);
  const [tenantId, setTenantId] = useState('');
  const [catalogo, setCatalogo] = useState<CatalogoHerenciaGlobal | null>(null);
  const [loadingTenants, setLoadingTenants] = useState(true);
  const [loadingCatalogo, setLoadingCatalogo] = useState(false);
  const [modo, setModo] = useState<'TENANT' | 'USUARIO'>('TENANT');
  const [usuarioId, setUsuarioId] = useState('');
  const [vistasSel, setVistasSel] = useState<Set<string>>(new Set());
  const [accionesSel, setAccionesSel] = useState<Set<string>>(new Set());
  const [busqueda, setBusqueda] = useState('');
  const [saving, setSaving] = useState(false);
  const [deleting, setDeleting] = useState(false);
  const activo = useRef(false);
  const solicitudCatalogo = useRef(0);
  const operacionEnCurso = useRef(false);
  const tenantActual = useRef(tenantId);
  useEffect(() => { tenantActual.current = tenantId; }); // Última versión, guardada en un efecto y no durante el render.
  const claveContexto = JSON.stringify([tenantId, modo, usuarioId]);
  const contextoActual = useRef(claveContexto);
  useEffect(() => { contextoActual.current = claveContexto; }); // Última versión, guardada en un efecto y no durante el render.
  useEffect(() => {
    activo.current = true;
    // El contador del ref se invalida al limpiar el efecto; no es un nodo del DOM.
    const solicitudCatalogoCierre = solicitudCatalogo; return () => { activo.current = false; ++solicitudCatalogoCierre.current; };
  }, []);

  const usuarioActual = useMemo(
    () => catalogo?.usuarios.find((usuario) => usuario.id === usuarioId) ?? null,
    [catalogo, usuarioId],
  );

  const aplicarSeleccionDe = useCallback((origen: { asignacion: AsignacionUsuario | null } | null) => {
    setVistasSel(new Set(origen?.asignacion?.vistas ?? []));
    setAccionesSel(new Set(origen?.asignacion?.acciones ?? []));
  }, []);

  // Asignacion que se esta editando: el marco del tenant o la del usuario elegido.
  const asignacionActual = modo === 'TENANT' ? (catalogo?.tenantAsignacion ?? null) : (usuarioActual?.asignacion ?? null);
  // No enviar selecciones del catálogo anterior al tenant recién seleccionado.
  const habilitado = catalogo?.tenantGlobal === tenantId && !loadingCatalogo
    && (modo === 'TENANT' || Boolean(usuarioId));

  /** Pide el catálogo del tenant sin marcar la carga; sin tenant solo invalida la petición anterior. */
  const leerCatalogo = useCallback((id: string): Promise<CatalogoHerenciaGlobal | null> => {
    if (!activo.current || id !== tenantActual.current) return Promise.resolve(null);
    const solicitud = ++solicitudCatalogo.current;
    if (!id) return Promise.resolve(null);
    const vigente = () => activo.current && solicitud === solicitudCatalogo.current && id === tenantActual.current;
    return getCatalogo(id)
      .then((res) => {
        if (!vigente()) return null;
        const data = (res?.data ?? null) as CatalogoHerenciaGlobal | null;
        setCatalogo(data);
        return data;
      })
      .catch((error) => {
        if (!vigente()) return null;
        setCatalogo(null);
        toast.error(mensajeError(error, 'No se pudo cargar la regla global del tenant.'));
        return null;
      })
      .finally(() => { if (vigente()) setLoadingCatalogo(false); });
  }, []);

  /** Recarga a petición (guardado, eliminación o tiempo real): marca la carga y vuelve a leer. */
  const cargarCatalogo = useCallback(async (id: string): Promise<CatalogoHerenciaGlobal | null> => {
    if (!activo.current || id !== tenantActual.current) return null;
    if (id) setLoadingCatalogo(true);
    else { setCatalogo(null); setLoadingCatalogo(false); }
    return leerCatalogo(id);
  }, [leerCatalogo]);

  // Al cambiar de tenant se limpia la selección y se marca la carga de su catálogo durante el render.
  const [tenantPrevio, setTenantPrevio] = useState(tenantId);
  if (tenantPrevio !== tenantId) {
    setTenantPrevio(tenantId);
    setUsuarioId('');
    aplicarSeleccionDe(null);
    if (tenantId) setLoadingCatalogo(true);
    else { setCatalogo(null); setLoadingCatalogo(false); }
  }

  // Solo al cambiar de modo o al cargar otro tenant se reinicia la selección: un refresco por tiempo real no pisa la edicion.
  const tenantCatalogoId = catalogo?.tenantGlobal ?? '';
  const [edicionPrevia, setEdicionPrevia] = useState({ modo, tenantCatalogoId });
  if (edicionPrevia.modo !== modo || edicionPrevia.tenantCatalogoId !== tenantCatalogoId) {
    setEdicionPrevia({ modo, tenantCatalogoId });
    setUsuarioId('');
    aplicarSeleccionDe(modo === 'TENANT' ? { asignacion: catalogo?.tenantAsignacion ?? null } : null);
  }

  useEffect(() => {
    let vigente = true;
    const cargar = async (): Promise<void> => {
      setLoadingTenants(true);
      try {
        const res = await getTenants();
        if (!vigente) return;
        const lista = Array.isArray(res?.data) ? (res.data as TenantGlobalOpcion[]) : [];
        setTenants(lista);
        if (lista.length === 1) setTenantId(lista[0].id);
      } catch (error) {
        if (vigente) toast.error(mensajeError(error, 'No se pudieron cargar los tenant globales.'));
      } finally {
        if (vigente) setLoadingTenants(false);
      }
    };
    void cargar();
    return () => { vigente = false; };
  }, []);

  useEffect(() => {
    void leerCatalogo(tenantId);
  }, [tenantId, leerCatalogo]);

  useCambiosHerenciaGlobal(tenantId, cargarCatalogo);

  const seleccionarUsuario = (usuario: UsuarioTenantGlobal): void => {
    setUsuarioId(usuario.id);
    aplicarSeleccionDe(usuario);
  };

  const alternar = (setter: React.Dispatch<React.SetStateAction<Set<string>>>, id: string): void => {
    setter((previo) => {
      const siguiente = new Set(previo);
      if (siguiente.has(id)) siguiente.delete(id);
      else siguiente.add(id);
      return siguiente;
    });
  };

  const vistasVisibles = useMemo(() => {
    const termino = busqueda.trim().toLowerCase();
    const todas = catalogo?.vistas ?? [];
    if (!termino) return todas;
    return todas.filter((vista) => `${vista.name ?? ''} ${vista.path ?? ''}`.toLowerCase().includes(termino));
  }, [catalogo, busqueda]);

  const guardar = async (): Promise<void> => {
    if (!tenantId || !habilitado || operacionEnCurso.current) return;
    if (!vistasSel.size || !accionesSel.size) {
      toast.error('Selecciona al menos una vista y una acción.');
      return;
    }
    const contextoGuardado = claveContexto;
    operacionEnCurso.current = true;
    setSaving(true);
    try {
      await postApi(tenantId, modo, usuarioId, vistasSel, accionesSel);
      if (!activo.current || contextoActual.current !== contextoGuardado) return;
      toast.success(modo === 'TENANT'
        ? 'Herencia global del tenant guardada correctamente.'
        : 'Herencia global guardada correctamente.');
      const data = await cargarCatalogo(tenantId);
      if (!data || contextoActual.current !== contextoGuardado) return;
      aplicarSeleccionDe(modo === 'TENANT'
        ? { asignacion: data?.tenantAsignacion ?? null }
        : data?.usuarios.find((usuario) => usuario.id === usuarioId) ?? null);
    } catch (error) {
      if (activo.current && contextoActual.current === contextoGuardado) toast.error(mensajeError(error, 'No se pudo guardar la herencia global.'));
    } finally {
      operacionEnCurso.current = false;
      if (activo.current) setSaving(false);
    }
  };

  const desactivar = async (): Promise<void> => {
    if (!habilitado || operacionEnCurso.current) return;
    const asignacion = asignacionActual;
    if (!asignacion) return;
    if (!window.confirm(modo === 'TENANT'
      ? '¿Desactivar la herencia global de todo el tenant?'
      : '¿Desactivar la herencia global de este usuario?')) return;
    const contextoGuardado = claveContexto;
    operacionEnCurso.current = true;
    setDeleting(true);
    try {
      await deleteApi(asignacion);
      if (!activo.current || contextoActual.current !== contextoGuardado) return;
      toast.success('Herencia global desactivada correctamente.');
      const data = await cargarCatalogo(tenantId);
      if (!data || contextoActual.current !== contextoGuardado) return;
      aplicarSeleccionDe(modo === 'TENANT'
        ? { asignacion: data?.tenantAsignacion ?? null }
        : data?.usuarios.find((usuario) => usuario.id === usuarioId) ?? null);
    } catch (error) {
      if (activo.current && contextoActual.current === contextoGuardado) toast.error(mensajeError(error, 'No se pudo desactivar la herencia global.'));
    } finally {
      operacionEnCurso.current = false;
      if (activo.current) setDeleting(false);
    }
  };

  const sinRegla = Boolean(catalogo) && catalogo?.reglaGlobal.total === 0;

  return { tenants, tenantId, setTenantId, catalogo, loadingTenants, loadingCatalogo, modo, setModo, usuarioId, vistasSel, setVistasSel, accionesSel, setAccionesSel, busqueda, setBusqueda, saving, deleting, usuarioActual, asignacionActual, habilitado, seleccionarUsuario, alternar, vistasVisibles, guardar, desactivar, sinRegla };
}

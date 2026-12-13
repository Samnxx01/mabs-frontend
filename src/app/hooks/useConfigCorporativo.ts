import { useCallback, useEffect, useMemo, useRef, useState, type FormEvent } from 'react';
import { useAjustarAlCambiar } from '@/app/hooks/useAjustarAlCambiar';
import { toast } from 'react-toastify';
import {
  createEmpleadoGlobal,
  createParametrizacionEmpleado,
  createRolCorporativo,
  deleteParametrizacionEmpleado,
  deleteRolCorporativo,
  getEmpleadoGlobalContext,
  getParametrizacionEmpleado,
  getRolesCorporativos,
  getTenantCorporativos,
  listEmpleadosGlobal,
  updateParametrizacionEmpleado,
  updateRolCorporativo,
  type ActorScope,
  type CrearEmpleadoGlobalPayload,
  type EmpleadoGlobal,
  type ParametrizacionEmpleadoOption,
  type ParametrizacionEmpleadoTipo,
  type RolCorporativoOption,
  type TenantCorporativoOption,
  type TenantGlobalOption,
} from '@/app/services/empleadoGlobalService';
import {
  EMPTY_FORM,
  ESTADO_LABORAL_OPTIONS,
  RH_OPTIONS,
  TIPO_EMPLEADO_OPTIONS,
  formatActorBadge,
  resolveCorporativoName,
  resolveRolName,
  type EmpleadoFormState,
} from '@/app/utils/configCorporativo';
import { useEventoRealtime } from '@/app/realtime/useEventoRealtime';

/**
 * Estado, efectos y acciones de la pantalla Config Corporativo (empleados, roles y parametrización).
 * Las llamadas HTTP van por `services/empleadoGlobalService`; el componente solo pinta.
 */
export function useConfigCorporativo() {
  const [actor, setActor] = useState<ActorScope | null>(null);
  const [tenantGlobales, setTenantGlobales] = useState<TenantGlobalOption[]>([]);
  const [tenantCorporativos, setTenantCorporativos] = useState<TenantCorporativoOption[]>([]);
  const [rolesCorporativos, setRolesCorporativos] = useState<RolCorporativoOption[]>([]);
  const [empleados, setEmpleados] = useState<EmpleadoGlobal[]>([]);
  const [form, setForm] = useState<EmpleadoFormState>(EMPTY_FORM);
  const [search, setSearch] = useState('');
  const [loading, setLoading] = useState(true);
  const [loadingTable, setLoadingTable] = useState(false);
  const [submitting, setSubmitting] = useState(false);
  const [rolNombre, setRolNombre] = useState('');
  const [rolEditandoId, setRolEditandoId] = useState<string | null>(null);
  const [rolModalOpen, setRolModalOpen] = useState(false);
  const [savingRol, setSavingRol] = useState(false);
  const [deletingRolId, setDeletingRolId] = useState<string | null>(null);
  const [parametrosEmpleado, setParametrosEmpleado] = useState<ParametrizacionEmpleadoOption[]>([]);
  const [paramModalOpen, setParamModalOpen] = useState(false);
  const [paramTipo, setParamTipo] = useState<ParametrizacionEmpleadoTipo>('RH');
  const [paramValor, setParamValor] = useState('');
  const [paramEditandoId, setParamEditandoId] = useState<string | null>(null);
  const [savingParametro, setSavingParametro] = useState(false);
  const [deletingParametroId, setDeletingParametroId] = useState<string | null>(null);

  const actorBadge = useMemo(() => formatActorBadge(actor), [actor]);

  const corporativosDisponibles = useMemo(
    () => tenantCorporativos.filter((item) => item.tenantGlobalId === form.tenantGlobalId),
    [tenantCorporativos, form.tenantGlobalId]
  );

  const rolesDisponibles = useMemo(
    () => rolesCorporativos.filter((item) => item.tenantCorporativoId === form.tenantCorporativoId),
    [rolesCorporativos, form.tenantCorporativoId]
  );

  const parametrosPorTipo = useMemo(() => {
    const grouped: Record<ParametrizacionEmpleadoTipo, string[]> = {
      RH: [],
      TIPO_EMPLEADO: [],
      ESTADO_LABORAL: [],
    };

    parametrosEmpleado.forEach((item) => {
      grouped[item.tipo].push(item.valor);
    });

    return {
      RH: grouped.RH.length ? grouped.RH : RH_OPTIONS,
      TIPO_EMPLEADO: grouped.TIPO_EMPLEADO.length ? grouped.TIPO_EMPLEADO : TIPO_EMPLEADO_OPTIONS,
      ESTADO_LABORAL: grouped.ESTADO_LABORAL.length ? grouped.ESTADO_LABORAL : ESTADO_LABORAL_OPTIONS,
    };
  }, [parametrosEmpleado]);

  const parametrosModalList = useMemo(
    () => parametrosEmpleado.filter((item) => item.tipo === paramTipo),
    [parametrosEmpleado, paramTipo]
  );

  const empleadosFiltrados = useMemo(() => {
    const term = search.trim().toLowerCase();
    if (!term) return empleados;

    return empleados.filter((empleado) => {
      const fields = [
        empleado.usuarioId?.correo,
        empleado.cargo,
        resolveCorporativoName(empleado.tenantCorporativoId),
        resolveRolName(empleado.rolCorporativoId),
        empleado.tipoEmpleado,
        empleado.estadoLaboral,
      ];

      return fields.some((field) => String(field || '').toLowerCase().includes(term));
    });
  }, [empleados, search]);

  /** Pide los empleados sin marcar la carga de la tabla. */
  const leerEmpleados = useCallback((tenantGlobalId: string, tenantCorporativoId?: string): Promise<void> => listEmpleadosGlobal({
    tenantGlobalId,
    tenantCorporativoId: tenantCorporativoId || undefined,
  })
    .then((data) => { setEmpleados(data); })
    .catch((error: unknown) => {
      setEmpleados([]);
      toast.error((error as { message?: string } | null)?.message || 'No fue posible cargar los empleados');
    })
    .finally(() => { setLoadingTable(false); }), []);

  const refreshEmpleados = useCallback(async (tenantGlobalId: string, tenantCorporativoId?: string) => {
    if (!tenantGlobalId) {
      setEmpleados([]);
      return;
    }

    setLoadingTable(true);
    await leerEmpleados(tenantGlobalId, tenantCorporativoId);
  }, [leerEmpleados]);

  const refreshRolesCorporativos = (tenantCorporativoId?: string): Promise<void> =>
    getRolesCorporativos(tenantCorporativoId ? { tenantCorporativoId } : undefined).then((roles) => {
      setRolesCorporativos((prev) => {
        if (!tenantCorporativoId) return roles;
        const externos = prev.filter((item) => item.tenantCorporativoId !== tenantCorporativoId);
        return [...externos, ...roles];
      });
    });

  const leerParametrizacion = useCallback((tenantCorporativoId: string): Promise<void> => getParametrizacionEmpleado(tenantCorporativoId)
    .then((data) => { setParametrosEmpleado(data); })
    .catch((error: unknown) => {
      setParametrosEmpleado([]);
      toast.error((error as { message?: string } | null)?.message || 'No fue posible cargar la parametrizacion de empleados');
    }), []);

  const refreshParametrizacionEmpleado = useCallback(async (tenantCorporativoId?: string) => {
    if (!tenantCorporativoId) {
      setParametrosEmpleado([]);
      return;
    }

    await leerParametrizacion(tenantCorporativoId);
  }, [leerParametrizacion]);

  // Selección vigente, para descartar respuestas en vivo de una selección anterior.
  const seleccionRef = useRef('');
  useEffect(() => { seleccionRef.current = `${form.tenantGlobalId}|${form.tenantCorporativoId || ''}`; }); // Última versión, guardada en un efecto y no durante el render.

  // Empleados, roles o parametrización cambiados en otra sesión: se actualizan las listas sin vaciar la tabla
  // ni mostrar carga, y sin tocar el formulario.
  useEventoRealtime('empleadosGlobal', () => {
    const { tenantGlobalId, tenantCorporativoId } = form;
    const pedido = seleccionRef.current;
    const vigente = () => pedido === seleccionRef.current;
    const conservar = () => { /* se conserva lo que ya está en pantalla */ };
    if (tenantGlobalId) {
      listEmpleadosGlobal({ tenantGlobalId, tenantCorporativoId: tenantCorporativoId || undefined })
        .then((data) => { if (vigente()) setEmpleados(data); })
        .catch(conservar);
    }
    refreshRolesCorporativos(tenantCorporativoId || undefined).catch(conservar);
    if (tenantCorporativoId) {
      getParametrizacionEmpleado(tenantCorporativoId)
        .then((data) => { if (vigente()) setParametrosEmpleado(data); })
        .catch(conservar);
    }
  });

  useEffect(() => {
    let active = true;

    const bootstrap = async () => {
      setLoading(true);
      try {
        const contexto = await getEmpleadoGlobalContext();
        if (!active) return;

        const actorContext = contexto.actor;
        const tenantGlobalId = actorContext.tenantGlobalId || contexto.tenantGlobales[0]?.id || '';
        const tenantCorporativoId = actorContext.tenantCorporativoId || '';

        const [corporativos, roles] = await Promise.all([
          getTenantCorporativos(tenantGlobalId ? { tenantGlobal: tenantGlobalId } : undefined),
          getRolesCorporativos(tenantCorporativoId ? { tenantCorporativoId } : undefined),
        ]);

        if (!active) return;

        setActor(actorContext);
        setTenantGlobales(contexto.tenantGlobales);
        setTenantCorporativos(corporativos);
        setRolesCorporativos(roles);
        setForm((prev) => ({
          ...prev,
          tenantGlobalId,
          tenantCorporativoId,
        }));

        if (tenantGlobalId) {
          await refreshEmpleados(tenantGlobalId, tenantCorporativoId || undefined);
        }
        if (tenantCorporativoId) {
          await refreshParametrizacionEmpleado(tenantCorporativoId);
        }
      } catch (error: unknown) {
        if (!active) return;
        toast.error((error as { message?: string } | null)?.message || 'No fue posible cargar la configuracion de empleados');
      } finally {
        if (active) setLoading(false);
      }
    };

    void bootstrap();

    return () => {
      active = false;
    };
  }, [refreshEmpleados, refreshParametrizacionEmpleado]); // Identidades estables: solo corre al montar.

  // Al cambiar el tenant elegido se marca la carga de la tabla durante el render; el efecto solo lee.
  useAjustarAlCambiar([form.tenantGlobalId, form.tenantCorporativoId], () => {
    if (!form.tenantGlobalId) return;
    setLoadingTable(true);
    if (!form.tenantCorporativoId) setParametrosEmpleado([]);
  });
  useEffect(() => {
    if (!form.tenantGlobalId) return;
    void leerEmpleados(form.tenantGlobalId, form.tenantCorporativoId || undefined);
    if (form.tenantCorporativoId) void leerParametrizacion(form.tenantCorporativoId);
  }, [form.tenantGlobalId, form.tenantCorporativoId, leerEmpleados, leerParametrizacion]);

  // Para SuperAdmin / TenantGlobal: cuando no hay tenantCorporativoId en scope,
  // auto-selecciona el primero disponible al cambiar el tenant global.
  useEffect(() => {
    if (actor?.tenantCorporativoId) return;
    if (form.tenantCorporativoId) return;
    const primero = corporativosDisponibles[0];
    if (!primero) return;
    void refreshRolesCorporativos(primero.id);
    // eslint-disable-next-line react-hooks/set-state-in-effect -- Autoselección del primer corporativo: debe ocurrir después del commit en que el efecto anterior pide los empleados sin corporativo; ajustarlo en el render quitaría esa petición y cambiaría el orden.
    setForm((prev) => ({ ...prev, tenantCorporativoId: primero.id, rolCorporativoId: '' }));
    // eslint-disable-next-line react-hooks/exhaustive-deps -- Solo reacciona a la lista de corporativos y al actor; incluir el id elegido reabriría la autoselección al limpiarlo.
  }, [corporativosDisponibles, actor?.tenantCorporativoId]);

  // Un rol elegido que ya no existe en la lista se limpia durante el render (converge: el siguiente render ya no lo tiene).
  if (form.rolCorporativoId && !rolesCorporativos.some((role) => role.id === form.rolCorporativoId)) {
    setForm((prev) => ({ ...prev, rolCorporativoId: '' }));
  }

  // Al cambiar los parámetros se normalizan los campos del formulario durante el render (también al montar).
  useAjustarAlCambiar([parametrosPorTipo], () => {
    setForm((prev) => ({
      ...prev,
      rh: parametrosPorTipo.RH.includes(prev.rh) ? prev.rh : parametrosPorTipo.RH[0] || '',
      tipoEmpleado: parametrosPorTipo.TIPO_EMPLEADO.includes(prev.tipoEmpleado)
        ? prev.tipoEmpleado
        : parametrosPorTipo.TIPO_EMPLEADO[0] || '',
      estadoLaboral: parametrosPorTipo.ESTADO_LABORAL.includes(prev.estadoLaboral)
        ? prev.estadoLaboral
        : parametrosPorTipo.ESTADO_LABORAL[0] || '',
    }));
  }, { incluirMontaje: true });

  const handleField = (key: keyof EmpleadoFormState, value: string) => {
    setForm((prev) => {
      if (key === 'tenantGlobalId') {
        return {
          ...prev,
          tenantGlobalId: value,
          tenantCorporativoId: '',
          rolCorporativoId: '',
        };
      }

      if (key === 'tenantCorporativoId') {
        void refreshRolesCorporativos(value);
        return {
          ...prev,
          tenantCorporativoId: value,
          rolCorporativoId: '',
        };
      }

      return { ...prev, [key]: value };
    });
  };

  const resetForm = () => {
    setForm({
      ...EMPTY_FORM,
      tenantGlobalId: actor?.tenantGlobalId || form.tenantGlobalId,
      tenantCorporativoId: actor?.tenantCorporativoId || '',
    });
  };

  const handleSubmit = async (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();

    const requiredFields: Array<keyof EmpleadoFormState> = [
      'nombre',
      'apellido',
      'correo',
      'password',
      'cc',
      'telefono',
      'direccion',
      'fecha_nacimiento',
      'tenantCorporativoId',
      'rolCorporativoId',
    ];

    const missing = requiredFields.filter((field) => !String(form[field] || '').trim());
    if (missing.length) {
      toast.error(`Completa los campos obligatorios: ${missing.join(', ')}`);
      return;
    }

    const payload: CrearEmpleadoGlobalPayload = {
      correo: form.correo.trim(),
      password: form.password.trim(),
      nombre: form.nombre.trim(),
      apellido: form.apellido.trim(),
      cc: form.cc.trim(),
      telefono: form.telefono.trim(),
      direccion: form.direccion.trim(),
      rh: form.rh.trim().toUpperCase(),
      fecha_nacimiento: form.fecha_nacimiento,
      tenantGlobalId: actor?.tenantSuperAdminId ? form.tenantGlobalId : undefined,
      tenantCorporativoId: form.tenantCorporativoId,
      rolCorporativoId: form.rolCorporativoId,
      cargo: form.cargo.trim() || undefined,
      tipoEmpleado: form.tipoEmpleado,
      estadoLaboral: form.estadoLaboral,
    };

    setSubmitting(true);
    try {
      await createEmpleadoGlobal(payload);
      toast.success('Empleado creado correctamente');
      resetForm();
      await refreshEmpleados(form.tenantGlobalId, form.tenantCorporativoId || undefined);
    } catch (error: unknown) {
      toast.error((error as { message?: string } | null)?.message || 'No se pudo crear el empleado');
    } finally {
      setSubmitting(false);
    }
  };

  const resetRolForm = () => {
    setRolNombre('');
    setRolEditandoId(null);
  };

  const resetParametroForm = () => {
    setParamValor('');
    setParamEditandoId(null);
  };

  const handleSaveRol = async () => {
    const nombre = rolNombre.trim();
    if (!form.tenantCorporativoId) {
      toast.error('Selecciona un tenant corporativo para gestionar sus roles');
      return;
    }
    if (!nombre) {
      toast.error('Escribe el nombre del rol corporativo');
      return;
    }

    setSavingRol(true);
    try {
      if (rolEditandoId) {
        await updateRolCorporativo(rolEditandoId, { rol: nombre });
        toast.success('Rol corporativo actualizado');
      } else {
        await createRolCorporativo({
          rol: nombre,
          tenantCorporativoId: form.tenantCorporativoId,
        });
        toast.success('Rol corporativo creado');
      }
      resetRolForm();
      await refreshRolesCorporativos(form.tenantCorporativoId);
    } catch (error: unknown) {
      toast.error((error as { message?: string } | null)?.message || 'No se pudo guardar el rol corporativo');
    } finally {
      setSavingRol(false);
    }
  };

  const handleEditRol = (role: RolCorporativoOption) => {
    setRolEditandoId(role.id);
    setRolNombre(role.label);
  };

  const handleDeleteRol = async (role: RolCorporativoOption) => {
    if (!window.confirm(`Deseas eliminar el rol ${role.label}?`)) return;

    setDeletingRolId(role.id);
    try {
      await deleteRolCorporativo(role.id);
      toast.success('Rol corporativo eliminado');
      if (form.rolCorporativoId === role.id) {
        setForm((prev) => ({ ...prev, rolCorporativoId: '' }));
      }
      if (rolEditandoId === role.id) {
        resetRolForm();
      }
      await refreshRolesCorporativos(form.tenantCorporativoId || undefined);
    } catch (error: unknown) {
      toast.error((error as { message?: string } | null)?.message || 'No se pudo eliminar el rol corporativo');
    } finally {
      setDeletingRolId(null);
    }
  };

  const handleSaveParametro = async () => {
    const valor = paramValor.trim();
    if (!form.tenantCorporativoId) {
      toast.error('Selecciona un tenant corporativo para parametrizar empleados');
      return;
    }
    if (!valor) {
      toast.error('Escribe el valor de la opcion');
      return;
    }

    setSavingParametro(true);
    try {
      if (paramEditandoId) {
        await updateParametrizacionEmpleado(paramEditandoId, valor);
        toast.success('Parametro actualizado');
      } else {
        await createParametrizacionEmpleado({
          tenantCorporativoId: form.tenantCorporativoId,
          tipo: paramTipo,
          valor,
        });
        toast.success('Parametro creado');
      }
      resetParametroForm();
      await refreshParametrizacionEmpleado(form.tenantCorporativoId);
    } catch (error: unknown) {
      toast.error((error as { message?: string } | null)?.message || 'No se pudo guardar el parametro');
    } finally {
      setSavingParametro(false);
    }
  };

  const handleEditParametro = (item: ParametrizacionEmpleadoOption) => {
    setParamTipo(item.tipo);
    setParamValor(item.valor);
    setParamEditandoId(item.id);
  };

  const handleDeleteParametro = async (item: ParametrizacionEmpleadoOption) => {
    if (item.isDefault) return;
    if (!window.confirm(`Deseas eliminar ${item.valor}?`)) return;

    setDeletingParametroId(item.id);
    try {
      await deleteParametrizacionEmpleado(item.id);
      toast.success('Parametro eliminado');
      if (paramEditandoId === item.id) resetParametroForm();
      await refreshParametrizacionEmpleado(form.tenantCorporativoId || undefined);
    } catch (error: unknown) {
      toast.error((error as { message?: string } | null)?.message || 'No se pudo eliminar el parametro');
    } finally {
      setDeletingParametroId(null);
    }
  };

  const totalActivos = useMemo(
    () => empleados.filter((empleado) => empleado.estadoLaboral === 'ACTIVO').length,
    [empleados]
  );

  return {
    actor,
    tenantGlobales,
    rolesCorporativos,
    empleados,
    form,
    search,
    setSearch,
    loading,
    loadingTable,
    submitting,
    rolNombre,
    setRolNombre,
    rolEditandoId,
    rolModalOpen,
    setRolModalOpen,
    savingRol,
    deletingRolId,
    paramModalOpen,
    setParamModalOpen,
    paramTipo,
    setParamTipo,
    paramValor,
    setParamValor,
    paramEditandoId,
    savingParametro,
    deletingParametroId,
    actorBadge,
    corporativosDisponibles,
    rolesDisponibles,
    parametrosPorTipo,
    parametrosModalList,
    empleadosFiltrados,
    refreshEmpleados,
    handleField,
    resetForm,
    handleSubmit,
    resetRolForm,
    resetParametroForm,
    handleSaveRol,
    handleEditRol,
    handleDeleteRol,
    handleSaveParametro,
    handleEditParametro,
    handleDeleteParametro,
    totalActivos,
  };
}

import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { toast } from 'react-toastify';
import { tenantDbService, type TenantDisponible, type ContenedorParametrizacion } from '@/app/services/tenantDbService';
import { NOMBRE_CONTENEDOR_MANUAL, buildCorporativoMapKey } from '../tenantDbManagerTipos';
import { useAjustarAlCambiar } from '../useAjustarAlCambiar';

/**
 * Contenedores por tenant: su carga (visibles y por empresa) y el diálogo de parametrización
 * que permite crear uno nuevo.
 */
export function useContenedoresTenant({ esSuperAdmin }: { esSuperAdmin: boolean }) {
  const [contenedoresPorTenant, setContenedoresPorTenant] = useState<Map<string, ContenedorParametrizacion[]>>(new Map());

  const [contenedoresVisibles, setContenedoresVisibles] = useState<ContenedorParametrizacion[]>([]);

  // ── Dialog parametrización ──
  const [dlgParametrizacion, setDlgParametrizacion] = useState(false);

  const [tenantParaParametrizar, setTenantParaParametrizar] = useState<TenantDisponible | null>(null);

  const [formContenedor, setFormContenedor] = useState({
    parentContenedorId: '',
    nombre: '',
    apisDominios: '',
    dominioFrontend: '',
    descripcion: '',
  });

  const [nombreContenedorSeleccionado, setNombreContenedorSeleccionado] = useState<string>(NOMBRE_CONTENEDOR_MANUAL);

  const [parametrizacionLoading, setParametrizacionLoading] = useState(false);

  // Cada apertura del diálogo de parametrización: una creación anterior no puede tocar su formulario.
  const aperturaRef = useRef(0);

  const cargarContenedoresTenant = useCallback(async (tenantGlobalId: string, corporativoId?: string) => {
    try {
      if (corporativoId) {
        const porCorporativo = await tenantDbService.obtenerCorporativoConContenedores(corporativoId);
        const contenedoresCorporativo = Array.isArray(porCorporativo?.data?.contenedores)
          ? porCorporativo.data.contenedores
          : [];
        const tenantResuelto = String(porCorporativo?.data?.tenantGlobal?.iud || tenantGlobalId);

        if (contenedoresCorporativo.length > 0) {
          setContenedoresPorTenant((prev) => {
            const next = new Map(prev);
            next.set(tenantGlobalId, contenedoresCorporativo);
            next.set(tenantResuelto, contenedoresCorporativo);
            if (corporativoId) {
              next.set(buildCorporativoMapKey(corporativoId), contenedoresCorporativo);
            }
            return next;
          });
          return;
        }
      }

      // Sin tenantGlobal (empresa aun no vinculada) no hay id valido para previsualizar/listar por tenant.
      if (tenantGlobalId) {
        const preview = await tenantDbService.obtenerTenantConContenedores(tenantGlobalId);
        const contenedoresPreview = Array.isArray(preview?.data?.contenedores)
          ? preview.data.contenedores
          : [];

        if (contenedoresPreview.length > 0) {
          setContenedoresPorTenant((prev) => new Map(prev).set(tenantGlobalId, contenedoresPreview));
          return;
        }

        const listado = await tenantDbService.listarContenedores(tenantGlobalId, true);
        const contenedoresListado = Array.isArray(listado?.data) ? listado.data : [];
        if (contenedoresListado.length > 0) {
          setContenedoresPorTenant((prev) => {
            const next = new Map(prev);
            next.set(tenantGlobalId, contenedoresListado);
            if (corporativoId) {
              next.set(buildCorporativoMapKey(corporativoId), contenedoresListado);
            }
            return next;
          });
          return;
        }
      }

      if (corporativoId) {
        const porCorporativo = await tenantDbService.obtenerCorporativoConContenedores(corporativoId);
        const contenedoresCorporativo = Array.isArray(porCorporativo?.data?.contenedores)
          ? porCorporativo.data.contenedores
          : [];
        setContenedoresPorTenant((prev) => {
          const next = new Map(prev);
          next.set(tenantGlobalId, contenedoresCorporativo);
          next.set(buildCorporativoMapKey(corporativoId), contenedoresCorporativo);
          return next;
        });
        return;
      }

      setContenedoresPorTenant((prev) => {
        const next = new Map(prev);
        next.set(tenantGlobalId, []);
        if (corporativoId) {
          next.set(buildCorporativoMapKey(corporativoId), []);
        }
        return next;
      });
    } catch (err: unknown) {
      toast.error((err as Error)?.message ?? 'Error cargando contenedores');
    }
  }, []);

  const cargarContenedoresVisibles = useCallback(({ silent = false }: { silent?: boolean } = {}) => tenantDbService
    .listarContenedoresVisibles()
    .then((res) => {
      const data = Array.isArray(res?.data) ? res.data : [];
      setContenedoresVisibles(data);
      return data;
    })
    .catch((err: unknown) => {
      if (!silent) {
        toast.error((err as Error)?.message ?? 'Error cargando contenedores visibles');
      }
      return [];
    }), []);

  // Sin permiso de superadmin no hay contenedores visibles (durante el render, sin cascada desde el efecto).
  useAjustarAlCambiar([esSuperAdmin], () => { if (!esSuperAdmin) setContenedoresVisibles([]); }, { incluirMontaje: true });
  useEffect(() => {
    if (!esSuperAdmin) return;
    void cargarContenedoresVisibles();
  }, [esSuperAdmin, cargarContenedoresVisibles]);

  const handleAbrirParametrizacion = (tenant: TenantDisponible) => {
    aperturaRef.current += 1;
    setTenantParaParametrizar(tenant);
    setFormContenedor({ parentContenedorId: '', nombre: '', apisDominios: '', dominioFrontend: '', descripcion: '' });
    setNombreContenedorSeleccionado(NOMBRE_CONTENEDOR_MANUAL);
    setDlgParametrizacion(true);
  };

  // useMemo: evita que estos arrays cambien de referencia en cada render — si no,
  // el useEffect de abajo (que los lista como dependencia) se dispara en bucle infinito
  // cada vez que cargarContenedoresVisibles/cargarContenedoresTenant actualizan el estado.
  const contenedoresActualesTenant = useMemo(() => (
    tenantParaParametrizar
      ? (
        contenedoresVisibles.length > 0
          ? contenedoresVisibles
          : (
            contenedoresPorTenant.get(tenantParaParametrizar.iud)
            ?? contenedoresPorTenant.get(buildCorporativoMapKey(tenantParaParametrizar.corporativo?.iud))
            ?? []
          )
      )
      : []
  ), [tenantParaParametrizar, contenedoresVisibles, contenedoresPorTenant]);

  const nombresExistentesTenant = useMemo(() => Array.from(
    new Set(
      contenedoresActualesTenant
        .map((c) => String(c.nombre || '').trim())
        .filter(Boolean)
    )
  ), [contenedoresActualesTenant]);

  // Dispara el fetch SOLO cuando se abre el modal o cambia el tenant seleccionado.
  // No depende de los datos que el propio fetch produce (contenedoresVisibles/contenedoresPorTenant
  // cambian de referencia en cada respuesta, aunque el contenido sea el mismo) — si esos datos
  // estuvieran en las dependencias, cada respuesta dispararía el efecto de nuevo (bucle infinito).
  useEffect(() => {
    if (!dlgParametrizacion || !tenantParaParametrizar) return;

    void (async () => {
      const visibles = await cargarContenedoresVisibles({ silent: true });
      if (Array.isArray(visibles) && visibles.length > 0) {
        return;
      }

      await cargarContenedoresTenant(tenantParaParametrizar.iud, tenantParaParametrizar.corporativo?.iud);
    })();
  }, [dlgParametrizacion, tenantParaParametrizar, cargarContenedoresVisibles, cargarContenedoresTenant]);

  // Reacciona a los datos ya cargados (autoseleccionar nombre de contenedor) sin volver a pedirlos.
  useAjustarAlCambiar([
    dlgParametrizacion,
    tenantParaParametrizar,
    nombresExistentesTenant,
    nombreContenedorSeleccionado,
    formContenedor.nombre,
    contenedoresActualesTenant,
  ], () => {
    if (!dlgParametrizacion || !tenantParaParametrizar) return;

    if (nombresExistentesTenant.length === 1 && !formContenedor.nombre.trim()) {
      const unicoNombre = nombresExistentesTenant[0];
      setNombreContenedorSeleccionado(unicoNombre);
      setFormContenedor((prev) => ({ ...prev, nombre: unicoNombre }));
      return;
    }

    if (nombresExistentesTenant.length > 1 && !nombresExistentesTenant.includes(nombreContenedorSeleccionado)) {
      setNombreContenedorSeleccionado('');
    }
  }, { incluirMontaje: true });

  const handleCrearContenedor = async () => {
    if (!tenantParaParametrizar || !formContenedor.nombre.trim() || !formContenedor.apisDominios.trim()) {
      toast.warning('Completa el nombre y ambos dominios (APIs y Frontend)');
      return;
    }

    const apertura = aperturaRef.current;
    setParametrizacionLoading(true);
    try {
      await tenantDbService.crearContenedor(tenantParaParametrizar.corporativo?.iud || '', {
        nombre: formContenedor.nombre,
        apisDominios: formContenedor.apisDominios,
        parentContenedorId: formContenedor.parentContenedorId || undefined,
        dominioFrontend: formContenedor.dominioFrontend || undefined,
        descripcion: formContenedor.descripcion || undefined,
      });

      toast.success('Contenedor creado exitosamente');
      if (apertura === aperturaRef.current) {
        setFormContenedor({ parentContenedorId: '', nombre: '', apisDominios: '', dominioFrontend: '', descripcion: '' });
        setNombreContenedorSeleccionado(NOMBRE_CONTENEDOR_MANUAL);
      }
      const visibles = await cargarContenedoresVisibles({ silent: true });
      if (!Array.isArray(visibles) || visibles.length === 0) {
        void cargarContenedoresTenant(tenantParaParametrizar.iud, tenantParaParametrizar.corporativo?.iud);
      }
    } catch (err: unknown) {
      toast.error((err as Error)?.message ?? 'Error creando contenedor');
    } finally {
      setParametrizacionLoading(false);
    }
  };

  return {
    contenedoresPorTenant,
    setContenedoresPorTenant,
    contenedoresVisibles,
    cargarContenedoresTenant,
    cargarContenedoresVisibles,
    dlgParametrizacion,
    setDlgParametrizacion,
    tenantParaParametrizar,
    setTenantParaParametrizar,
    formContenedor,
    setFormContenedor,
    nombreContenedorSeleccionado,
    setNombreContenedorSeleccionado,
    parametrizacionLoading,
    handleAbrirParametrizacion,
    contenedoresActualesTenant,
    nombresExistentesTenant,
    handleCrearContenedor,
  };
}

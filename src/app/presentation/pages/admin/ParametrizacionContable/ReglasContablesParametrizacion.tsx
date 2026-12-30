import { ArrowRight, Calculator, FileDigit, Layers, Loader2, Percent, Pencil, Plus, Power, PowerOff, RefreshCw, Save, Settings2, Tag, Trash2 } from 'lucide-react';
import { toast } from 'react-toastify';
import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from '@/components/ui/table';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select';
import { Checkbox } from '@/components/ui/checkbox';
import { Label } from '@/components/ui/label';
import { Dialog, DialogContent, DialogDescription, DialogFooter, DialogHeader, DialogTitle } from '@/components/ui/dialog';
import AmbitoReglaContableModal from '../components/reglas-contables/AmbitoReglaContableModal';
import TipoReglaContableModal from '../components/reglas-contables/TipoReglaContableModal';
import TarifaReglaContableModal from '../components/reglas-contables/TarifaReglaContableModal';
import CatalogoCodigosDianModal from '../components/reglas-contables/CatalogoCodigosDianModal';
import AlcanceReglasOcModal from '../components/reglas-contables/AlcanceReglasOcModal';
import ReglaContableFormSubmodal from '../components/reglas-contables/ReglaContableFormSubmodal';
import { labelBaseCalculo } from '../components/reglas-contables/reglasContablesConstants';
import { reglasContablesUi } from '../components/reglas-contables/reglasContablesUi';
import AuditoriaResumenCell from '../components/reglas-contables/AuditoriaResumenCell';
import AuditoriaCrudButton from '@/app/presentation/components/auditoria/AuditoriaCrudButton';
import { useReglasContablesParametrizacion } from './hooks/useReglasContablesParametrizacion';
import { ReglasContablesParametrizacionProps } from './hooks/reglasContablesParametrizacionTipos';
import AyudaFlujo from '@/app/presentation/components/ayuda/AyudaFlujo';
import { AYUDA_ELIMINAR_REGLA } from '@/app/presentation/components/ayuda/contenidos/ayudaContabilidad';
export type { ReglasContablesParametrizacionProps } from './hooks/reglasContablesParametrizacionTipos';

export default function ReglasContablesParametrizacion(props: ReglasContablesParametrizacionProps): React.ReactElement {
  const { embedded = false, saving = false, onReglasActualizadas, modoResumen = false, onIrACompleta } = props;
  const {
    reglasFiltradas,
    tiposEnUso,
    toggleSeleccionada,
    todasVisiblesSeleccionadas,
    toggleTodasVisibles,
    aplicarEstadoMasivo,
    reglaUnicaSeleccionada,
    reglaEsDeCompra,
    crearCategoriaInline,
    panelBackendId,
    panelCategoriaLabel,
    togglePanelCategoria,
    guardarParametrizacionProductos,
    cargar,
    handleGuardada,
    eliminarRegla,
    ejecutarEliminacion,
    reglas,
    loading,
    submodalOpen,
    setSubmodalOpen,
    registroEditar,
    setRegistroEditar,
    eliminandoCodigo,
    reglaAEliminar,
    setReglaAEliminar,
    tipoModalOpen,
    setTipoModalOpen,
    ambitoModalOpen,
    setAmbitoModalOpen,
    tarifaModalOpen,
    setTarifaModalOpen,
    codigosDianModalOpen,
    setCodigosDianModalOpen,
    tiposRefreshKey,
    setTiposRefreshKey,
    ambitosRefreshKey,
    setAmbitosRefreshKey,
    tarifasRefreshKey,
    setTarifasRefreshKey,
    filtroTipo,
    setFiltroTipo,
    seleccionadas,
    setSeleccionadas,
    bulkSaving,
    proveedoresCatalogo,
    responsabilidadesCatalogo,
    panelProveedoresSel,
    setPanelProveedoresSel,
    panelResponsabilidadesSel,
    setPanelResponsabilidadesSel,
    proveedorParaAgregar,
    setProveedorParaAgregar,
    panelSaving,
    setAmbitosOc,
    ambitosOcModalOpen,
    setAmbitosOcModalOpen,
    nuevaCategoriaNombre,
    setNuevaCategoriaNombre,
    creandoCategoria,
    labelAmbito,
    labelTipo,
  } = useReglasContablesParametrizacion(props);

  const barraSuperior = (

    <div className="flex flex-col gap-3 rounded-lg border border-primary/20 bg-primary/5 p-3 sm:flex-row sm:flex-wrap sm:items-center sm:justify-between">

      <div className="flex flex-wrap gap-2">

        {!modoResumen ? (
          <>
            <Button type="button" variant="outline" size="sm" onClick={() => setTipoModalOpen(true)} disabled={saving}>

              <Tag className="mr-2 h-4 w-4" />

              Parametrizar tipos

            </Button>

            <Button type="button" variant="outline" size="sm" onClick={() => setAmbitoModalOpen(true)} disabled={saving}>

              <Layers className="mr-2 h-4 w-4" />

              Parametrizar ámbitos

            </Button>

            <Button type="button" variant="outline" size="sm" onClick={() => setTarifaModalOpen(true)} disabled={saving}>

              <Percent className="mr-2 h-4 w-4" />

              Parametrizar tarifas

            </Button>

            <Button type="button" variant="outline" size="sm" onClick={() => setCodigosDianModalOpen(true)} disabled={saving}>

              <FileDigit className="mr-2 h-4 w-4" />

              Códigos DIAN

            </Button>

            <Button type="button" variant="outline" size="sm" onClick={() => setAmbitosOcModalOpen(true)} disabled={saving}>

              <Settings2 className="mr-2 h-4 w-4" />

              Alcance reglas OC

            </Button>
          </>
        ) : (
          <>
            <Select value={filtroTipo || 'TODOS'} onValueChange={(v) => setFiltroTipo(v === 'TODOS' ? '' : v)}>
              <SelectTrigger className="h-8 w-[220px] text-sm">
                <SelectValue placeholder="Filtrar por tipo" />
              </SelectTrigger>
              <SelectContent>
                <SelectItem value="TODOS">Todos los tipos</SelectItem>
                {tiposEnUso.map((codigo) => (
                  <SelectItem key={codigo} value={codigo}>{labelTipo(codigo)}</SelectItem>
                ))}
              </SelectContent>
            </Select>
            <Button type="button" variant="outline" size="sm" onClick={() => setAmbitosOcModalOpen(true)} disabled={saving}>
              <Settings2 className="mr-2 h-4 w-4" />
              Alcance OC
            </Button>
          </>
        )}

      </div>

      <div className="flex flex-wrap gap-2">

        <Button type="button" variant="outline" size="sm" onClick={() => void cargar()} disabled={loading || saving}>

          {loading ? <Loader2 className="mr-2 h-4 w-4 animate-spin" /> : <RefreshCw className="mr-2 h-4 w-4" />}

          Recargar

        </Button>

        {modoResumen ? (
          onIrACompleta ? (
            <Button type="button" size="sm" className={reglasContablesUi.btnPrimary} onClick={onIrACompleta} disabled={saving}>
              Parametrización completa
              <ArrowRight className="ml-2 h-4 w-4" />
            </Button>
          ) : null
        ) : (
          <Button

            type="button"

            size="sm"

            className={reglasContablesUi.btnPrimary}

            onClick={() => {

              setRegistroEditar(null);

              setSubmodalOpen(true);

            }}

            disabled={saving}

          >

            <Plus className="mr-2 h-4 w-4" />

            Agregar regla

          </Button>
        )}

      </div>

    </div>

  );




  const barraSeleccion = seleccionadas.size > 0 ? (
    <div className="space-y-3 rounded-lg border border-primary/20 bg-primary/5 p-3">
      <div className="flex flex-wrap items-center gap-2 text-sm">
        <span className="text-muted-foreground">{seleccionadas.size} seleccionada(s)</span>
        <Button type="button" variant="outline" size="sm" disabled={bulkSaving} onClick={() => void aplicarEstadoMasivo(true)}>
          <Power className="mr-2 h-4 w-4" />
          Activar
        </Button>
        <Button type="button" variant="outline" size="sm" disabled={bulkSaving} onClick={() => void aplicarEstadoMasivo(false)}>
          <PowerOff className="mr-2 h-4 w-4" />
          Desactivar
        </Button>
        <Button type="button" variant="ghost" size="sm" disabled={bulkSaving} onClick={() => setSeleccionadas(new Set())}>
          Limpiar selección
        </Button>
      </div>

      {reglaUnicaSeleccionada && reglaEsDeCompra(reglaUnicaSeleccionada) ? (
        <div className="space-y-3 rounded-md border border-border bg-background p-3">
          <div>
            <Label>Proveedores y responsabilidades de "{reglaUnicaSeleccionada.codigo}"</Label>
            <p className={reglasContablesUi.description}>
              Selecciona proveedores existentes y las responsabilidades DIAN que deben cumplir. Esta
              asociaci&oacute;n se eval&uacute;a al seleccionar el proveedor en la orden de compra.
            </p>
            <p className="hidden">
              Marca categorías y, si quieres restringir aún más, productos específicos. Sin selección de
              categorías, aplica a todo el catálogo. Esta asociación es la que se usa al resolver el
              impuesto en la orden de compra.
            </p>
          </div>

          <Select
            value={proveedorParaAgregar || undefined}
            onValueChange={(id) => {
              setProveedorParaAgregar('');
              setPanelProveedoresSel((prev) => [...new Set([...prev, id])]);
            }}
          >
            <SelectTrigger className="max-w-md">
              <SelectValue placeholder="Agregar proveedor creado" />
            </SelectTrigger>
            <SelectContent>
              {proveedoresCatalogo
                .filter((proveedor) => !panelProveedoresSel.includes(panelBackendId(proveedor)))
                .map((proveedor) => {
                  const id = panelBackendId(proveedor);
                  return <SelectItem key={id} value={id}>{panelCategoriaLabel(proveedor)}</SelectItem>;
                })}
            </SelectContent>
          </Select>

          {proveedoresCatalogo.length === 0 ? (
            <p className="text-sm text-muted-foreground">
              No hay proveedores activos creados para parametrizar esta regla.
              <span className="hidden">
              No hay categorías activas. Crea la primera aquí mismo para darle alcance a la regla.
              </span>
            </p>
          ) : (
            <div className="grid max-h-48 gap-2 overflow-auto sm:grid-cols-2">
              {proveedoresCatalogo.map((categoria) => {
                const id = panelBackendId(categoria);
                const checked = panelProveedoresSel.includes(id);
                return (
                  <label key={id} className="flex items-center gap-2 rounded-md border px-3 py-2 text-sm">
                    <Checkbox
                      checked={checked}
                      disabled={panelSaving}
                      onCheckedChange={(value) => togglePanelCategoria(id, value === true)}
                    />
                    <span className="min-w-0 truncate">{panelCategoriaLabel(categoria)}</span>
                  </label>
                );
              })}
            </div>
          )}

          <div className="hidden">
            <Input
              className={`${reglasContablesUi.input} h-8 w-56`}
              value={nuevaCategoriaNombre}
              onChange={(e) => setNuevaCategoriaNombre(e.target.value)}
              placeholder="Nueva categoría (ej: Aseo)"
              disabled={creandoCategoria || panelSaving}
            />
            <Button
              type="button"
              variant="outline"
              size="sm"
              onClick={() => void crearCategoriaInline()}
              disabled={creandoCategoria || panelSaving}
            >
              {creandoCategoria ? <Loader2 className="mr-2 h-4 w-4 animate-spin" /> : <Plus className="mr-2 h-4 w-4" />}
              Crear categoría
            </Button>
          </div>

          <div className="space-y-2">
            <Label>Responsabilidades DIAN requeridas</Label>
            <div className="grid gap-2 sm:grid-cols-2">
              {responsabilidadesCatalogo.map((responsabilidad) => (
                <label key={responsabilidad.codigo} className="flex items-center gap-2 rounded-md border px-3 py-2 text-sm">
                  <Checkbox
                    checked={panelResponsabilidadesSel.includes(responsabilidad.codigo)}
                    disabled={panelSaving}
                    onCheckedChange={(checked) => {
                      setPanelResponsabilidadesSel((prev) => {
                        if (checked === true) {
                          if (responsabilidad.codigo === 'R-99-PN') return ['R-99-PN'];
                          return [...new Set([...prev.filter((codigo) => codigo !== 'R-99-PN'), responsabilidad.codigo])];
                        }
                        return prev.filter((codigo) => codigo !== responsabilidad.codigo);
                      });
                    }}
                  />
                  <span>{responsabilidad.codigo} · {responsabilidad.nombre}</span>
                </label>
              ))}
            </div>
          </div>

          <div className="flex justify-end">
            <Button type="button" size="sm" className={reglasContablesUi.btnPrimary} disabled={panelSaving} onClick={() => void guardarParametrizacionProductos()}>
              {panelSaving ? <Loader2 className="mr-2 h-4 w-4 animate-spin" /> : <Save className="mr-2 h-4 w-4" />}
              Guardar parametrización
            </Button>
          </div>
        </div>
      ) : (
        <p className="text-xs text-muted-foreground">Selecciona una sola regla para parametrizar sus productos/categorías.</p>
      )}
    </div>
  ) : null;


  const tabla = (

    <div className={reglasContablesUi.tableWrap}>

      <Table>

        <TableHeader>

          <TableRow>

            <TableHead className="w-10">
              <Checkbox
                checked={todasVisiblesSeleccionadas}
                onCheckedChange={(v) => toggleTodasVisibles(v === true)}
                aria-label="Seleccionar todas"
              />
            </TableHead>

            <TableHead className={reglasContablesUi.tableHead}>Código</TableHead>

            <TableHead className={reglasContablesUi.tableHead}>Nombre</TableHead>

            <TableHead className={reglasContablesUi.tableHead}>Tipo</TableHead>

            <TableHead className={`${reglasContablesUi.tableHead} text-right`}>Tarifa %</TableHead>

            <TableHead className={reglasContablesUi.tableHead}>Base</TableHead>

            <TableHead className={reglasContablesUi.tableHead}>Ámbito</TableHead>

            <TableHead className={reglasContablesUi.tableHead}>Aplicacion</TableHead>

            <TableHead className={reglasContablesUi.tableHead}>Estado</TableHead>
            <TableHead className={reglasContablesUi.tableHead}>Auditoría</TableHead>

            <TableHead className={`${reglasContablesUi.tableHead} text-right`}>Acciones</TableHead>

          </TableRow>

        </TableHeader>

        <TableBody>

          {reglasFiltradas.map((regla) => (

            <TableRow key={regla.codigo} className={reglasContablesUi.tableRowHover}>

              <TableCell>
                <Checkbox
                  checked={seleccionadas.has(regla.codigo)}
                  onCheckedChange={(v) => toggleSeleccionada(regla.codigo, v === true)}
                  aria-label={`Seleccionar ${regla.codigo}`}
                />
              </TableCell>

              <TableCell className="font-medium">

                <span className="flex flex-wrap items-center gap-1">

                  {regla.codigo}

                  {regla.esSistema ? (

                    <Badge variant="outline" className={reglasContablesUi.badgeSistema}>

                      Sistema

                    </Badge>

                  ) : null}

                </span>

              </TableCell>

              <TableCell>{regla.nombre}</TableCell>

              <TableCell>{labelTipo(regla.tipo)}</TableCell>

              <TableCell className="text-right">{Number(regla.tarifa || 0).toFixed(2)}</TableCell>

              <TableCell className="text-xs">{labelBaseCalculo(regla.baseCalculo)}</TableCell>

              <TableCell>{labelAmbito(regla.aplicaEn)}</TableCell>

              <TableCell>{regla.aplicaEnCarrito ? 'Masiva en productos' : 'Individual'}</TableCell>

              <TableCell>{regla.estado ? 'Activa' : 'Inactiva'}</TableCell>
              <TableCell><AuditoriaResumenCell auditoria={regla.auditoriaResumen} /></TableCell>

              <TableCell className="text-right">
                <div className="flex justify-end gap-1">
                  <AuditoriaCrudButton entidad="REGLA_CONTABLE" entidadId={regla.iud || regla._id} titulo={`Auditoría de ${regla.nombre}`} />

                  <Button

                    type="button"

                    variant="ghost"

                    size="icon"

                    className="h-8 w-8 text-primary"

                    title="Editar"

                    disabled={saving || eliminandoCodigo === regla.codigo}

                    onClick={() => {

                      setRegistroEditar(regla);

                      setSubmodalOpen(true);

                    }}

                  >

                    <Pencil className="h-4 w-4" />

                  </Button>

                  <Button

                    type="button"

                    variant="ghost"

                    size="icon"

                    className="h-8 w-8 text-destructive"

                    title={regla.esSistema ? 'Desactivar' : 'Eliminar'}

                    disabled={saving || eliminandoCodigo === regla.codigo}

                    onClick={() => void eliminarRegla(regla)}

                  >

                    <Trash2 className="h-4 w-4" />

                  </Button>

                </div>

              </TableCell>

            </TableRow>

          ))}

          {!loading && reglasFiltradas.length === 0 ? (

            <TableRow>

              <TableCell colSpan={11} className="py-8 text-center text-muted-foreground">

                {reglas.length === 0
                  ? 'No hay reglas parametrizadas. Use «Agregar regla» o recargue para sembrar las predeterminadas.'
                  : 'No hay reglas de este tipo.'}

              </TableCell>

            </TableRow>

          ) : null}

        </TableBody>

      </Table>

    </div>

  );




  const modales = (

    <>

      <ReglaContableFormSubmodal

        open={submodalOpen}

        onOpenChange={(next) => {

          setSubmodalOpen(next);

          if (!next) setRegistroEditar(null);

        }}

        saving={saving}

        registro={registroEditar}

        onGuardada={handleGuardada}

        tiposRefreshKey={tiposRefreshKey}
        ambitosRefreshKey={ambitosRefreshKey}

        tarifasRefreshKey={tarifasRefreshKey}

        onAbrirParametrizacionTipos={() => setTipoModalOpen(true)}

        onAbrirParametrizacionAmbitos={() => setAmbitoModalOpen(true)}

        onAbrirParametrizacionTarifas={() => setTarifaModalOpen(true)}

      />

      <TipoReglaContableModal

        open={tipoModalOpen}

        onOpenChange={setTipoModalOpen}

        saving={saving}

        onTiposActualizados={() => {

          setTiposRefreshKey((k) => k + 1);

          setTarifasRefreshKey((k) => k + 1);

          toast.success('Catálogo de tipos actualizado.');

        }}

      />

      <AmbitoReglaContableModal

        open={ambitoModalOpen}

        onOpenChange={setAmbitoModalOpen}

        saving={saving}

        onAmbitosActualizados={() => {

          setAmbitosRefreshKey((k) => k + 1);

          toast.success('Catálogo de ámbitos actualizado.');

        }}

      />

      <TarifaReglaContableModal

        open={tarifaModalOpen}

        onOpenChange={setTarifaModalOpen}

        saving={saving}

        tiposRefreshKey={tiposRefreshKey}

        ambitosRefreshKey={ambitosRefreshKey}

        onTarifasActualizadas={() => {

          setTarifasRefreshKey((k) => k + 1);

          toast.success('Catálogo de tarifas actualizado.');

        }}

      />

      <CatalogoCodigosDianModal
        open={codigosDianModalOpen}
        onOpenChange={setCodigosDianModalOpen}
      />

      <AlcanceReglasOcModal
        open={ambitosOcModalOpen}
        onOpenChange={setAmbitosOcModalOpen}
        onSaved={(ambitos) => {
          setAmbitosOc(ambitos);
          void cargar();
          onReglasActualizadas?.();
        }}
      />

      {/* Confirmación de eliminación (modal propio: no se usa window.confirm). */}
      <Dialog
        open={reglaAEliminar !== null}
        onOpenChange={(abierto) => {
          if (!abierto && !eliminandoCodigo) setReglaAEliminar(null);
        }}
      >
        <DialogContent className="max-w-md">
          <DialogHeader>
            <DialogTitle className="flex items-center gap-2">
              <Trash2 className="h-5 w-5 text-destructive" />
              {reglaAEliminar?.esSistema ? 'Desactivar regla' : 'Eliminar regla'}
            </DialogTitle>
            <DialogDescription>
              {reglaAEliminar?.esSistema
                ? 'Es una regla del sistema: no se elimina, se desactiva.'
                : 'Esta acción no se puede deshacer.'}
            </DialogDescription>
          </DialogHeader>
          <AyudaFlujo id="btn-ayuda-reglascontablesparametrizacion-1" tema="eliminar regla" bloques={AYUDA_ELIMINAR_REGLA} />

          <div className="rounded-md border border-border bg-muted/30 p-3 text-sm">
            <p className="font-semibold">{reglaAEliminar?.codigo}</p>
            {reglaAEliminar?.nombre ? <p className="text-muted-foreground">{reglaAEliminar.nombre}</p> : null}
          </div>

          <DialogFooter className="gap-2 sm:gap-2">
            <Button
              type="button"
              variant="outline"
              onClick={() => setReglaAEliminar(null)}
              disabled={eliminandoCodigo !== null}
            >
              Cancelar
            </Button>
            <Button
              type="button"
              variant="destructive"
              disabled={eliminandoCodigo !== null}
              onClick={() => {
                const regla = reglaAEliminar;
                if (regla) void ejecutarEliminacion(regla).finally(() => setReglaAEliminar(null));
              }}
            >
              {eliminandoCodigo !== null ? <Loader2 className="mr-2 h-4 w-4 animate-spin" /> : null}
              {reglaAEliminar?.esSistema ? 'Sí, desactivar' : 'Sí, eliminar'}
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>
    </>

  );




  const contenido = (

    <div className="space-y-4">

      {barraSuperior}

      {barraSeleccion}

      {tabla}

      {modales}

    </div>

  );




  if (embedded) {

    return contenido;

  }



  return (

    <Card className="border-primary/20">

      <CardHeader>

        <CardTitle className="flex items-center gap-2 text-primary">

          <Calculator className="h-5 w-5" />

          Reglas contables y comerciales

        </CardTitle>

        <CardDescription>

          Parametrice tipos, ámbitos, tarifas y reglas que alimentan el cálculo de costos, impuestos y precios de venta.

        </CardDescription>

      </CardHeader>

      <CardContent>{contenido}</CardContent>

    </Card>

  );


}

import AlcanceMetodosPagoModal from '../components/metodos-pago/AlcanceMetodosPagoModal';
import { CreditCard, Eye, Landmark, Loader2, Pencil, Plus, RefreshCw, Trash2 } from 'lucide-react';
import { Checkbox } from '@/components/ui/checkbox';
import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import { Dialog, DialogContent, DialogFooter, DialogHeader, DialogTitle } from '@/components/ui/dialog';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from '@/components/ui/table';
import MetodoPagoFormSubmodal from '../components/metodos-pago/MetodoPagoFormSubmodal';
import CatalogoMediosPagoDianModal from '../components/metodos-pago/CatalogoMediosPagoDianModal';
import { reglasContablesUi } from '../components/reglas-contables/reglasContablesUi';
import BancosCatalogoAdmin from '@/app/presentation/components/perfil/BancosCatalogoAdmin';
import { GovernedButton, PAYMENT_METHOD_ACTION_IDS } from '@/app/presentation/actions';
import { useMetodosPagoParametrizacion } from './hooks/useMetodosPagoParametrizacion';
import { MetodosPagoParametrizacionProps, USOS_METODO, usosDe } from './hooks/metodosPagoParametrizacionTipos';
export type { MetodosPagoParametrizacionProps } from './hooks/metodosPagoParametrizacionTipos';

export default function MetodosPagoParametrizacion(props: MetodosPagoParametrizacionProps): React.ReactElement {
  const { embedded = false, saving = false, onMetodosActualizados } = props;
  const {
    cargar,
    seleccionarPadre,
    guardarPadre,
    desactivarPadre,
    handleGuardada,
    eliminarMetodo,
    alcanceOpen,
    setAlcanceOpen,
    metodos,
    padres,
    padreSeleccionado,
    modalPadreOpen,
    setModalPadreOpen,
    guardandoPadre,
    padreEditandoId,
    setPadreEditandoId,
    padreDraft,
    setPadreDraft,
    loading,
    submodalOpen,
    setSubmodalOpen,
    registroEditar,
    setRegistroEditar,
    registroVer,
    setRegistroVer,
    listadoCatalogosOpen,
    setListadoCatalogosOpen,
    catalogoDianOpen,
    setCatalogoDianOpen,
    catalogoBancosOpen,
    setCatalogoBancosOpen,
  } = useMetodosPagoParametrizacion(props);

  const barraSuperior = (
    <div className="flex flex-col gap-3 rounded-lg border border-primary/20 bg-primary/5 p-3 sm:flex-row sm:flex-wrap sm:items-center sm:justify-between">
      <p className="text-sm text-muted-foreground">
        Cada método declara a qué medio de pago DIAN (Efectivo/Tarjeta) mapea al facturar electrónicamente.
      </p>
      <div className="flex flex-wrap gap-2">
        <GovernedButton
          actionId={PAYMENT_METHOD_ACTION_IDS.VIEW_COLOMBIA_BANKS}
          type="button"
          variant="outline"
          size="sm"
          onClick={() => setCatalogoBancosOpen(true)}
          disabled={saving}
        >
          <Landmark className="mr-2 h-4 w-4" />
          Catálogo bancos Colombia
        </GovernedButton>
        <Button
          type="button"
          variant="outline"
          size="sm"
          onClick={() => setCatalogoDianOpen(true)}
          disabled={saving}
        >
          <Plus className="mr-2 h-4 w-4" />
          Catálogo DIAN
        </Button>
        <Button type="button" variant="outline" size="sm" onClick={() => void cargar()} disabled={loading || saving}>
          {loading ? <Loader2 className="mr-2 h-4 w-4 animate-spin" /> : <RefreshCw className="mr-2 h-4 w-4" />}
          Recargar
        </Button>
        <Button type="button" variant="outline" size="sm" onClick={() => setAlcanceOpen(true)} disabled={saving}>Dar alcance SA / TG</Button>
        <Button
          type="button"
          variant="outline"
          size="sm"
          onClick={() => setListadoCatalogosOpen(true)}
        >
          <Eye className="mr-2 h-4 w-4" />
          Visualizar catálogos
        </Button>
        <Button
          type="button"
          size="sm"
          variant="secondary"
          onClick={() => {
            setRegistroEditar(null);
            setSubmodalOpen(true);
          }}
          disabled={saving}
        >
          <Plus className="mr-2 h-4 w-4" />
          Agregar catálogo
        </Button>
        <Button
          type="button"
          size="sm"
          className={reglasContablesUi.btnPrimary}
          onClick={() => {
            setPadreEditandoId(null);
            setModalPadreOpen(true);
          }}
          disabled={saving || metodos.length === 0}
          title={metodos.length === 0 ? 'Primero registre un método en el catálogo' : undefined}
        >
          <Plus className="mr-2 h-4 w-4" />
          Agregar método
        </Button>
      </div>
    </div>
  );


  const tabla = (
    <div className="space-y-3">
      <div className="flex flex-wrap gap-2">
        {padres.map((padre) => (
          <Button
            key={padre.iud || padre._id}
            type="button"
            size="sm"
            variant={(padre.iud || padre._id) === (padreSeleccionado?.iud || padreSeleccionado?._id) ? 'default' : 'outline'}
            onClick={() => void seleccionarPadre(padre)}
          >
            {padre.nombreMetodoPago}
          </Button>
        ))}
      </div>
      <div className={reglasContablesUi.tableWrap}>
      <Table>
        <TableHeader>
          <TableRow>
            <TableHead className={reglasContablesUi.tableHead}>Código</TableHead>
            <TableHead className={reglasContablesUi.tableHead}>Nombre</TableHead>
            <TableHead className={reglasContablesUi.tableHead}>Catálogo asociado</TableHead>
            <TableHead className={reglasContablesUi.tableHead}>Pasarela</TableHead>
            <TableHead className={reglasContablesUi.tableHead}>Estado</TableHead>
            <TableHead className={reglasContablesUi.tableHead}>Auditoría</TableHead>
            <TableHead className={`${reglasContablesUi.tableHead} text-right`}>Acciones</TableHead>
          </TableRow>
        </TableHeader>
        <TableBody>
          {padres.map((metodo) => (
            <TableRow key={metodo.iud || metodo._id || metodo.codigo} className={reglasContablesUi.tableRowHover}>
              <TableCell className="font-medium">
                {metodo.codigo}
              </TableCell>
              <TableCell>{metodo.nombreMetodoPago}</TableCell>
              <TableCell>
                <Badge variant="secondary">{metodo.catalogoMetodoCodigo || '—'}</Badge>
              </TableCell>
              <TableCell>
                {metodo.pasarelaPago || '—'}
                <br />
                <span className="text-xs text-muted-foreground">
                  Aplica a: {usosDe(metodo).map(u => USOS_METODO.find(x => x.valor === u)?.etiqueta ?? u).join(', ')}
                </span>
              </TableCell>
              <TableCell>{metodo.estado ? 'Activo' : 'Inactivo'}</TableCell>
              <TableCell className="text-xs">
                {metodo.auditoriaResumen ? <>{metodo.auditoriaResumen.ultimaAccion}<br />{metodo.auditoriaResumen.usuarioCorreo || metodo.auditoriaResumen.usuarioId?.correo || metodo.auditoriaResumen.usuarioId?.email || 'Usuario autenticado'}<br />{metodo.auditoriaResumen.fecha ? new Date(metodo.auditoriaResumen.fecha).toLocaleString('es-CO') : ''}</> : 'Sin auditoría histórica'}
              </TableCell>
              <TableCell className="text-right">
                <Button variant="ghost" size="icon" title="Editar" disabled={metodo.puedeEditar === false} onClick={() => {
                  setPadreEditandoId(metodo.iud || metodo._id || null);
                  setPadreDraft({ codigo: metodo.codigo, nombreMetodoPago: metodo.nombreMetodoPago, descripcion: metodo.descripcion || '', catalogoMetodoCodigo: metodo.catalogoMetodoCodigo || '', pasarelaPago: metodo.pasarelaPago || '', aplicaA: usosDe(metodo) });
                  setModalPadreOpen(true);
                }}><Pencil className="h-4 w-4" /></Button>
                <Button variant="ghost" size="icon" title="Desactivar" disabled={!metodo.estado || metodo.puedeEditar === false} onClick={() => void desactivarPadre(metodo)}><Trash2 className="h-4 w-4" /></Button>
              </TableCell>
            </TableRow>
          ))}
          {!loading && padres.length === 0 ? (
            <TableRow>
              <TableCell colSpan={7} className="py-8 text-center text-muted-foreground">
                No hay métodos de pago registrados. Use «Agregar método» para crear el primero.
              </TableCell>
            </TableRow>
          ) : null}
        </TableBody>
      </Table>
      </div>
    </div>
  );


  const modal = (
    <MetodoPagoFormSubmodal
      open={submodalOpen}
      onOpenChange={(next) => {
        setSubmodalOpen(next);
        if (!next) setRegistroEditar(null);
      }}
      saving={saving}
      registro={registroEditar}
      onGuardada={handleGuardada}
    />
  );


  const modalPadre = (
    <Dialog open={modalPadreOpen} onOpenChange={(open) => { setModalPadreOpen(open); if (!open) setPadreEditandoId(null); }}>
      <DialogContent className="sm:max-w-md">
        <DialogHeader>
          <DialogTitle>{padreEditandoId ? 'Editar método de pago' : 'Agregar método de pago'}</DialogTitle>
        </DialogHeader>
        <div className="space-y-4">
          <div className="space-y-2">
            <Label>Código</Label>
            <Input value={padreDraft.codigo} onChange={e => setPadreDraft(p => ({ ...p, codigo: e.target.value }))} placeholder="Ej: WOMPI" />
          </div>
          <div className="space-y-2">
            <Label>Descripción</Label>
            <Input value={padreDraft.descripcion} onChange={e => setPadreDraft(p => ({ ...p, descripcion: e.target.value }))} />
          </div>
          <div className="space-y-2">
            <Label>Aplica a</Label>
            <div className="flex gap-4">
              {USOS_METODO.map(uso => (
                <label key={uso.valor} className="flex items-center gap-2 text-sm">
                  <Checkbox
                    checked={padreDraft.aplicaA.includes(uso.valor)}
                    onCheckedChange={(c) => setPadreDraft(p => ({
                      ...p,
                      aplicaA: c === true ? [...new Set([...p.aplicaA, uso.valor])] : p.aplicaA.filter(x => x !== uso.valor),
                    }))}
                  />
                  {uso.etiqueta}
                </label>
              ))}
            </div>
            <p className="text-xs text-muted-foreground">
              El checkout de membresía solo ofrece los métodos marcados «Membresía»; el de productos, los marcados «Productos».
            </p>
          </div>
          <div className="space-y-2">
            <Label>Registro del catálogo</Label>
            <select
              className="flex h-10 w-full rounded-md border border-input bg-background px-3 py-2 text-sm"
              value={padreDraft.catalogoMetodoCodigo}
              onChange={e => {
                const catalogoMetodoCodigo = e.target.value;
                const metodoSeleccionado = metodos.find(item => item.codigo === catalogoMetodoCodigo);
                setPadreDraft(p => ({
                  ...p,
                  catalogoMetodoCodigo,
                  nombreMetodoPago: metodoSeleccionado?.nombre || '',
                }));
              }}
            >
              <option value="">Seleccione un método del catálogo</option>
              {metodos.filter(item => item.estado).map(item => (
                <option key={item.codigo} value={item.codigo}>
                  {item.codigo} — {item.nombre}
                </option>
              ))}
            </select>
          </div>
          <div className="space-y-2">
            <Label>Alcance de la pasarela de pago</Label>
            <Input
              value={padreDraft.pasarelaPago}
              onChange={e => setPadreDraft(p => ({ ...p, pasarelaPago: e.target.value }))}
              placeholder="Ej: WOMPI"
            />
          </div>
        </div>
        <DialogFooter>
          <Button variant="outline" onClick={() => setModalPadreOpen(false)}>Cancelar</Button>
          <Button onClick={() => void guardarPadre()} disabled={guardandoPadre}>
            {guardandoPadre && <Loader2 className="mr-2 h-4 w-4 animate-spin" />}
            Guardar método
          </Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  );


  const contenido = (
    <div className="space-y-4">
      {barraSuperior}
      {tabla}
      {modal}
      {modalPadre}
      <CatalogoMediosPagoDianModal
        open={catalogoDianOpen}
        onOpenChange={setCatalogoDianOpen}
      />
      <Dialog open={catalogoBancosOpen} onOpenChange={setCatalogoBancosOpen}>
        <DialogContent className="max-h-[90vh] w-[min(96vw,72rem)] max-w-none overflow-y-auto">
          <DialogHeader>
            <DialogTitle>Catálogo de bancos de Colombia</DialogTitle>
          </DialogHeader>
          <BancosCatalogoAdmin />
        </DialogContent>
      </Dialog>
      <Dialog open={Boolean(registroVer)} onOpenChange={(open) => { if (!open) setRegistroVer(null); }}>
        <DialogContent className="sm:max-w-md">
          <DialogHeader>
            <DialogTitle>Detalle del método de pago</DialogTitle>
          </DialogHeader>
          {registroVer ? (
            <div className="space-y-3 text-sm">
              <div className="flex items-center justify-between gap-3">
                <span className="text-muted-foreground">Código</span>
                <span className="flex items-center gap-1 font-medium">
                  {registroVer.codigo}
                  {registroVer.esSistema ? (
                    <Badge variant="outline" className={reglasContablesUi.badgeSistema}>
                      Sistema
                    </Badge>
                  ) : null}
                </span>
              </div>
              <div className="flex items-center justify-between gap-3">
                <span className="text-muted-foreground">Nombre</span>
                <span className="font-medium">{registroVer.nombre}</span>
              </div>
              <div className="flex items-start justify-between gap-3">
                <span className="text-muted-foreground">Descripción</span>
                <span className="text-right">{registroVer.descripcion || '—'}</span>
              </div>
              <div className="flex items-center justify-between gap-3">
                <span className="text-muted-foreground">Medio de pago DIAN</span>
                <Badge variant="secondary">{registroVer.medioPagoDian}</Badge>
              </div>
              <div className="flex items-center justify-between gap-3">
                <span className="text-muted-foreground">Estado</span>
                <Badge variant={registroVer.estado ? 'secondary' : 'outline'}>
                  {registroVer.estado ? 'Activo' : 'Inactivo'}
                </Badge>
              </div>
              <div className="flex items-center justify-between gap-3">
                <span className="text-muted-foreground">Orden</span>
                <span className="font-medium">{registroVer.orden}</span>
              </div>
              {registroVer.metodoPagoId && typeof registroVer.metodoPagoId === 'object' ? (
                <div className="flex items-center justify-between gap-3">
                  <span className="text-muted-foreground">Método padre</span>
                  <span className="font-medium">
                    {registroVer.metodoPagoId.nombreMetodoPago || registroVer.metodoPagoId.codigo || '—'}
                  </span>
                </div>
              ) : null}
            </div>
          ) : null}
          <DialogFooter>
            <Button variant="outline" onClick={() => setRegistroVer(null)}>Cerrar</Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>
      <AlcanceMetodosPagoModal open={alcanceOpen} onClose={() => setAlcanceOpen(false)} onSaved={() => { void cargar(); onMetodosActualizados?.(); }} />
      <Dialog open={listadoCatalogosOpen} onOpenChange={setListadoCatalogosOpen}>
        <DialogContent className="max-h-[92vh] w-[min(96vw,64rem)] max-w-none overflow-y-auto text-foreground">
          <DialogHeader>
            <DialogTitle>Catálogo de métodos de pago</DialogTitle>
          </DialogHeader>
          <div className={`${reglasContablesUi.tableWrap} overflow-x-auto bg-background text-foreground`}>
            <Table className="min-w-[820px]">
              <TableHeader>
                <TableRow>
                  <TableHead className={reglasContablesUi.tableHead}>Código</TableHead>
                  <TableHead className={reglasContablesUi.tableHead}>Nombre</TableHead>
                  <TableHead className={reglasContablesUi.tableHead}>Medio DIAN</TableHead>
                  <TableHead className={reglasContablesUi.tableHead}>Estado</TableHead>
                  <TableHead className={reglasContablesUi.tableHead}>Auditoría</TableHead>
                  <TableHead className={`${reglasContablesUi.tableHead} text-right`}>Acciones</TableHead>
                </TableRow>
              </TableHeader>
              <TableBody>
                {metodos.map((metodo) => (
                  <TableRow key={metodo.iud || metodo._id || `${metodo.tenantId}:${metodo.codigo}`} className={reglasContablesUi.tableRowHover}>
                    <TableCell className="font-medium">{metodo.codigo}</TableCell>
                    <TableCell>{metodo.nombre}</TableCell>
                    <TableCell>
                      <Badge variant="secondary">{metodo.medioPagoDian}</Badge>
                    </TableCell>
                    <TableCell>{metodo.estado ? 'Activo' : 'Inactivo'}</TableCell>
                    <TableCell className="text-xs text-foreground">{metodo.auditoriaResumen ? <>{metodo.auditoriaResumen.ultimaAccion}<br />{metodo.auditoriaResumen.usuarioCorreo || metodo.auditoriaResumen.usuarioId?.correo || metodo.auditoriaResumen.usuarioId?.email || 'Usuario autenticado'}<br />{metodo.auditoriaResumen.fecha ? new Date(metodo.auditoriaResumen.fecha).toLocaleString('es-CO') : ''}</> : 'Registro anterior a auditoría'}</TableCell>
                    <TableCell className="text-right">
                      <Button
                        type="button"
                        variant="ghost"
                        size="icon"
                        className="h-8 w-8 text-secondary"
                        title="Ver detalle"
                        onClick={() => setRegistroVer(metodo)}
                      >
                        <Eye className="h-4 w-4" />
                      </Button>
                      <Button type="button" variant="ghost" size="icon" title="Editar" disabled={metodo.puedeEditar === false} onClick={() => { setRegistroEditar(metodo); setSubmodalOpen(true); }}><Pencil className="h-4 w-4" /></Button>
                      <Button type="button" variant="ghost" size="icon" title="Desactivar" disabled={metodo.estado === false || metodo.puedeEditar === false} onClick={() => void eliminarMetodo(metodo)}><Trash2 className="h-4 w-4" /></Button>
                    </TableCell>
                  </TableRow>
                ))}
                {metodos.length === 0 ? (
                  <TableRow>
                    <TableCell colSpan={5} className="py-8 text-center text-muted-foreground">
                      No hay registros en la colección metodopagocatalogos todavía. Use «Agregar catálogo» para crear el primero.
                    </TableCell>
                  </TableRow>
                ) : null}
              </TableBody>
            </Table>
          </div>
          <DialogFooter>
            <Button variant="outline" onClick={() => setListadoCatalogosOpen(false)}>Cerrar</Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>
    </div>
  );


  if (embedded) {
    return contenido;
  }

  return (
    <Card className="border-primary/20">
      <CardHeader>
        <CardTitle className="flex items-center gap-2 text-primary">
          <CreditCard className="h-5 w-5" />
          Métodos de pago
        </CardTitle>
        <CardDescription>
          Parametrice los métodos de pago disponibles y su mapeo al medio de pago DIAN para la facturación electrónica.
        </CardDescription>
      </CardHeader>
      <CardContent>{contenido}</CardContent>
    </Card>
  );

}

import Precarga from '@/app/presentation/components/common/Precarga';
import AuditoriaCrudButton from '@/app/presentation/components/auditoria/AuditoriaCrudButton';
import { RealtimeBadge } from '@/app/presentation/components/common/RealtimeBadge';
import { PERFIL_CORPORATIVO_NUEVO_ID, type PerfilCorporativoScopeOpcion } from '@/app/services/routesService';
import { Card, CardHeader, CardTitle, CardContent } from '@/components/ui/card';
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogDescription } from '@/components/ui/dialog';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Textarea } from '@/components/ui/textarea';
import { Select, SelectTrigger, SelectContent, SelectItem, SelectValue } from '@/components/ui/select';
import { Popover, PopoverContent, PopoverTrigger } from '@/components/ui/popover';
import { Calendar } from '@/components/ui/calendar';
import { Switch } from '@/components/ui/switch';
import { format, parseISO, isValid } from 'date-fns';
import { es } from 'date-fns/locale';
import { cn } from '@/lib/utils';
import { resolveApiEntityId } from '@/app/utils/normalizeMongoId';
import { Loader2, Building2, Edit, Save, Globe, Calendar as CalendarIcon, FileText } from 'lucide-react';
import { usePerfilCorporativo } from './hooks/usePerfilCorporativo';
import { FormularioProps } from './hooks/perfilCorporativoTipos';

const SelectorRazonSocialPerfil = ({
    opciones,
    value,
    onChange,
    loading = false,
    disabled = false,
    mostrarCrearNuevo = false,
}: {
    opciones: PerfilCorporativoScopeOpcion[];
    value: string | null;
    onChange: (id: string) => void;
    loading?: boolean;
    disabled?: boolean;
    mostrarCrearNuevo?: boolean;
}) => (
    <div className="space-y-2 md:col-span-2">
        <label className="flex items-center gap-2 text-sm font-semibold">
            <Building2 className="h-4 w-4 text-primary" /> Razon Social *
        </label>
        <Select
            value={value || undefined}
            disabled={loading || disabled}
            onValueChange={onChange}
        >
            <SelectTrigger>
                {loading ? (
                    <span className="flex items-center gap-2 text-muted-foreground"><Precarga variante="linea" mensaje="Cargando perfiles" /></span>
                ) : (
                    <SelectValue placeholder="Seleccione razón social" />
                )}
            </SelectTrigger>
            <SelectContent>
                {mostrarCrearNuevo && (
                    <SelectItem value={PERFIL_CORPORATIVO_NUEVO_ID}>
                        + Crear nuevo perfil corporativo
                    </SelectItem>
                )}
                {opciones.map((opcion) => (
                    <SelectItem key={opcion.id} value={opcion.id}>
                        {opcion.label}{typeof opcion.publicar === 'boolean' ? ` · ${opcion.publicar ? 'Público' : 'Privado'}` : ''}
                    </SelectItem>
                ))}
            </SelectContent>
        </Select>
        {mostrarCrearNuevo ? (
            <p className="text-xs text-muted-foreground">
                Elija un perfil existente para consultarlo o seleccione crear nuevo para registrar uno.
            </p>
        ) : (
            <p className="text-xs text-muted-foreground">
                {disabled
                    ? 'Perfil parametrizado al tenant corporativo (solo lectura).'
                    : 'Seleccione la razón social del perfil a editar.'}
            </p>
        )}
    </div>
);


const FormularioEmpresa = ({
    data,
    setData,
    representantes,
    tiposSociedad,
    direcciones,
    ocultarRazonSocial = false,
}: FormularioProps) => {
    const updateField = <K extends keyof FormularioProps['data']>(field: K, value: FormularioProps['data'][K]) => {
        setData({ ...data, [field]: value });
    };

    const catalogId = (item: Record<string, unknown>) => resolveApiEntityId(item);

    return (
        <div className="grid grid-cols-1 gap-4 md:grid-cols-2">
            {!ocultarRazonSocial && (
                <div className="space-y-2 md:col-span-2">
                    <label className="flex items-center gap-2 text-sm font-semibold">
                        <Building2 className="h-4 w-4 text-primary" /> Razon Social *
                    </label>
                    <Input
                        required
                        value={data.razon_social}
                        onChange={(e) => updateField('razon_social', e.target.value)}
                        placeholder="Nombre legal de la empresa"
                    />
                </div>
            )}

            <div className="space-y-2">
                <label className="text-sm font-semibold">Titulo / Eslogan</label>
                <Input value={data.titulo} onChange={(e) => updateField('titulo', e.target.value)} placeholder="Ej: Innovacion constante" />
            </div>

            <div className="space-y-2">
                <label className="text-sm font-semibold">NIT / RUC *</label>
                <Input required value={data.nit_ruc_rtn} onChange={(e) => updateField('nit_ruc_rtn', e.target.value)} />
            </div>

            <div className="space-y-2">
                <label className="text-sm font-semibold">Tipo de Sociedad *</label>
                <Select
                    value={data.tipo_sociedad || undefined}
                    onValueChange={(value) => {
                        updateField('tipo_sociedad', value);
                    }}
                >
                    <SelectTrigger>
                        <SelectValue placeholder="Seleccione..." />
                    </SelectTrigger>
                    <SelectContent>
                        {tiposSociedad.map((tipo) => {
                            const tipoId = catalogId(tipo);
                            if (!tipoId) return null;
                            const tipoCatalogo: { tipo_sociedad?: unknown; nombre_sociedad?: string } = tipo.tipo_sociedad && typeof tipo.tipo_sociedad === 'object'
                                ? tipo.tipo_sociedad
                                : tipo;
                            const etiquetaTipo = String(tipoCatalogo.tipo_sociedad || tipoCatalogo.nombre_sociedad || 'Sociedad');
                            return (
                                <SelectItem key={tipoId} value={tipoId}>
                                    {etiquetaTipo} - {tipo.nombre_sociedad}
                                </SelectItem>
                            );
                        })}
                    </SelectContent>
                </Select>
            </div>

            <div className="space-y-2">
                <label className="text-sm font-semibold">Representante Legal</label>
                <Select value={data.represeLegaEmpresa || ''} onValueChange={(value) => updateField('represeLegaEmpresa', value)}>
                    <SelectTrigger>
                        <SelectValue placeholder="Seleccione..." />
                    </SelectTrigger>
                    <SelectContent>
                        {representantes.map((representante) => {
                            const repId = catalogId(representante);
                            if (!repId) return null;
                            return (
                                <SelectItem key={repId} value={repId}>
                                    {representante.nombre_representante_legal}
                                </SelectItem>
                            );
                        })}
                    </SelectContent>
                </Select>
            </div>

            <div className="space-y-2">
                <label className="text-sm font-semibold">Ubicacion (Sede)</label>
                <Select value={data.direccion_empresa_relacion || ''} onValueChange={(value) => updateField('direccion_empresa_relacion', value)}>
                    <SelectTrigger>
                        <SelectValue placeholder="Seleccione..." />
                    </SelectTrigger>
                    <SelectContent>
                        {direcciones.map((direccion) => {
                            const dirId = catalogId(direccion);
                            if (!dirId) return null;
                            return (
                                <SelectItem key={dirId} value={dirId}>
                                    {direccion.ciudad?.nombre_ciudad} - {direccion.telefono_empresa}
                                </SelectItem>
                            );
                        })}
                    </SelectContent>
                </Select>
            </div>

            <div className="space-y-2">
                <label className="text-sm font-semibold">Direccion (Nomenclatura) *</label>
                <Input required value={data.direccion_empresa} onChange={(e) => updateField('direccion_empresa', e.target.value)} placeholder="Ej: Calle 10 # 5-25" />
            </div>

            <div className="space-y-2">
                <label className="flex items-center gap-2 text-sm font-semibold">
                    <CalendarIcon className="h-4 w-4 text-primary" /> Fecha Constitucion
                </label>
                <Popover>
                    <PopoverTrigger asChild>
                        <Button variant="outline" className={cn('w-full justify-start text-left font-normal', !data.fecha_constitucion && 'text-muted-foreground')}>
                            <CalendarIcon className="mr-2 h-4 w-4" />
                            {data.fecha_constitucion && isValid(parseISO(data.fecha_constitucion))
                                ? format(parseISO(data.fecha_constitucion), 'PPP', { locale: es })
                                : <span>Seleccionar fecha</span>}
                        </Button>
                    </PopoverTrigger>
                    <PopoverContent className="w-auto p-0" align="start">
                        <Calendar
                            mode="single"
                            captionLayout="dropdown"
                            fromYear={1900}
                            toYear={new Date().getFullYear()}
                            selected={data.fecha_constitucion ? parseISO(data.fecha_constitucion) : undefined}
                            onSelect={(date) => updateField('fecha_constitucion', date ? format(date, 'yyyy-MM-dd') : '')}
                            disabled={(date) => date > new Date() || date < new Date('1900-01-01')}
                            locale={es}
                        />
                    </PopoverContent>
                </Popover>
            </div>

            <div className="space-y-2">
                <label className="text-sm font-semibold">Movil Corporativo</label>
                <Input value={data.movil_corporativo} onChange={(e) => updateField('movil_corporativo', e.target.value)} />
            </div>

            <div className="space-y-2">
                <label className="text-sm font-semibold">Camara de Comercio</label>
                <Input value={data.camara_comercio} onChange={(e) => updateField('camara_comercio', e.target.value)} />
            </div>

            <div className="space-y-2">
                <label className="flex items-center justify-between gap-2 text-sm font-semibold">
                    <span>Perfil Público</span>
                    <span className="rounded-full border border-border bg-background px-2 py-0.5 text-xs text-foreground">
                        {data.publicar === true ? 'Público' : 'Privado'}
                    </span>
                </label>
                <div className="flex items-center justify-between rounded-lg border border-border bg-background px-4 py-3">
                    <div>
                        <p className="text-sm font-medium">Publicar perfil en vistas publicas</p>
                        <p className="text-xs text-muted-foreground">El sitio publico solo renderiza perfiles con `publicar = true`.</p>
                    </div>
                    <Switch checked={data.publicar === true} onCheckedChange={(checked) => updateField('publicar', checked)} />
                </div>
            </div>

            <div className="space-y-2 md:col-span-2">
                <label className="text-sm font-semibold">Descripcion General</label>
                <Textarea value={data.descripcion} onChange={(e) => updateField('descripcion', e.target.value)} rows={2} />
            </div>

            <div className="space-y-2 md:col-span-2">
                <label className="text-sm font-semibold">Texto de derechos de autor del pie de página</label>
                <Input maxLength={120} value={data.textoDerechosAutor} onChange={(e) => updateField('textoDerechosAutor', e.target.value)} placeholder={data.razon_social || 'Razón social de la empresa'} />
              </div>
              <div className="space-y-2">
                <label className="text-sm font-semibold">Texto del botón de información de cookies (solo vistas públicas)</label>
                <Input maxLength={120} value={data.textoInformacionCookies} onChange={(e) => updateField('textoInformacionCookies', e.target.value)} />
                <p className="text-xs text-muted-foreground">Sin texto configurado no se muestra el botón. La etiqueta inicial se carga mediante semilla.</p>
                <p className="text-xs text-muted-foreground">Se muestra después del año actual en el pie de página. Si se deja vacío, se usa la razón social.</p>
            </div>

            <div className="grid grid-cols-1 gap-4 pt-2 md:col-span-2 md:grid-cols-2">
                <div className="space-y-2">
                    <label className="flex items-center gap-2 text-sm font-semibold text-primary">
                        <FileText className="h-4 w-4" /> Mision
                    </label>
                    <Textarea
                        value={data.descripcion_mision_empresa}
                        onChange={(e) => updateField('descripcion_mision_empresa', e.target.value)}
                        rows={3}
                        placeholder="Escribe la mision de la empresa..."
                    />
                </div>
                <div className="space-y-2">
                    <label className="flex items-center gap-2 text-sm font-semibold text-primary">
                        <Globe className="h-4 w-4" /> Vision
                    </label>
                    <Textarea
                        value={data.descripcion_vision_empresa}
                        onChange={(e) => updateField('descripcion_vision_empresa', e.target.value)}
                        rows={3}
                        placeholder="Escribe la vision de la empresa..."
                    />
                </div>
            </div>
        </div>
    );
};


export default function PerfilCorporativo() {
  const {
    hayOpcionesPerfil,
    selectedVistaId,
    handleCambioPerfilScope,
    handleCreateSubmit,
    handleUpdateSubmit,
    getTipoSociedadDisplay,
    perfil,
    perfilId,
    loading,
    submitting,
    updating,
    isUpdateModalOpen,
    setIsUpdateModalOpen,
    loadingPerfilesScope,
    loadingPerfilDetalle,
    perfilesScopeOpciones,
    selectedPerfilScopeId,
    scopeModo,
    selectorPerfilEditable,
    representantes,
    tiposSociedad,
    direcciones,
    form,
    setForm,
    updateForm,
    setUpdateForm,
    modoRegistroNuevo,
  } = usePerfilCorporativo();

  return (
    <div className="container mx-auto max-w-5xl space-y-6 p-4">
      <Card className="border-t-4 border-t-primary shadow-lg">
        <CardHeader>
          <CardTitle className="flex items-center justify-between gap-2">
            <Building2 className="text-primary" />
            {perfil ? 'Informacion de la Empresa' : 'Registro de Perfil Corporativo'}
            <RealtimeBadge />
          </CardTitle>
        </CardHeader>
        <CardContent>
          {loading ? (
            <div className="flex justify-center py-20">
              <Loader2 className="h-8 w-8 animate-spin text-primary" />
            </div>
          ) : (
            <div className="space-y-6">
              {(hayOpcionesPerfil || loadingPerfilesScope) && (
                <SelectorRazonSocialPerfil
                  opciones={perfilesScopeOpciones}
                  value={perfil ? (selectedPerfilScopeId || perfilId) : selectedVistaId}
                  onChange={(id) => void handleCambioPerfilScope(id, 'vista')}
                  loading={loadingPerfilesScope || loadingPerfilDetalle}
                  disabled={Boolean(perfil) && !selectorPerfilEditable}
                  mostrarCrearNuevo={!perfil && scopeModo !== 'tenant_corporativo'}
                />
              )}

              {loadingPerfilDetalle && (
                <div className="flex justify-center py-8">
                  <Loader2 className="h-6 w-6 animate-spin text-primary" />
                </div>
              )}

              {perfil && !loadingPerfilDetalle && (
                <div className="space-y-6">
                  <div className="grid grid-cols-1 gap-4 rounded-xl border border-border bg-background p-5 md:grid-cols-4">
                    <div>
                      <p className="text-[10px] font-bold uppercase text-accent">Razon Social</p>
                      <p className="text-lg font-bold">{perfil.razon_social}</p>
                    </div>
                    <div>
                      <p className="text-[10px] font-bold uppercase text-accent">NIT / Documento</p>
                      <p className="font-medium">{perfil.nit_ruc_rtn}</p>
                    </div>
                    <div>
                      <p className="text-[10px] font-bold uppercase text-accent">Tipo de Sociedad</p>
                      <p className="font-medium">{getTipoSociedadDisplay(perfil.tipo_sociedad)}</p>
                    </div>
                    <div>
                      <p className="text-[10px] font-bold uppercase text-accent">Publicacion</p>
                      <p className="font-medium">{perfil.publicar === true ? 'Publicado' : 'Privado'}</p>
                    </div>
                  </div>
                  <Button onClick={() => setIsUpdateModalOpen(true)} className="h-12 w-full">
                    <Edit className="mr-2 h-5 w-5" /> Editar Informacion Corporativa
                  </Button>
                  <AuditoriaCrudButton compact={false} entidad="PERFIL_CORPORATIVO" entidadId={resolveApiEntityId(perfil)} titulo={`Auditoría de ${perfil.razon_social || 'perfil corporativo'}`} />
                </div>
              )}

              {!perfil && modoRegistroNuevo && !loadingPerfilDetalle && (
                <form onSubmit={handleCreateSubmit} className="space-y-8">
                  <FormularioEmpresa
                    data={form}
                    setData={setForm}
                    representantes={representantes}
                    tiposSociedad={tiposSociedad}
                    direcciones={direcciones}
                  />
                  <Button type="submit" disabled={submitting} className="h-12 w-full text-lg">
                    {submitting ? <Loader2 className="mr-2 animate-spin" /> : <Save className="mr-2" />}
                    Finalizar Registro de Empresa
                  </Button>
                </form>
              )}
            </div>
          )}
        </CardContent>
      </Card>

      <Dialog open={isUpdateModalOpen} onOpenChange={setIsUpdateModalOpen}>
        <DialogContent className="max-h-[90vh] max-w-4xl overflow-y-auto">
          <DialogHeader>
            <DialogTitle className="flex items-center gap-2">
              <Edit className="text-primary" /> Actualizar Perfil
            </DialogTitle>
            <DialogDescription>Actualiza la informacion corporativa de tu empresa</DialogDescription>
          </DialogHeader>
          <form onSubmit={handleUpdateSubmit} className="space-y-6 pt-4">
            <div className="grid grid-cols-1 gap-4 md:grid-cols-2">
              <SelectorRazonSocialPerfil
                opciones={
                  perfilesScopeOpciones.length
                    ? perfilesScopeOpciones
                    : perfilId && updateForm.razon_social
                      ? [{
                        id: perfilId,
                        perfilCorporativoId: perfilId,
                        label: updateForm.razon_social,
                        razonSocial: updateForm.razon_social,
                      }]
                      : []
                }
                value={selectedPerfilScopeId || perfilId}
                onChange={(id) => void handleCambioPerfilScope(id, 'edicion')}
                loading={loadingPerfilesScope || loadingPerfilDetalle}
                disabled={!selectorPerfilEditable}
              />
            </div>
            <FormularioEmpresa
              data={updateForm}
              setData={setUpdateForm}
              representantes={representantes}
              tiposSociedad={tiposSociedad}
              direcciones={direcciones}
              ocultarRazonSocial
            />
            <div className="flex justify-end gap-3 border-t pt-4">
              <Button type="button" variant="outline" onClick={() => setIsUpdateModalOpen(false)}>
                Cancelar
              </Button>
              <Button type="submit" disabled={updating || loadingPerfilDetalle} className="min-w-[150px]">
                {updating ? <Loader2 className="mr-2 animate-spin" /> : <Save className="mr-2" />}
                Guardar Cambios
              </Button>
            </div>
          </form>
        </DialogContent>
      </Dialog>
    </div>
  );

}

// PR hecho por Gustavo Pereira el 13-02-2026

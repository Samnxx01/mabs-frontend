import { etiquetaDepartamentoCatalogo } from '@/app/services/admin/direccionCorporativaDominioService';
/** @module Vista de DireccionCorporativa. Renderiza datos del hook y delega sus acciones; no coordina HTTP. */
import { useDireccionCorporativa } from '@/app/hooks/useDireccionCorporativa';
import { Card, CardHeader, CardTitle, CardContent } from '@/components/ui/card';
import { Dialog, DialogContent, DialogHeader, DialogTitle } from '@/components/ui/dialog';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Loader2 } from 'lucide-react';
import { Select, SelectTrigger, SelectContent, SelectItem, SelectValue } from '@/components/ui/select';

export default function DireccionCorporativa() {
  const {
    activeAddress,
    loading,
    form,
    setForm,
    updateForm,
    setUpdateForm,
    submitting,
    updating,
    isUpdateModalOpen,
    setIsUpdateModalOpen,
    paises,
    departamentos,
    ciudades,
    ciudadesUpdate,
    prefijos,
    handleSubmit,
    handleUpdateSubmit,
    etiquetas,
  } = useDireccionCorporativa();
  return (
    <Card className="max-w-2xl mx-auto mt-8">
      <CardHeader>
        <CardTitle>Dirección Corporativa</CardTitle>
      </CardHeader>
      <CardContent>
        {loading ? (
          <div className="flex justify-center p-8">
            <Loader2 className="animate-spin h-8 w-8" />
          </div>
        ) : activeAddress ? (
          /* VISTA DE INFORMACIÓN GUARDADA */
          <div className="space-y-4">
            <div className="grid grid-cols-1 md:grid-cols-2 gap-4 p-4 bg-muted/30 rounded-lg border">
              <div className="space-y-1">
                <label className="text-xs font-semibold text-muted-foreground uppercase">País</label>
                <div className="p-2 bg-card border rounded">Colombia</div>
              </div>
              <div className="space-y-1">
                <label className="text-xs font-semibold text-muted-foreground uppercase">Departamento</label>
                <div className="p-2 bg-card border rounded">{etiquetas.departamento}</div>
              </div>
              <div className="space-y-1">
                <label className="text-xs font-semibold text-muted-foreground uppercase">Ciudad</label>
                <div className="p-2 bg-card border rounded">{etiquetas.ciudad}</div>
              </div>
              <div className="space-y-1">
                <label className="text-xs font-semibold text-muted-foreground uppercase">Teléfono</label>
                <div className="p-2 bg-card border rounded">{etiquetas.prefijo} {activeAddress.telefono_empresa}</div>
              </div>
              <div className="space-y-1">
                <label className="text-xs font-semibold text-muted-foreground uppercase">Correo</label>
                <div className="p-2 bg-card border rounded">{activeAddress.correo_empresa}</div>
              </div>
              <div className="space-y-1">
                <label className="text-xs font-semibold text-muted-foreground uppercase">Horario</label>
                <div className="p-2 bg-card border rounded">{activeAddress.horario_atencion}</div>
              </div>
            </div>
            <Button onClick={() => setIsUpdateModalOpen(true)} className="w-full">
              Actualizar Dirección
            </Button>
          </div>
        ) : (
          /* FORMULARIO DE REGISTRO */
          <form onSubmit={handleSubmit} className="space-y-4">
            <Select value={form.paisId} onValueChange={val => setForm({ ...form, paisId: val, depId: '', ciudadId: '' })}>
              <SelectTrigger><SelectValue placeholder="País *" /></SelectTrigger>
              <SelectContent>
                {paises.map((p: any) => <SelectItem key={p.Id} value={p.Id}>{p.nombre_pais}</SelectItem>)}
              </SelectContent>
            </Select>

            <div className="grid grid-cols-2 gap-4">
              <Select value={form.depId} onValueChange={val => setForm({ ...form, depId: val, ciudadId: '' })} disabled={!form.paisId}>
                <SelectTrigger><SelectValue placeholder="Departamento *" /></SelectTrigger>
                <SelectContent>
                  {departamentos.map((d: any) => (
                    <SelectItem key={d.departamentoId} value={d.departamentoId}>
                      {etiquetaDepartamentoCatalogo(d)}
                    </SelectItem>
                  ))}
                </SelectContent>
              </Select>
              <Select value={form.ciudadId} onValueChange={val => setForm({ ...form, ciudadId: val })} disabled={!form.depId}>
                <SelectTrigger><SelectValue placeholder="Ciudad *" /></SelectTrigger>
                <SelectContent>
                  {ciudades.map((c: any) => <SelectItem key={c.ciudadId} value={c.ciudadId}>{c.nombre_ciudad}</SelectItem>)}
                </SelectContent>
              </Select>
            </div>

            <div className="flex gap-2">
              <Select value={form.prefijoId} onValueChange={val => setForm({ ...form, prefijoId: val })}>
                <SelectTrigger className="w-1/3"><SelectValue placeholder="Prefijo *" /></SelectTrigger>
                <SelectContent>
                  {prefijos.map((p: any) => <SelectItem key={p.iud} value={p.iud}>{p.prefijoTelefonicoPais}</SelectItem>)}
                </SelectContent>
              </Select>
              <Input placeholder="Teléfono *" value={form.telefono_empresa} onChange={e => setForm({ ...form, telefono_empresa: e.target.value })} className="w-2/3" />
            </div>
            <Input type="email" placeholder="Correo *" value={form.correo_empresa} onChange={e => setForm({ ...form, correo_empresa: e.target.value })} />
            <Input placeholder="Horario de atención" value={form.horario_atencion} onChange={e => setForm({ ...form, horario_atencion: e.target.value })} />

            <Button type="submit" className="w-full" disabled={submitting}>
              {submitting ? <><Loader2 className="animate-spin mr-2 h-4 w-4" /> Guardando...</> : 'Guardar Dirección'}
            </Button>
          </form>
        )}

        {/* MODAL DE ACTUALIZACIÓN */}
        <Dialog open={isUpdateModalOpen} onOpenChange={setIsUpdateModalOpen}>
          <DialogContent className="max-w-md max-h-[90vh] overflow-y-auto">
            <DialogHeader><DialogTitle>Editar Dirección Corporativa</DialogTitle></DialogHeader>
            <form onSubmit={handleUpdateSubmit} className="space-y-4 pt-4">
              <div className="grid grid-cols-2 gap-4">
                <Select
                  value={updateForm.depId}
                  onValueChange={val => {
                    setUpdateForm({ ...updateForm, depId: val, ciudadId: '' });
                  }}
                >
                  <SelectTrigger><SelectValue placeholder="Departamento *" /></SelectTrigger>
                  <SelectContent>
                    {departamentos.map((d: any) => (
                      <SelectItem key={d.departamentoId} value={d.departamentoId}>
                        {etiquetaDepartamentoCatalogo(d)}
                      </SelectItem>
                    ))}
                  </SelectContent>
                </Select>
                <Select
                  value={updateForm.ciudadId}
                  onValueChange={val => {
                    setUpdateForm({ ...updateForm, ciudadId: val });
                  }}
                >
                  <SelectTrigger><SelectValue placeholder="Ciudad *" /></SelectTrigger>
                  <SelectContent>
                    {ciudadesUpdate.map((c: any) => <SelectItem key={c.ciudadId} value={c.ciudadId}>{c.nombre_ciudad}</SelectItem>)}
                  </SelectContent>
                </Select>
              </div>
              <div className="flex gap-2">
                <Select
                  value={updateForm.prefijoId}
                  onValueChange={val => {
                    setUpdateForm({ ...updateForm, prefijoId: val });
                  }}
                >
                  <SelectTrigger className="w-1/3"><SelectValue placeholder="Prefijo *" /></SelectTrigger>
                  <SelectContent>
                    {prefijos.map((p: any) => <SelectItem key={p.iud} value={p.iud}>{p.prefijoTelefonicoPais}</SelectItem>)}
                  </SelectContent>
                </Select>
                <Input value={updateForm.telefono_empresa} onChange={e => setUpdateForm({ ...updateForm, telefono_empresa: e.target.value })} className="w-2/3" placeholder="Teléfono" />
              </div>
              <Input type="email" value={updateForm.correo_empresa} onChange={e => setUpdateForm({ ...updateForm, correo_empresa: e.target.value })} placeholder="Correo" />
              <Input value={updateForm.horario_atencion} onChange={e => setUpdateForm({ ...updateForm, horario_atencion: e.target.value })} placeholder="Horario de atención" />
              <Button type="submit" className="w-full" disabled={updating}>
                {updating ? <><Loader2 className="animate-spin mr-2 h-4 w-4" /> Actualizando...</> : 'Confirmar Cambios'}
              </Button>
            </form>
          </DialogContent>
        </Dialog>
      </CardContent>
    </Card>
  );
}


// PR hecho por Gustavo Pereira el 13-02-2026

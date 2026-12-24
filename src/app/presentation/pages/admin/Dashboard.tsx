import { Button } from '@/components/ui/button';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Dialog, DialogContent, DialogDescription, DialogFooter, DialogHeader, DialogTitle } from '@/components/ui/dialog';
import { AlertDialog, AlertDialogAction, AlertDialogCancel, AlertDialogContent, AlertDialogDescription, AlertDialogFooter, AlertDialogHeader, AlertDialogMedia, AlertDialogTitle } from '@/components/ui/alert-dialog';
import { Accordion, AccordionContent, AccordionItem, AccordionTrigger } from '@/components/ui/accordion';
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from '@/components/ui/table';
import ParametrizacionRedirects from './ParametrizacionRedirects';
import ParametrizacionModeloNegocio from './ParametrizacionModeloNegocio';
import SeoDashboardCard from './components/SeoDashboardCard';
import RedesSocialesDashboardCard from './components/RedesSocialesDashboardCard';
import { Briefcase, Edit, HelpCircle, History, Loader2, Palette, Route, TriangleAlert, Users } from 'lucide-react';
import AuditoriaCrudButton from '@/app/presentation/components/auditoria/AuditoriaCrudButton';
import ParametrizacionCierreSesionDialog from './components/ParametrizacionCierreSesionDialog';
import PerfilesUsuariosModal from './components/PerfilesUsuariosModal';
import { useDashboard } from './hooks/useDashboard';
import { DashboardUsuariosCard } from './components/dashboard/DashboardUsuariosCard';
import { DashboardMultinivelCard } from './components/dashboard/DashboardMultinivelCard';
import { DashboardAlcanceDialog } from './components/dashboard/DashboardAlcanceDialog';
import { DashboardCaducidadDialog } from './components/dashboard/DashboardCaducidadDialog';
import { DashboardCierreSesionAlert } from './components/dashboard/DashboardCierreSesionAlert';
import { DashboardEliminarUsuarioAlert } from './components/dashboard/DashboardEliminarUsuarioAlert';
import { DashboardEditarUsuarioDialog } from './components/dashboard/DashboardEditarUsuarioDialog';
import { DashboardTextoDialog } from './components/dashboard/DashboardTextoDialog';
import { DashboardPaletaDialog } from './components/dashboard/DashboardPaletaDialog';
import { DashboardAyudaPaletaDialog } from './components/dashboard/DashboardAyudaPaletaDialog';
import { COLOR_META } from './hooks/dashboardTipos';

export default function Dashboard(): React.ReactElement {
  const ctx = useDashboard();
  const {
    soloConsulta,
    tituloSoloConsulta,
    esSuperAdmin,
    mostrarSeccionMultinivel,
    getUsuarioNombre,
    loadUsuarios,
    setUsuariosModalOpen,
    handleSaveUser,
    abrirModalPaleta,
    abrirTextoDashboard,
    editingUser,
    emailChangeConfirmOpen,
    setEmailChangeConfirmOpen,
    historyUser,
    setHistoryUser,
    emailHistory,
    emailHistoryLoading,
    parametrizacionCierreOpen,
    setParametrizacionCierreOpen,
    perfilesOpen,
    setPerfilesOpen,
    userEditForm,
    setAyudaPaletaOpen,
    textoDashboard,
  } = ctx;

  // Selector unificado: valor "SA:<id>" (TenantSuperAdmin) o "TG:<id>" (TenantGlobal).

  // ── Render ────────────────────────────────────────────────────────────────
  return (
    <div className="p-4 md:p-6 lg:p-8 flex-1 space-y-8">
      <div className="flex flex-col gap-3 sm:flex-row sm:items-start sm:justify-between">
        <div>
          <h1 className="text-2xl md:text-3xl font-bold text-foreground">{textoDashboard.titulo}</h1>
          <p className="mt-1 text-sm text-muted-foreground">
            {textoDashboard.descripcion}
          </p>
        </div>
        <div className="flex flex-wrap items-center gap-2">
          <Button type="button" size="sm" onClick={() => setUsuariosModalOpen(true)}>
            <Users className="h-4 w-4" />
            Gestion de usuarios
          </Button>
          <Button type="button" variant="outline" size="sm" onClick={abrirTextoDashboard} disabled={soloConsulta} title={tituloSoloConsulta}>
            <Edit className="h-4 w-4" />
            Parametrizar texto
          </Button>
        </div>
      </div>

      {/* ── Paleta de colores ─────────────────────────────────────────── */}
      <Card className="shadow-lg border-border">
        <CardHeader className="pb-3">
          <div className="flex flex-col gap-3 md:flex-row md:items-center md:justify-between">
            <div className="flex items-center gap-2">
              <Palette className="h-5 w-5 text-primary" />
              <CardTitle>Paleta de colores de la aplicacion</CardTitle>
            </div>
            <div className="flex flex-wrap items-center gap-2">
              <Button variant="secondary" size="sm" className="border border-primary/20" onClick={() => setAyudaPaletaOpen(true)} title="Consultar donde se aplica cada color">
                <HelpCircle className="h-4 w-4 mr-1.5" />
                Guia de uso de colores
              </Button>
              <AuditoriaCrudButton entidad="COLORES_APP" entidadId="CONFIG" compact={false} titulo="Auditoría de la paleta de colores" />
              <Button size="sm" onClick={() => void abrirModalPaleta()} disabled={soloConsulta} title={tituloSoloConsulta}>
                <Palette className="h-4 w-4 mr-2" />
                Configurar colores
              </Button>
            </div>
          </div>
          <p className="text-sm text-muted-foreground">
            Define los 6 colores que controlan toda la apariencia visual — vistas publicas y admin.
            Los cambios se propagan en tiempo real a todos los usuarios conectados via Socket.
          </p>
        </CardHeader>
        <CardContent>
          <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-6 gap-3">
            {COLOR_META.map(({ key, label, cssVar }) => (
              <div key={key} className="flex flex-col items-center gap-1.5">
                <div
                  className="w-10 h-10 rounded-full border-2 border-border"
                  style={{ backgroundColor: `hsl(var(${cssVar}))` }}
                />
                <p className="text-xs font-medium text-center leading-tight">{label}</p>
              </div>
            ))}
          </div>
        </CardContent>
      </Card>

      {/* ── Redes sociales del footer ─────────────────────────────────── */}
      <RedesSocialesDashboardCard />

      {/* ── SEO / buscadores ──────────────────────────────────────────── */}
      <SeoDashboardCard />

      {/* ── Usuarios (modal) ──────────────────────────────────────────── */}
      <DashboardUsuariosCard ctx={ctx} />

      {/* ── Parametrizacion multinivel ────────────────────────────────── */}
      {mostrarSeccionMultinivel && (
        <DashboardMultinivelCard ctx={ctx} />
      )}

      <DashboardAlcanceDialog ctx={ctx} />

      {/* ── Redirects ─────────────────────────────────────────────────── */}
      {esSuperAdmin && (
        <Card className="shadow-lg border-border">
          <CardContent className="pt-4">
            <Accordion type="single" collapsible className="w-full">
              <AccordionItem value="redirects-dashboard-admin" className="border-0">
                <AccordionTrigger className="rounded-lg px-1 py-2 text-left hover:no-underline">
                  <div className="flex items-center gap-2">
                    <Route className="h-5 w-5 text-primary" />
                    <div>
                      <p className="text-sm font-semibold">Redirects del modulo</p>
                      <p className="text-xs text-muted-foreground">Permanece cerrado por defecto y solo se despliega al abrirlo manualmente.</p>
                    </div>
                  </div>
                </AccordionTrigger>
                <AccordionContent className="pt-4">
                  <ParametrizacionRedirects compact />
                </AccordionContent>
              </AccordionItem>
            </Accordion>
          </CardContent>
        </Card>
      )}

      {/* ── Contenido página Modelo de Negocio ────────────────────────── */}
      {esSuperAdmin && (
        <Card className="shadow-lg border-border">
          <CardContent className="pt-4">
            <Accordion type="single" collapsible className="w-full">
              <AccordionItem value="modelo-negocio-dashboard-admin" className="border-0">
                <AccordionTrigger className="rounded-lg px-1 py-2 text-left hover:no-underline">
                  <div className="flex items-center gap-2">
                    <Briefcase className="h-5 w-5 text-primary" />
                    <div>
                      <p className="text-sm font-semibold">Contenido de Modelo de Negocio</p>
                      <p className="text-xs text-muted-foreground">Edita los textos, pasos y botones de la página pública /modelo-negocio.</p>
                    </div>
                  </div>
                </AccordionTrigger>
                <AccordionContent className="pt-4">
                  <ParametrizacionModeloNegocio />
                </AccordionContent>
              </AccordionItem>
            </Accordion>
          </CardContent>
        </Card>
      )}

      {/* ═══════════════════════════════════════════════════════════════
        MODAL: Editar usuario
      ════════════════════════════════════════════════════════════════ */}
      <DashboardCaducidadDialog ctx={ctx} />

      <AlertDialog open={emailChangeConfirmOpen} onOpenChange={setEmailChangeConfirmOpen}>
        <AlertDialogContent className="max-w-md border-amber-500/50">
          <AlertDialogHeader>
            <AlertDialogMedia className="bg-amber-500/15 text-amber-700"><TriangleAlert className="h-5 w-5" /></AlertDialogMedia>
            <AlertDialogTitle>¿Cambiar el correo electrónico?</AlertDialogTitle>
            <AlertDialogDescription>
              Cambiarás <strong>{String(editingUser?.correo || editingUser?.email || '')}</strong> por <strong>{userEditForm.correo}</strong>. El usuario deberá verificar la nueva dirección y el cambio quedará auditado.
            </AlertDialogDescription>
          </AlertDialogHeader>
          <AlertDialogFooter><AlertDialogCancel>Cancelar</AlertDialogCancel><AlertDialogAction onClick={() => { setEmailChangeConfirmOpen(false); void handleSaveUser(true); }}>Confirmar cambio</AlertDialogAction></AlertDialogFooter>
        </AlertDialogContent>
      </AlertDialog>

      <DashboardCierreSesionAlert ctx={ctx} />

      <Dialog open={!!historyUser} onOpenChange={(open) => { if (!open) setHistoryUser(null); }}>
        <DialogContent className="max-w-2xl">
          <DialogHeader><DialogTitle className="flex items-center gap-2"><History className="h-5 w-5" />Historial de correos</DialogTitle><DialogDescription>{historyUser ? getUsuarioNombre(historyUser) : ''}</DialogDescription></DialogHeader>
          <div className="max-h-[420px] overflow-auto rounded-lg border">
            {emailHistoryLoading ? <div className="flex justify-center p-8"><Loader2 className="h-5 w-5 animate-spin" /></div> : emailHistory.length === 0 ? <p className="p-8 text-center text-sm text-muted-foreground">Este usuario no tiene cambios de correo registrados.</p> : <Table><TableHeader><TableRow><TableHead>Fecha</TableHead><TableHead>Anterior</TableHead><TableHead>Nuevo</TableHead><TableHead>Administrador</TableHead></TableRow></TableHeader><TableBody>{emailHistory.map((item) => <TableRow key={item._id || `${item.fechaCambio}-${item.correoNuevo}`}><TableCell className="whitespace-nowrap text-xs">{new Intl.DateTimeFormat('es-CO', { dateStyle: 'short', timeStyle: 'short', timeZone: 'America/Bogota' }).format(new Date(item.fechaCambio))}</TableCell><TableCell className="text-xs">{item.correoAnterior}</TableCell><TableCell className="text-xs font-medium">{item.correoNuevo}</TableCell><TableCell className="text-xs">{item.modificadoPorCorreo || item.rolEjecutor || 'Administrador'}</TableCell></TableRow>)}</TableBody></Table>}
          </div>
          <DialogFooter><Button variant="outline" onClick={() => setHistoryUser(null)}>Cerrar</Button></DialogFooter>
        </DialogContent>
      </Dialog>

      <DashboardEliminarUsuarioAlert ctx={ctx} />

      <DashboardEditarUsuarioDialog ctx={ctx} />

      {/* ═══════════════════════════════════════════════════════════════
        MODAL: Paleta de colores
      ════════════════════════════════════════════════════════════════ */}
      <DashboardTextoDialog ctx={ctx} />

      <DashboardPaletaDialog ctx={ctx} />

      {/* ═══════════════════════════════════════════════════════════════
        MODAL: Ayuda de colores
      ════════════════════════════════════════════════════════════════ */}
      <DashboardAyudaPaletaDialog ctx={ctx} />
      <ParametrizacionCierreSesionDialog
        open={parametrizacionCierreOpen}
        onOpenChange={setParametrizacionCierreOpen}
      />
      <PerfilesUsuariosModal open={perfilesOpen} onOpenChange={setPerfilesOpen} onChanged={() => void loadUsuarios()} />
    </div>
  );

}

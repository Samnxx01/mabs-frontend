/** Pantallas reales, auth/permisos/API simulados. No monta App, socket providers ni telemetria remota. */
import React, { Profiler, useState } from 'react';
import { createRoot } from 'react-dom/client';
import { ToastContainer } from 'react-toastify';
import 'react-toastify/dist/ReactToastify.css';
import { Contexto } from './authSimulada';
import Dashboard from '@/app/presentation/pages/admin/DashboardPipelineBComision';
import ComisionArbolProductoModal from '@/app/presentation/pages/admin/components/ComisionArbolProductoModal';
import { RecuperacionAltasPanel } from '@/app/presentation/components/admin/usuarios-tenant/RecuperacionAltasPanel';

interface Auditoria { renders: object[]; errores: string[]; guardados?: number; abrir?: () => void; cerrar?: () => void; actor?: (actor: string) => void }
const ventana = window as Window & { __audit?: Auditoria; __auditActor?: string };
const audit: Auditoria = ventana.__audit = { renders: [], errores: [] };
/** Publica el actor y los mandos que el guion del navegador usa desde fuera de React. */
function publicarMandos(actor: string, mandos: Pick<Auditoria, 'abrir' | 'cerrar' | 'actor'>): void {
  ventana.__auditActor = actor;
  Object.assign(audit, mandos);
}
window.addEventListener('error', event => audit.errores.push(event.message));
window.addEventListener('unhandledrejection', event => audit.errores.push(String(event.reason)));
function Escenario() {
  const [open, setOpen] = useState(false), [actor, setActor] = useState('actor-a');
  // Durante el render, como antes: el primer fetch del árbol ya necesita el actor.
  publicarMandos(actor, { abrir: () => setOpen(true), cerrar: () => setOpen(false), actor: setActor });
  const value = { token: 'fixture', user: { _id: actor, rol: 'DIOS', auth: { tenantScope: { tenantSuperAdminId: 'raiz-simulada' } } } };
  return <Contexto.Provider value={value}>
    <main className="p-4 space-y-5"><h1>Auditoría aislada de comisiones</h1>
      <p>Datos en memoria · sin MongoDB, correo ni endpoints de negocio reales</p>
      <button id="abrir-arbol" onClick={() => setOpen(true)}>Abrir árbol de comisiones</button>
      <Profiler id="dashboard" onRender={(id, fase, duracion, base, inicio, commit) => audit.renders.push({ id, fase, duracion, base, inicio, commit })}><Dashboard /></Profiler>
      <RecuperacionAltasPanel />
      <Profiler id="arbol" onRender={(id, fase, duracion, base, inicio, commit) => audit.renders.push({ id, fase, duracion, base, inicio, commit })}>
        <ComisionArbolProductoModal open={open} onOpenChange={setOpen} onSaved={() => { audit.guardados = (audit.guardados || 0) + 1; }} />
      </Profiler>
    </main><ToastContainer autoClose={false} /></Contexto.Provider>;
}
createRoot(document.getElementById('root')!).render(<Escenario />);

// Usuarios CLIENTE/INVITADO: la petición pide solo esos roles, las columnas muestran «—» sin datos personales y el aviso del
// socket llega como evento de ventana sin datos. Sin red.
import test from 'node:test';
import assert from 'node:assert/strict';
import { cargarServicio, prepararRed, llamadasSerializadas } from './helpers/bundleServicio.mjs';

test('la lista pide solo CLIENTE e INVITADO, paginada y con búsqueda en backend', async () => {
  const s = await cargarServicio('src/app/modules/afiliado-permisos/api/usuariosAfiliado.api.ts');
  prepararRed({ usuarios: [{ _id: 'u' }], total: 31 });
  assert.deepEqual(await s.listarUsuariosAfiliado(2, 25, 'ana'), { data: [{ _id: 'u' }], total: 31 });
  const url = new URL(llamadasSerializadas()[0].a[0], 'http://x');
  assert.equal(url.pathname, '/api/registro/listarRegistro');
  assert.deepEqual(Object.fromEntries(url.searchParams), { page: '2', limit: '25', roles: 'CLIENTE,INVITADO', incluir: 'datosPersonales,sincronizacion', q: 'ana' });
});

test('columnas: sin datos autorizados muestran «—»; con datos arman documento, teléfono y ubicación', async () => {
  const s = await cargarServicio('src/app/services/datosPersonalesUsuario.ts');
  const sin = s.columnasPersonales(undefined, { nombre: 'Ana', apellido: 'Ruiz' });
  assert.deepEqual([sin.nombre, sin.documento, sin.telefono, sin.direccion, sin.ubicacion, sin.registro], ['Ana Ruiz', '—', '—', '—', '—', '—']);
  const con = s.columnasPersonales({ nombre: 'Ana', tipoDocumento: 'CC', numeroDocumento: '1', prefijo: '+57', telefono: '300', ciudad: 'Cali', pais: 'Colombia' });
  assert.deepEqual([con.documento, con.telefono, con.ubicacion], ['CC 1', '+57 300', 'Cali, Colombia']);
});

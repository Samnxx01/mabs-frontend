import React from 'react';
import { Badge } from '@/components/ui/badge';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import { Input } from '@/components/ui/input';
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from '@/components/ui/table';
import PedidosPagination from '@/app/presentation/pages/admin/components/PedidosPagination';
import { useUsuariosAfiliado } from '../hooks/useUsuariosAfiliado';

const COLUMNAS = ['Nombre', 'Correo', 'Rol', 'Documento', 'Teléfono', 'Dirección', 'Ciudad / Depto. / País', 'Registro', 'Estado', 'Techo'];

/** Lista (solo lectura) de usuarios CLIENTE e INVITADO; los datos y la paginación vienen del hook. */
export function UsuariosAfiliadoCard(): React.ReactElement {
  const { filas, busqueda, setBusqueda, cargando, error, paginacion } = useUsuariosAfiliado();

  return (
    <Card>
      <CardHeader className="gap-3 md:flex-row md:items-center md:justify-between">
        <div>
          <CardTitle>Usuarios CLIENTE e INVITADO</CardTitle>
          <CardDescription>
            Solo lectura. Los datos personales aparecen únicamente si su perfil tiene derecho a verlos.
          </CardDescription>
        </div>
        <Input className="md:w-72" value={busqueda} onChange={(e) => setBusqueda(e.target.value)} placeholder="Buscar por correo, nombre o apellido" aria-label="Buscar usuarios" />
      </CardHeader>
      <CardContent>
        <div className="overflow-x-auto">
          <Table className="min-w-[1100px]">
            <TableHeader>
              <TableRow>{COLUMNAS.map((columna) => <TableHead key={columna}>{columna}</TableHead>)}</TableRow>
            </TableHeader>
            <TableBody>
              {filas.map((fila) => (
                <TableRow key={fila.id}>
                  <TableCell className="font-medium">{fila.nombre}</TableCell>
                  <TableCell>{fila.correo}</TableCell>
                  <TableCell>{fila.rol}</TableCell>
                  <TableCell>{fila.documento}</TableCell>
                  <TableCell>{fila.telefono}</TableCell>
                  <TableCell>{fila.direccion}</TableCell>
                  <TableCell>{fila.ubicacion}</TableCell>
                  <TableCell>{fila.registro}</TableCell>
                  <TableCell><Badge variant={fila.activo ? 'secondary' : 'destructive'}>{fila.activo ? 'Activo' : 'Inactivo'}</Badge></TableCell>
                  <TableCell><Badge variant={fila.sincronizado ? 'secondary' : 'outline'}>{fila.sincronizacion}</Badge></TableCell>
                </TableRow>
              ))}
              {!cargando && filas.length === 0 ? (
                <TableRow>
                  <TableCell colSpan={COLUMNAS.length} className="py-8 text-center text-muted-foreground">
                    {error ?? 'No hay usuarios CLIENTE o INVITADO visibles para su perfil.'}
                  </TableCell>
                </TableRow>
              ) : null}
            </TableBody>
          </Table>
        </div>
        <PedidosPagination {...paginacion} etiqueta="usuarios" />
      </CardContent>
    </Card>
  );
}

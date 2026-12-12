import { Card, CardHeader, CardTitle, CardContent } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { useInactivarUsuario } from '@/app/presentation/pages/admin/hooks/useInactivarUsuario';

export default function EstadoUsuarios() {
  const { userId, loading, error, success, handleChange, handleDelete } = useInactivarUsuario();

  return (
    <Card className="max-w-md mx-auto mt-8">
      <CardHeader>
        <CardTitle>Inhabilitar Usuario</CardTitle>
      </CardHeader>
      <CardContent>
        <form onSubmit={handleDelete} className="space-y-4">
          <Input name="userId" value={userId} onChange={handleChange} placeholder="ID de usuario" required />
          <Button type="submit" disabled={loading}>{loading ? 'Inhabilitando...' : 'Inhabilitar Usuario'}</Button>
          {error && <div className="text-destructive mt-2">{error}</div>}
          {success && <div className="text-success mt-2">{success}</div>}
        </form>
      </CardContent>
    </Card>
  );
}

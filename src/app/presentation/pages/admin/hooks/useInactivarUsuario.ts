import type React from 'react';
import { useState } from 'react';
import { deleteHttpsServerMabsXo9sOnrenderComUsuariosInactivousuario } from '@/app/services/admin/estadoUsuariosService';

/** Formulario para inhabilitar un usuario por su identificador. */
export function useInactivarUsuario() {
  const [userId, setUserId] = useState('');
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');
  const [success, setSuccess] = useState('');

  const handleChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    setUserId(e.target.value);
  };

  const handleDelete = async (e: React.FormEvent) => {
    e.preventDefault();
    setLoading(true);
    setError('');
    setSuccess('');
    try {
      await deleteHttpsServerMabsXo9sOnrenderComUsuariosInactivousuario(userId);
      setSuccess('Usuario inhabilitado correctamente');
      setUserId('');
    } catch (err) {
      setError((err as Error).message || 'Error al inhabilitar');
    } finally {
      setLoading(false);
    }
  };

  return { userId, loading, error, success, handleChange, handleDelete };
}

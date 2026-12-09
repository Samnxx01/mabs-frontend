import { useAvisoReplicaCron } from '@/app/hooks/useAvisoReplicaCron';

/** Monta el aviso (toast) de la réplica hijo → padre; no pinta nada propio, el mensaje lo decide `useAvisoReplicaCron`. */
export default function ReplicaCronAvisos(): null {
  useAvisoReplicaCron();
  return null;
}

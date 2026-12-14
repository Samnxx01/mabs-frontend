import { useRolesGlobalesModal } from '@/app/hooks/admin/useRolesGlobalesModal';
export default function RolesGlobalesHookFixture({ open }: { open: boolean }) {
  return <div estado={useRolesGlobalesModal(open)} />;
}

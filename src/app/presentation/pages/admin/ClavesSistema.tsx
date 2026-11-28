import ParametrizacionSistemaPage from '@/app/modules/parametrizacion-sistema/pages/ParametrizacionSistemaPage';

/** Ruta `/admin/claves-sistema`: la pantalla central abierta en la pestaña de claves. */
export default function ClavesSistema() {
  return <ParametrizacionSistemaPage inicial="claves" />;
}

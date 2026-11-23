import { useConfiguracionMembresia } from '@/app/hooks/useConfiguracionMembresia';
import { ConfiguracionMembresiaPanel } from './configuracion-membresia/ConfiguracionMembresiaPanel';
import { MembresiaEdicionDialog } from './configuracion-membresia/MembresiaEdicionDialog';
import { MembresiaVigenciaDialog } from './configuracion-membresia/MembresiaVigenciaDialog';
import { MembresiaTipoPagoDialog } from './configuracion-membresia/MembresiaTipoPagoDialog';
import MembresiaDetalleDialog from './MembresiaDetalleDialog';

export default function ConfiguracionMembresia() {
    const {
        actualizarBeneficioCrear,
        actualizarBeneficioEditar,
        seleccionarDuracionPago,
        duracionPagoValor,
        cambiarDuracionPago,
        loadingAccion,
        errorMsg,
        formCrear,
        monedas,
        loadingMonedas,
        tiposPago,
        tiposProducto,
        metodosPago,
        referidoresAprobacion,
        politicasAprobacion,
        loadingAprobacion,
        loadingOpcionesPago,
        modalTipoPago,
        setModalTipoPago,
        tipoPagoDraft,
        setTipoPagoDraft,
        duracionUnidad,
        setDuracionUnidad,
        guardandoTipoPago,
        eliminandoTipoPagoCodigo,
        vigencias,
        modalVigencia,
        setModalVigencia,
        vigenciaEditandoId,
        vigenciaDraft,
        setVigenciaDraft,
        detalleVisibleId,
        setDetalleVisibleId,
        membresias,
        loadingMembresias,
        detalleEdicion,
        formOriginal,
        cargandoDetalle,
        errorDetalle,
        modalAbierto,
        formEditar,
        loadingEditar,
        loadingReglasContables,
        reglasContables,
        cargarMembresias,
        guardarVigencia,
        editarVigencia,
        cancelarEdicionVigencia,
        eliminarVigencia,
        guardarTipoPago,
        eliminarTipoPago,
        eliminarParametrizacion,
        cambiarSincronizacion,
        cerrarEdicion,
        abrirEditar,
        handleCrear,
        handleCrearParametrizacion,
        handleGuardarEdicion,
        updateCrear,
        updateEditar,
    } = useConfiguracionMembresia();
    return (
        <>
            <ConfiguracionMembresiaPanel actualizarBeneficioCrear={actualizarBeneficioCrear} loadingAccion={loadingAccion} errorMsg={errorMsg} formCrear={formCrear} monedas={monedas} loadingMonedas={loadingMonedas} tiposPago={tiposPago} tiposProducto={tiposProducto} metodosPago={metodosPago} referidoresAprobacion={referidoresAprobacion} politicasAprobacion={politicasAprobacion} loadingAprobacion={loadingAprobacion} loadingOpcionesPago={loadingOpcionesPago} setModalTipoPago={setModalTipoPago} vigencias={vigencias} setModalVigencia={setModalVigencia} setDetalleVisibleId={setDetalleVisibleId} membresias={membresias} loadingMembresias={loadingMembresias} loadingReglasContables={loadingReglasContables} reglasContables={reglasContables} cargarMembresias={cargarMembresias} eliminarParametrizacion={eliminarParametrizacion} cambiarSincronizacion={cambiarSincronizacion} abrirEditar={abrirEditar} handleCrear={handleCrear} handleCrearParametrizacion={handleCrearParametrizacion} updateCrear={updateCrear} />

            <MembresiaDetalleDialog id={detalleVisibleId} onClose={() => setDetalleVisibleId(null)} tiposPago={tiposPago} tiposProducto={tiposProducto} metodosPago={metodosPago} />

            {/* Modal de edición */}
            <MembresiaEdicionDialog actualizarBeneficioEditar={actualizarBeneficioEditar} monedas={monedas} loadingMonedas={loadingMonedas} tiposPago={tiposPago} tiposProducto={tiposProducto} metodosPago={metodosPago} loadingOpcionesPago={loadingOpcionesPago} vigencias={vigencias} detalleEdicion={detalleEdicion} formOriginal={formOriginal} cargandoDetalle={cargandoDetalle} errorDetalle={errorDetalle} modalAbierto={modalAbierto} formEditar={formEditar} loadingEditar={loadingEditar} loadingReglasContables={loadingReglasContables} reglasContables={reglasContables} cerrarEdicion={cerrarEdicion} handleGuardarEdicion={handleGuardarEdicion} updateEditar={updateEditar} />
            <MembresiaVigenciaDialog vigencias={vigencias} modalVigencia={modalVigencia} setModalVigencia={setModalVigencia} vigenciaEditandoId={vigenciaEditandoId} vigenciaDraft={vigenciaDraft} setVigenciaDraft={setVigenciaDraft} guardarVigencia={guardarVigencia} editarVigencia={editarVigencia} cancelarEdicionVigencia={cancelarEdicionVigencia} eliminarVigencia={eliminarVigencia} />

            <MembresiaTipoPagoDialog seleccionarDuracionPago={seleccionarDuracionPago} duracionPagoValor={duracionPagoValor} cambiarDuracionPago={cambiarDuracionPago} tiposPago={tiposPago} modalTipoPago={modalTipoPago} setModalTipoPago={setModalTipoPago} tipoPagoDraft={tipoPagoDraft} setTipoPagoDraft={setTipoPagoDraft} duracionUnidad={duracionUnidad} setDuracionUnidad={setDuracionUnidad} guardandoTipoPago={guardandoTipoPago} eliminandoTipoPagoCodigo={eliminandoTipoPagoCodigo} guardarTipoPago={guardarTipoPago} eliminarTipoPago={eliminarTipoPago} />
        </>
    );
}

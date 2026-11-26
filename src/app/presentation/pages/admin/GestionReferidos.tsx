import Precarga from '@/app/presentation/components/common/Precarga';
import React, { useState, useEffect } from 'react';
import { useComisionesRealtime } from '@/app/realtime/useComisionesRealtime';
import { formatOpaqueIdShort, formatUserDisplayLabel, isOpaqueDocumentId } from '@/app/utils/entityPublicId';
import { toast } from 'react-toastify';
import { Card, CardContent } from '@/components/ui/card';
import { Badge } from '@/components/ui/badge';
import { Separator } from '@/components/ui/separator';
import { Dialog, DialogContent, DialogDescription, DialogTitle } from '@/components/ui/dialog';
import { Button } from '@/components/ui/button';
import { ScrollArea } from '@/components/ui/scroll-area';
import ArbolReferidosVouchers from './ArbolReferidosVouchers';
import { Loader2, DollarSign, Users, TrendingUp, Calendar, CheckCircle, Clock, Network, Hash, ArrowUpRight, ArrowDownLeft } from 'lucide-react';
import { getReferidoListarSaldoRefere, getRegistroListarRegistro } from '@/app/services/admin/gestionReferidosService';
import { Voucher, ReferidosResponse, sanitizeReferidosResponse, UserDetail, VoucherDetail, ReferralChainNode, resolverTotalesUsuario, DetailBox, ReferralChain, cacheUserDetail, buildReferralChain } from './GestionReferidosPartes';

function GestionReferidos(): React.ReactElement {
    const [loading, setLoading] = useState<boolean>(true);
    const [data, setData] = useState<ReferidosResponse | null>(null);
    const [error, setError] = useState<string | null>(null);
    const [selectedVoucher, setSelectedVoucher] = useState<VoucherDetail | null>(null);
    const [modalOpen, setModalOpen] = useState<boolean>(false);
    const [loadingVoucherDetail, setLoadingVoucherDetail] = useState<boolean>(false);
    const [usersCache, setUsersCache] = useState<Map<string, UserDetail>>(new Map());
    const [referralChain, setReferralChain] = useState<ReferralChainNode[]>([]);

    useEffect(() => {
        fetchReferidos();
    }, []);

    // `silencioso`: actualización en vivo (socket). No muestra el spinner de página completa ni un error si falla:
    // se conservan los datos visibles hasta el siguiente aviso.
    const fetchReferidos = async (silencioso = false): Promise<void> => {
        try {
            if (!silencioso) { setLoading(true); setError(null); }
            const API_BASE_URL = import.meta.env.VITE_API_BASE_URL ?? '/api';
            const response = await getReferidoListarSaldoRefere(API_BASE_URL);
            setData(sanitizeReferidosResponse(response));
            if (silencioso) setError(null);
        } catch (err) {
            if (silencioso) return;
            const errorMessage = err instanceof Error ? err.message : 'Error al cargar datos de referidos';
            setError(errorMessage);
            toast.error(errorMessage);
        } finally {
            if (!silencioso) setLoading(false);
        }
    };

    // Comisiones y red en tiempo real: cada cambio del servidor actualiza las tarjetas sin recargar la página.
    useComisionesRealtime(() => fetchReferidos(true));

    const formatCurrency = (amount: number): string => {
        return new Intl.NumberFormat('es-CO', {
            style: 'currency',
            currency: 'COP',
            minimumFractionDigits: 0
        }).format(amount);
    };

    const formatDate = (dateString: string): string => {
        return new Date(dateString).toLocaleDateString('es-CO', {
            year: 'numeric',
            month: 'short',
            day: 'numeric',
            hour: '2-digit',
            minute: '2-digit'
        });
    };

    const fetchUserDetails = async (userId: string): Promise<{ user: UserDetail | null; fullCache: Map<string, UserDetail> }> => {
        if (usersCache.has(userId)) {
            return { user: usersCache.get(userId)!, fullCache: usersCache };
        }
        try {
            const API_BASE_URL = import.meta.env.VITE_API_BASE_URL ?? '/api';
            const response = await getRegistroListarRegistro(API_BASE_URL);
            if (response?.usuarios) {
                const newCache = new Map(usersCache);
                response.usuarios.forEach((user: UserDetail & { iud?: string; id?: string }) => {
                    cacheUserDetail(newCache, user);
                });
                setUsersCache(newCache);
                return { user: newCache.get(userId) || null, fullCache: newCache };
            }
            return { user: null, fullCache: usersCache };
        } catch (error) {
            console.error('Error al obtener detalles del usuario:', error);
            return { user: null, fullCache: usersCache };
        }
    };

    const handleVoucherClick = async (voucher: Voucher, usuarioPropietarioId: string, usuarioPropietarioEmail: string): Promise<void> => {
        setLoadingVoucherDetail(true);
        setModalOpen(true);
        setReferralChain([]);

        try {
            const [propietarioResult, referidoResult] = await Promise.all([
                fetchUserDetails(usuarioPropietarioId),
                fetchUserDetails(voucher.referidoId)
            ]);

            const propietario = propietarioResult.user;
            const referido = referidoResult.user;

            const latestCache = propietarioResult.fullCache.size >= referidoResult.fullCache.size
                ? propietarioResult.fullCache
                : referidoResult.fullCache;

            const voucherDetail: VoucherDetail = {
                ...voucher,
                usuarioPropietario: propietario || {
                    _id: usuarioPropietarioId,
                    correo: isOpaqueDocumentId(usuarioPropietarioEmail) ? 'No disponible' : usuarioPropietarioEmail,
                },
                usuarioReferido: referido || {
                    _id: voucher.referidoId,
                    correo: voucher.referidoCorreo || 'No disponible',
                    nombre: voucher.referidoNombre || undefined,
                    apellido: voucher.referidoApellido || undefined,
                },
            };

            setSelectedVoucher(voucherDetail);

            if (data?.usuarios) {
                const chain = buildReferralChain(
                    voucher.referidoId,
                    usuarioPropietarioId,
                    data.usuarios,
                    {
                        referidoCorreo: voucher.referidoCorreo,
                        referidoNombre: voucher.referidoNombre,
                        propietarioCorreo: usuarioPropietarioEmail,
                        propietarioNombre: propietario?.nombre,
                    }
                );

                // Enriquecer nodos del propietario y referido con datos ya fetcheados
                const preEnrichedChain = chain.map((node) => {
                    if (node.usuarioId === usuarioPropietarioId) {
                        return {
                            ...node,
                            correo: propietario?.correo || usuarioPropietarioEmail || node.correo,
                            nombre: propietario?.nombre || node.nombre,
                        };
                    }
                    if (node.usuarioId === voucher.referidoId) {
                        return {
                            ...node,
                            correo: referido?.correo || voucher.referidoCorreo || node.correo,
                            nombre: referido?.nombre || node.nombre,
                        };
                    }
                    return node;
                });

                // Para nodos intermedios aÃºn sin correo, buscar en cache
                const unresolvedIds = preEnrichedChain
                    .filter((node) => isOpaqueDocumentId(node.correo) || node.correo === 'Correo no disponible')
                    .map((node) => node.usuarioId);

                if (unresolvedIds.length > 0) {
                    const { fullCache } = await fetchUserDetails(unresolvedIds[0]);

                    const enrichedChain = preEnrichedChain.map((node) => {
                        if (!isOpaqueDocumentId(node.correo) && node.correo !== 'Correo no disponible') {
                            return node;
                        }
                        const detail = fullCache.get(node.usuarioId) || latestCache.get(node.usuarioId);
                        if (!detail?.correo) return node;
                        return {
                            ...node,
                            correo: detail.correo,
                            nombre: detail.nombre,
                        };
                    });
                    setReferralChain(enrichedChain);
                } else {
                    setReferralChain(preEnrichedChain);
                }
            }
        } catch (error) {
            console.error('Error al cargar detalle del voucher:', error);
            toast.error('Error al cargar los detalles del voucher');
        } finally {
            setLoadingVoucherDetail(false);
        }
    };

    if (loading) {
        return (
            <div className="flex justify-center items-center min-h-[400px]">
                <Loader2 className="w-8 h-8 animate-spin text-primary" />
            </div>
        );
    }

    if (error) {
        return (
            <div className="p-4 md:p-6 lg:p-8">
                <Card className="border-destructive/50 bg-destructive/5">
                    <CardContent className="p-6">
                        <p className="font-semibold text-destructive mb-1">Error al cargar datos</p>
                        <p className="text-sm text-muted-foreground">{error}</p>
                    </CardContent>
                </Card>
            </div>
        );
    }

    const totalUsuarios = data?.usuarios.length || 0;
    const totalesGlobales = (data?.usuarios ?? []).reduce(
        (acc, usuario) => {
            const t = resolverTotalesUsuario(usuario);
            return {
                generado: acc.generado + t.totalGenerado,
                pagado: acc.pagado + t.totalPagado,
                pendiente: acc.pendiente + t.totalPendiente,
            };
        },
        { generado: 0, pagado: 0, pendiente: 0 }
    );
    const totalComisionesGlobales = totalesGlobales.generado;
    const totalPagadoGlobal = totalesGlobales.pagado;
    const totalPendienteGlobal = totalesGlobales.pendiente;

    return (
        <div className="p-4 md:p-6 lg:p-8 bg-background min-h-screen">
            <div className="max-w-7xl mx-auto space-y-8">

                {/* Header */}
                <div className="space-y-2">
                    <div className="flex items-center gap-3">
                        <div className="h-10 w-10 rounded-lg bg-primary/10 flex items-center justify-center">
                            <Network className="h-5 w-5 text-primary" />
                        </div>
                        <h1 className="text-2xl md:text-3xl font-bold text-foreground">
                            Gestión de Referidos
                        </h1>
                    </div>
                    <p className="text-muted-foreground text-sm md:text-base">
                        Administra comisiones y referidos de tu red
                    </p>
                </div>

                {/* KPIs */}
                <div className="grid grid-cols-2 lg:grid-cols-4 gap-3 md:gap-4">
                    <Card className="border-0 shadow-sm hover:shadow-md transition-shadow">
                        <CardContent className="p-4 md:p-6">
                            <div className="space-y-2">
                                <div className="flex items-center justify-between">
                                    <Users className="h-5 w-5 text-primary" />
                                    <Badge variant="secondary" className="text-xs">Total</Badge>
                                </div>
                                <div>
                                    <p className="text-2xl md:text-3xl font-bold text-foreground">{totalUsuarios}</p>
                                    <p className="text-xs text-muted-foreground mt-1">Usuarios activos</p>
                                </div>
                            </div>
                        </CardContent>
                    </Card>

                    <Card className="border-0 shadow-sm hover:shadow-md transition-shadow">
                        <CardContent className="p-4 md:p-6">
                            <div className="space-y-2">
                                <div className="flex items-center justify-between">
                                    <TrendingUp className="h-5 w-5 text-success" />
                                    <Badge variant="secondary" className="text-xs bg-success/10 text-success-foreground border-success/20">
                                        Comisiones
                                    </Badge>
                                </div>
                                <div>
                                    <p className="text-xl md:text-2xl font-bold text-foreground">
                                        {formatCurrency(totalComisionesGlobales)}
                                    </p>
                                    <p className="text-xs text-muted-foreground mt-1">Total generado</p>
                                </div>
                            </div>
                        </CardContent>
                    </Card>

                    <Card className="border-0 shadow-sm hover:shadow-md transition-shadow">
                        <CardContent className="p-4 md:p-6">
                            <div className="space-y-2">
                                <div className="flex items-center justify-between">
                                    <Clock className="h-5 w-5 text-warning" />
                                    <Badge variant="secondary" className="text-xs bg-warning/10 text-warning-foreground border-warning/20">
                                        Pendiente
                                    </Badge>
                                </div>
                                <div>
                                    <p className="text-xl md:text-2xl font-bold text-foreground">
                                        {formatCurrency(totalPendienteGlobal)}
                                    </p>
                                    <p className="text-xs text-muted-foreground mt-1">Por pagar</p>
                                </div>
                            </div>
                        </CardContent>
                    </Card>

                    <Card className="border-0 shadow-sm hover:shadow-md transition-shadow">
                        <CardContent className="p-4 md:p-6">
                            <div className="space-y-2">
                                <div className="flex items-center justify-between">
                                    <CheckCircle className="h-5 w-5 text-primary" />
                                    <Badge variant="secondary" className="text-xs bg-primary/10 text-primary border-primary/20">
                                        Pagado
                                    </Badge>
                                </div>
                                <div>
                                    <p className="text-xl md:text-2xl font-bold text-foreground">
                                        {formatCurrency(totalPagadoGlobal)}
                                    </p>
                                    <p className="text-xs text-muted-foreground mt-1">Completado</p>
                                </div>
                            </div>
                        </CardContent>
                    </Card>
                </div>

                {/* Referidos directos y subarbol del usuario autenticado */}
                <ArbolReferidosVouchers />
            </div>

            {/* Modal - Detalle Voucher con Red de Referidos */}
            <Dialog open={modalOpen} onOpenChange={setModalOpen}>
                <DialogContent className="max-w-md p-0 overflow-hidden border-none shadow-2xl">
                    <DialogTitle className="sr-only">
                        {selectedVoucher
                            ? `ComisiÃ³n generada: ${formatCurrency(selectedVoucher.montoGanado)}`
                            : 'Detalle de comisiÃ³n por referido'}
                    </DialogTitle>
                    <DialogDescription className="sr-only">
                        Recibo con monto, estado, beneficiario, referido y cadena de la red de referidos.
                    </DialogDescription>
                    {loadingVoucherDetail ? (
                        <div className="h-64 flex flex-col items-center justify-center gap-3">
                            <Loader2 className="w-8 h-8 animate-spin text-primary" />
                            <span className="text-xs text-muted-foreground"><Precarga variante="linea" mensaje="Cargando detalles" /></span>
                        </div>
                    ) : selectedVoucher ? (
                        <div className="flex flex-col">
                            {/* Cabecera tipo ticket */}
                            <div className="bg-primary px-6 py-8 text-primary-foreground relative overflow-hidden">
                                <div className="absolute top-0 right-0 p-4 opacity-10">
                                    <DollarSign className="w-32 h-32" />
                                </div>
                                <div className="relative z-10 text-center space-y-2">
                                    <p className="text-primary-foreground/80 text-xs font-medium uppercase tracking-widest">
                                        ComisiÃ³n Generada
                                    </p>
                                    <h2 className="text-4xl font-bold tracking-tight">
                                        {formatCurrency(selectedVoucher.montoGanado)}
                                    </h2>
                                    <Badge
                                        className={`mt-2 border-0 ${selectedVoucher.status === 'pagado'
                                            ? 'bg-card/20 text-button-foreground hover:bg-card/30'
                                            : 'bg-button/20 text-button-foreground hover:bg-button/30'
                                            }`}
                                    >
                                        {selectedVoucher.status === 'pagado'
                                            ? <CheckCircle className="w-3 h-3 mr-1" />
                                            : <Clock className="w-3 h-3 mr-1" />
                                        }
                                        {selectedVoucher.status.toUpperCase()}
                                    </Badge>
                                </div>
                            </div>

                            {/* Cuerpo del ticket */}
                            <ScrollArea className="max-h-[60vh]">
                                <div className="p-6 space-y-6 bg-card">

                                    {/* Metadatos */}
                                    <div className="grid grid-cols-2 gap-4">
                                        <DetailBox
                                            icon={<Calendar className="w-4 h-4" />}
                                            label="Fecha"
                                            value={formatDate(selectedVoucher.fecha)}
                                        />
                                        <DetailBox
                                            icon={<Network className="w-4 h-4" />}
                                            label="Nivel"
                                            value={`GeneraciÃ³n ${selectedVoucher.ciclo}`}
                                        />
                                        <div className="col-span-2">
                                            <DetailBox
                                                icon={<Hash className="w-4 h-4" />}
                                                label="ID TransacciÃ³n"
                                                value={formatOpaqueIdShort(selectedVoucher._id)}
                                                mono
                                            />
                                        </div>
                                    </div>

                                    <Separator />

                                    {/* Flujo puntual generado */}
                                    <div className="space-y-4">
                                        <div className="flex items-start gap-4">
                                            <div className="mt-1 bg-success/10 p-2 rounded-full">
                                                <ArrowUpRight className="w-4 h-4 text-success" />
                                            </div>
                                            <div>
                                                <p className="text-xs text-muted-foreground font-semibold uppercase">
                                                    Generado por (Referido)
                                                </p>
                                                <p className="text-sm font-medium mt-0.5">
                                                    {formatUserDisplayLabel({
                                                        nombre: selectedVoucher.usuarioReferido?.nombre,
                                                        apellido: selectedVoucher.usuarioReferido?.apellido,
                                                        correo: selectedVoucher.usuarioReferido?.correo,
                                                        fallback: 'Usuario Referido',
                                                    })}
                                                </p>
                                                <p className="text-xs text-muted-foreground">
                                                    {isOpaqueDocumentId(selectedVoucher.usuarioReferido?.correo || '')
                                                        ? 'Correo no disponible'
                                                        : selectedVoucher.usuarioReferido?.correo}
                                                </p>
                                            </div>
                                        </div>

                                        <div className="pl-5 ml-4 border-l-2 border-dashed h-4 border-muted-foreground/30" />

                                        <div className="flex items-start gap-4">
                                            <div className="mt-1 bg-info/10 p-2 rounded-full">
                                                <ArrowDownLeft className="w-4 h-4 text-info" />
                                            </div>
                                            <div>
                                                <p className="text-xs text-muted-foreground font-semibold uppercase">
                                                    Recibido por (Beneficiario)
                                                </p>
                                                <p className="text-sm font-medium mt-0.5">
                                                    {formatUserDisplayLabel({
                                                        nombre: selectedVoucher.usuarioPropietario?.nombre,
                                                        apellido: selectedVoucher.usuarioPropietario?.apellido,
                                                        correo: selectedVoucher.usuarioPropietario?.correo,
                                                        fallback: 'Usuario Beneficiario',
                                                    })}
                                                </p>
                                                <p className="text-xs text-muted-foreground">
                                                    {isOpaqueDocumentId(selectedVoucher.usuarioPropietario?.correo || '')
                                                        ? 'Correo no disponible'
                                                        : selectedVoucher.usuarioPropietario?.correo}
                                                </p>
                                            </div>
                                        </div>
                                    </div>

                                    <div className="bg-muted/30 p-3 rounded-lg text-center">
                                        <p className="text-xs text-muted-foreground">
                                            Motivo:{' '}
                                            <span className="font-medium text-foreground">
                                                {selectedVoucher.motivo}
                                            </span>
                                        </p>
                                    </div>

                                    {/* â”€â”€ Red completa de referidos â”€â”€ */}
                                    {referralChain.length > 0 && (
                                        <>
                                            <Separator />
                                            <div className="space-y-3">
                                                <div className="flex items-center gap-2.5">
                                                    <div className="w-7 h-7 rounded-md bg-primary/10 flex items-center justify-center flex-shrink-0">
                                                        <Network className="w-3.5 h-3.5 text-primary" />
                                                    </div>
                                                    <div className="flex-1">
                                                        <p className="text-sm font-semibold text-foreground leading-none">
                                                            Red de referidos
                                                        </p>
                                                        <p className="text-[11px] text-muted-foreground mt-0.5">
                                                            Cadena completa de esta comisiÃ³n
                                                        </p>
                                                    </div>
                                                    <span className="text-[11px] font-medium text-muted-foreground bg-muted/50 border border-border/50 px-2 py-0.5 rounded-full">
                                                        {referralChain.length} {referralChain.length === 1 ? 'nodo' : 'nodos'}
                                                    </span>
                                                </div>
                                                <div className="rounded-xl border border-border/50 bg-muted/10 p-3">
                                                    <ReferralChain chain={referralChain} />
                                                </div>
                                            </div>
                                        </>
                                    )}

                                </div>
                            </ScrollArea>

                            <div className="p-4 bg-muted/20 border-t text-center">
                                <Button
                                    variant="outline"
                                    className="w-full"
                                    onClick={() => setModalOpen(false)}
                                >
                                    Cerrar Recibo
                                </Button>
                            </div>
                        </div>
                    ) : null}
                </DialogContent>
            </Dialog>
        </div>
    );
}

export default GestionReferidos;

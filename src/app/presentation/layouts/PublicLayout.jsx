import Precarga from '@/app/presentation/components/common/Precarga';
import { Suspense } from 'react'
import { Outlet } from 'react-router-dom'
import Navbar from '@/app/presentation/components/navbar/Navbar'
import Footer from '@/app/presentation/components/footer/Footer'
import WelcomeModal from '@/app/presentation/components/membership/WelcomeModal'
import WhatsAppFlotante from '@/app/presentation/components/common/WhatsAppFlotante'
import WompiRetornoRedirect from '@/app/presentation/components/checkout/WompiRetornoRedirect'
import { useCapturaAtribucionPublica } from '@/app/hooks/publicas/useCapturaAtribucionPublica'

/** Guarda guestSessionId / ref / originType en sessionStorage al cambiar de página pública. */
function PublicAttributionCapture() {
    useCapturaAtribucionPublica()
    return null
}

export default function PublicLayout() {
    return (
        <div className="flex min-h-screen flex-col bg-background text-foreground">
            <PublicAttributionCapture />
            <WompiRetornoRedirect />
            <Navbar />
            <main className="grow bg-background">
                <Suspense fallback={<Precarga mensaje="Cargando página" />}>
                    <Outlet />
                </Suspense>
            </main>
            <Footer />
            <WhatsAppFlotante />
            <WelcomeModal />
        </div>
    )
}

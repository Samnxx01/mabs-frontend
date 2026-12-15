import { useGoogleSignInButton } from '@/app/hooks/acceso/useGoogleSignInButton';

export function GoogleSignInButton({ disabled, onCredential }: {
    disabled: boolean;
    onCredential: (credential: string) => void;
}) {
    const { container, error, clientId } = useGoogleSignInButton(disabled, onCredential);
    if (!clientId) return null;
    return <div className="flex flex-col items-center gap-2">
        <div ref={container} inert={disabled} aria-disabled={disabled} />
        {error && <p role="alert" className="text-sm text-destructive">{error}</p>}
    </div>;
}

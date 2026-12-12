import { useEffect, useRef, useState } from 'react';
import type { ChangeEvent } from 'react';
import { toast } from 'react-toastify';
import { getProfileImageBlobUrl, uploadProfileImage } from '@/app/services/clientService';

/** Gestiona carga/subida y propiedad de blob URLs; cambiar de cuenta invalida las operaciones visuales. */
export function useFotoPerfil({ contextoKey, habilitado }: { contextoKey: string; habilitado: boolean }) {
  const [openPhotoDialog, setOpenPhotoDialog] = useState(false), [previewImage, setPreviewImage] = useState<string | null>(null);
  const [imageFile, setImageFile] = useState<File | null>(null), [isUploading, setIsUploading] = useState(false);
  const [version, setVersion] = useState(0), [profileImageBlobUrl, setProfileImageBlobUrl] = useState<string | null>(null), [imageLoading, setImageLoading] = useState(false);
  // El ámbito es un objeto nuevo por cuenta/habilitación; se renueva durante el render al comparar con el valor previo (sin escribir refs).
  const [ambito, setAmbito] = useState({ key: contextoKey, habilitado });
  let contexto = ambito;
  if (ambito.key !== contextoKey || ambito.habilitado !== habilitado) {
    contexto = { key: contextoKey, habilitado }; setAmbito(contexto);
    // Al cambiar de cuenta se descartan la vista previa, el archivo elegido y la foto cargada del ámbito anterior.
    setPreviewImage(null); setImageFile(null); setOpenPhotoDialog(false); setProfileImageBlobUrl(null);
  }
  const scope = useRef(contexto), activo = useRef(false), subiendo = useRef(false);
  const [imagenScope, setImagenScope] = useState<object | null>(null), [previewScope, setPreviewScope] = useState<object | null>(null);
  const actual = () => activo.current && scope.current === contexto;
  useEffect(() => { activo.current = true; return () => { activo.current = false; }; }, []);
  // El ámbito vigente se sincroniza antes que el resto de efectos (se declara primero).
  useEffect(() => { scope.current = contexto; });
  // El indicador de carga se ajusta durante el render al cambiar cuenta, habilitación o versión (también en el montaje).
  const [cargaPrevia, setCargaPrevia] = useState<{ contextoKey: string; habilitado: boolean; version: number } | null>(null);
  if (!cargaPrevia || cargaPrevia.contextoKey !== contextoKey || cargaPrevia.habilitado !== habilitado || cargaPrevia.version !== version) {
    setCargaPrevia({ contextoKey, habilitado, version }); setImageLoading(habilitado);
  }
  useEffect(() => {
    let vigente = true;
    if (!habilitado) return;
    void getProfileImageBlobUrl().then(url => {
      if (!vigente || !actual()) { if (url) URL.revokeObjectURL(url); return; }
      setImagenScope(contexto); setProfileImageBlobUrl(url);
    }).catch(() => { if (vigente && actual()) setProfileImageBlobUrl(null); })
      .finally(() => { if (vigente && actual()) setImageLoading(false); });
    return () => { vigente = false; };
  // eslint-disable-next-line react-hooks/exhaustive-deps -- contexto cambia solo con contextoKey/habilitado; actual() se recrea en cada render y repetiría la petición de la imagen.
  }, [contextoKey, habilitado, version]);
  useEffect(() => () => { if (profileImageBlobUrl) URL.revokeObjectURL(profileImageBlobUrl); }, [profileImageBlobUrl]);
  useEffect(() => () => { if (previewImage) URL.revokeObjectURL(previewImage); }, [previewImage]);
  const lecturaVivo = useRef(0);
  /** Vuelve a pedir la foto sin indicador de carga ni avisos; no toca la vista previa que se esté eligiendo. */
  const recargarFoto = async () => {
    if (!actual() || !habilitado) return;
    const lectura = ++lecturaVivo.current;
    try {
      const url = await getProfileImageBlobUrl();
      if (!url) return;
      if (!actual() || lectura !== lecturaVivo.current) { URL.revokeObjectURL(url); return; }
      setImagenScope(contexto); setProfileImageBlobUrl(url);
    } catch { /* se conserva la foto que ya se ve */ }
  };
  const handleFileSelect = (event: ChangeEvent<HTMLInputElement>) => {
    if (!actual()) return;
    const file = event.target.files?.[0]; if (!file) return;
    setPreviewScope(contexto); setPreviewImage(URL.createObjectURL(file)); setImageFile(file); setOpenPhotoDialog(true);
  };
  const handleUploadImage = async () => {
    if (!actual() || !habilitado || subiendo.current) return;
    if (!imageFile) { toast.error('Error: No se seleccionó ningún archivo.'); return; }
    subiendo.current = true; setIsUploading(true); setOpenPhotoDialog(false);
    const formData = new FormData(); formData.append('img', imageFile);
    try {
      await uploadProfileImage(formData); if (!actual()) return;
      setVersion(v => v + 1); toast.success('Foto de perfil actualizada.');
    } catch (error) { if (actual()) toast.error(error instanceof Error ? error.message : 'Error al subir la imagen.'); }
    finally {
      subiendo.current = false;
      if (activo.current) setIsUploading(false);
      if (actual()) { setPreviewImage(null); setImageFile(null); }
    }
  };
  const handleDeletePhoto = () => {
    if (!actual()) return;
    setPreviewImage(null); setImageFile(null); setOpenPhotoDialog(false);
    toast.success('Selección de foto descartada.');
  };
  return {
    openPhotoDialog, setOpenPhotoDialog, previewImage: previewScope === contexto ? previewImage : null,
    profileImageBlobUrl: imagenScope === contexto ? profileImageBlobUrl : null,
    imageLoading, isUploading, handleFileSelect, handleUploadImage, handleDeletePhoto, recargarFoto,
    hasImage: previewScope === contexto && Boolean(imageFile),
  };
}

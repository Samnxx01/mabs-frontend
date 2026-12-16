import { useEffect, useState, type ChangeEvent } from 'react';
import { toast } from 'react-toastify';
import { uploadProfileImage, getProfileImageBlobUrl } from '@/app/services/clientService';
import { usePerfilRealtime } from '@/app/realtime/usePerfilRealtime';

/** Gestiona la foto y sus recursos temporales; no coordina datos personales ni direcciones. */
export function usePerfilFoto(enabled: boolean, usuarioId?: string) {
  const [openPhotoDialog, setOpenPhotoDialog] = useState(false);
  const [previewImage, setPreviewImage] = useState<string | null>(null);
  const [imageFile, setImageFile] = useState<File | null>(null);
  const [isUploading, setIsUploading] = useState(false);
  const [revision, setRevision] = useState(0);
  const [profileImageBlobUrl, setProfileImageBlobUrl] = useState<string | null>(null);
  const [imageLoading, setImageLoading] = useState(false);

  useEffect(() => {
    if (!enabled) { setProfileImageBlobUrl(null); setImageLoading(false); return; }
    let active = true;
    let ownedUrl: string | null = null;
    setProfileImageBlobUrl(null);
    setImageLoading(true);
    void getProfileImageBlobUrl().then((url) => {
      if (!active) { if (url) URL.revokeObjectURL(url); return; }
      ownedUrl = url;
      setProfileImageBlobUrl(url);
    }).catch((error) => {
      if (active) { console.error('Error cargando imagen:', error); setProfileImageBlobUrl(null); }
    }).finally(() => { if (active) setImageLoading(false); });
    return () => {
      active = false;
      if (ownedUrl) URL.revokeObjectURL(ownedUrl);
    };
  }, [enabled, usuarioId, revision]);

  useEffect(() => () => { if (previewImage) URL.revokeObjectURL(previewImage); }, [previewImage]);
  usePerfilRealtime(enabled, async () => { setRevision(value => value + 1); }, 'foto');

  const handleFileSelect = (event: ChangeEvent<HTMLInputElement>) => {
    const file = event.target.files?.[0];
    if (!file) return;
    setPreviewImage(URL.createObjectURL(file));
    setImageFile(file);
    setOpenPhotoDialog(true);
  };

  const handleUploadImage = async () => {
    if (!imageFile) { toast.error('Error: No se seleccionó ningún archivo.'); return; }
    setIsUploading(true);
    setOpenPhotoDialog(false);
    const formData = new FormData();
    formData.append('img', imageFile);
    try {
      await uploadProfileImage(formData);
      setRevision(value => value + 1);
      toast.success('Foto de perfil actualizada.');
    } catch (error) {
      toast.error((error as Error).message || 'Error al subir la imagen.');
    } finally {
      setIsUploading(false);
      setPreviewImage(null);
      setImageFile(null);
    }
  };

  const handleDeletePhoto = () => {
    setPreviewImage(null);
    setImageFile(null);
    setOpenPhotoDialog(false);
    toast.success('Foto de perfil eliminada.');
  };

  return { openPhotoDialog, setOpenPhotoDialog, previewImage, imageFile, isUploading,
    profileImageBlobUrl, imageLoading, handleFileSelect, handleUploadImage, handleDeletePhoto };
}

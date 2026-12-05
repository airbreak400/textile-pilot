import React, { useEffect, useRef, useState } from 'react';
import Uppy from '@uppy/core';
import { Crop as CropIcon, ImagePlus, Trash2, UploadCloud } from 'lucide-react';
import ReactCrop, {
  centerCrop,
  type Crop,
  makeAspectCrop,
  type PixelCrop,
} from 'react-image-crop';
import { toast } from 'sonner';
import { useAppPreferences } from '../../context/AppPreferencesContext';
import { t } from '../../i18n';
import { Button, ModalDialog } from '../ui/primitives';

interface MediaStudioUploaderProps {
  images: string[];
  onChange: (next: string[]) => void;
  maxImages?: number;
}

function getCroppedDataUrl(image: HTMLImageElement, crop: PixelCrop): string {
  const canvas = document.createElement('canvas');
  const scaleX = image.naturalWidth / image.width;
  const scaleY = image.naturalHeight / image.height;
  const targetW = Math.min(960, Math.max(240, Math.round(crop.width * scaleX)));
  const targetH = Math.min(640, Math.max(180, Math.round(crop.height * scaleY)));
  canvas.width = targetW;
  canvas.height = targetH;

  const ctx = canvas.getContext('2d');
  if (!ctx) return image.src;
  ctx.imageSmoothingQuality = 'high';
  ctx.drawImage(
    image,
    crop.x * scaleX,
    crop.y * scaleY,
    crop.width * scaleX,
    crop.height * scaleY,
    0,
    0,
    targetW,
    targetH
  );
  return canvas.toDataURL('image/jpeg', 0.88);
}

export function MediaStudioUploader({
  images,
  onChange,
  maxImages = 8,
}: MediaStudioUploaderProps) {
  const { lang } = useAppPreferences();
  const [uppy] = useState(
    () =>
      new Uppy({
        restrictions: {
          maxNumberOfFiles: maxImages,
          allowedFileTypes: ['image/*'],
          maxFileSize: 10 * 1024 * 1024,
        },
        autoProceed: false,
      })
  );

  const [cropSource, setCropSource] = useState<string | null>(null);
  const [cropIndex, setCropIndex] = useState<number | null>(null);
  const [crop, setCrop] = useState<Crop>();
  const [completedCrop, setCompletedCrop] = useState<PixelCrop | null>(null);
  const imgRef = useRef<HTMLImageElement | null>(null);
  const fileInputRef = useRef<HTMLInputElement | null>(null);

  useEffect(() => {
    const handleFileAdded = (file: { id: string; data: Blob; name?: string }) => {
      const reader = new FileReader();
      reader.onload = () => {
        const dataUrl = String(reader.result || '');
        if (dataUrl) {
          setCropIndex(null);
          setCropSource(dataUrl);
        }
        uppy.removeFile(file.id);
      };
      reader.readAsDataURL(file.data);
    };

    const handleRestrictionFailed = (_file: unknown, error: Error) => {
      toast.error(error.message);
    };

    uppy.on('file-added', handleFileAdded as any);
    uppy.on('restriction-failed', handleRestrictionFailed as any);
    return () => {
      uppy.off('file-added', handleFileAdded as any);
      uppy.off('restriction-failed', handleRestrictionFailed as any);
    };
  }, [uppy]);

  const handleFilesSelected = (files: FileList | null) => {
    if (!files || files.length === 0) return;
    Array.from(files).forEach((f) => {
      try {
        uppy.addFile({
          name: f.name,
          type: f.type,
          data: f,
        });
      } catch (err: any) {
        toast.error(err?.message || 'Could not stage image');
      }
    });
  };

  const onImageLoad = (e: React.SyntheticEvent<HTMLImageElement>) => {
    const { width, height } = e.currentTarget;
    const initial = centerCrop(
      makeAspectCrop({ unit: '%', width: 88 }, 16 / 10, width, height),
      width,
      height
    );
    setCrop(initial);
  };

  const handleApplyCrop = () => {
    if (!cropSource) return;
    let finalUrl = cropSource;
    if (imgRef.current && completedCrop && completedCrop.width > 10 && completedCrop.height > 10) {
      finalUrl = getCroppedDataUrl(imgRef.current, completedCrop);
    }
    if (cropIndex !== null) {
      const updated = [...images];
      updated[cropIndex] = finalUrl;
      onChange(updated);
      toast.success('Cropped studio image updated');
    } else {
      onChange([...images, finalUrl]);
      toast.success('Image cropped & added via Uppy Studio');
    }
    setCropSource(null);
    setCropIndex(null);
  };

  return (
    <div className="space-y-3">
      {/* Dropzone powered by Uppy */}
      <div
        onDragOver={(e) => e.preventDefault()}
        onDrop={(e) => {
          e.preventDefault();
          handleFilesSelected(e.dataTransfer.files);
        }}
        onClick={() => fileInputRef.current?.click()}
        className="flex flex-col items-center justify-center gap-1.5 rounded-xl border-2 border-dashed border-slate-200 bg-slate-50/70 px-4 py-5 text-center transition hover:border-indigo-400 hover:bg-indigo-50/30 cursor-pointer dark:border-slate-800 dark:bg-slate-900/50 dark:hover:border-indigo-500/60"
      >
        <UploadCloud className="w-5 h-5 text-indigo-500" />
        <div className="text-xs font-semibold text-slate-700 dark:text-slate-200">
          {t(lang, 'dropPhotosTitle')}
        </div>
        <div className="text-[11px] text-slate-400">
          {t(lang, 'dropPhotosHint')}
        </div>
        <input
          ref={fileInputRef}
          type="file"
          accept="image/*"
          className="hidden"
          onChange={(e) => {
            handleFilesSelected(e.target.files);
            e.target.value = '';
          }}
        />
      </div>

      {/* Thumbnails */}
      {images.length > 0 && (
        <div className="grid grid-cols-3 sm:grid-cols-4 gap-2.5">
          {images.map((src, idx) => (
            <div
              key={idx}
              className="group relative aspect-[16/10] overflow-hidden rounded-xl border border-slate-200 dark:border-slate-800"
            >
              <img src={src} alt={`Slide ${idx + 1}`} className="h-full w-full object-cover" />
              <div className="opacity-0 group-hover:opacity-100 transition-opacity absolute inset-0 bg-slate-950/60 flex items-center justify-center gap-1.5">
                <button
                  type="button"
                  title="Crop image"
                  onClick={() => {
                    setCropIndex(idx);
                    setCropSource(src);
                  }}
                  className="rounded-lg bg-white/90 p-1.5 text-slate-900 hover:bg-white cursor-pointer"
                >
                  <CropIcon className="w-3.5 h-3.5" />
                </button>
                <button
                  type="button"
                  title="Remove image"
                  onClick={() => onChange(images.filter((_, i) => i !== idx))}
                  className="rounded-lg bg-rose-600 p-1.5 text-white hover:bg-rose-500 cursor-pointer"
                >
                  <Trash2 className="w-3.5 h-3.5" />
                </button>
              </div>
            </div>
          ))}
        </div>
      )}

      {/* React Image Crop Dialog */}
      <ModalDialog
        open={Boolean(cropSource)}
        onOpenChange={(o) => {
          if (!o) {
            setCropSource(null);
            setCropIndex(null);
          }
        }}
        title={t(lang, 'cropModalTitle')}
        description={t(lang, 'cropModalDesc')}
        maxWidthClass="max-w-xl"
      >
        {cropSource && (
          <div className="space-y-4">
            <div className="flex justify-center rounded-xl bg-slate-950/90 p-3 overflow-hidden">
              <ReactCrop
                crop={crop}
                onChange={(c) => setCrop(c)}
                onComplete={(c) => setCompletedCrop(c)}
                aspect={16 / 10}
              >
                <img
                  ref={imgRef}
                  src={cropSource}
                  alt="Crop preview"
                  onLoad={onImageLoad}
                  crossOrigin="anonymous"
                  className="max-h-[340px] object-contain"
                />
              </ReactCrop>
            </div>
            <div className="flex items-center justify-end gap-2">
              <Button
                type="button"
                variant="outline"
                onClick={() => {
                  if (cropIndex === null && cropSource) {
                    onChange([...images, cropSource]);
                  }
                  setCropSource(null);
                  setCropIndex(null);
                }}
              >
                <ImagePlus className="w-3.5 h-3.5" />
                {t(lang, 'useFullImage')}
              </Button>
              <Button type="button" variant="primary" onClick={handleApplyCrop}>
                <CropIcon className="w-3.5 h-3.5" />
                {t(lang, 'applyStudioCrop')}
              </Button>
            </div>
          </div>
        )}
      </ModalDialog>
    </div>
  );
}

"use client";

import { useState } from "react";
import Image from "next/image";
import { useRouter } from "next/navigation";
import { Button } from "@/components/ui/button";
import { FormError } from "@/components/ui/form-error";
import { ImageDropzone } from "@/components/ui/image-dropzone";
import { SectionTitle } from "@/components/ui/page";
import { toast } from "@/components/ui/toast";
import { isErr } from "@/lib/result";
import { shrinkImage } from "@/lib/shrink-image";
import { addBookImage, deleteBookImage, setCoverImage, uploadBookImage } from "../actions";
import type { BookImage } from "../types";

interface ImageManagerProps {
  bookId: string;
  images: BookImage[];
}

export function ImageManager({ bookId, images }: ImageManagerProps) {
  const router = useRouter();
  const [uploading, setUploading] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const upload = async (files: File[]) => {
    setError(null);
    if (files.length === 0) return;
    setUploading(true);
    try {
      /* oxlint-disable no-await-in-loop -- Photos upload one at a time, and the first failure stops the rest. */
      for (const [index, file] of files.entries()) {
        const photo = await shrinkImage(file).catch(() => null);
        if (!photo) {
          setError("No se pudo leer la foto. Prueba con otra.");
          return;
        }
        const form = new FormData();
        form.append("file", photo);
        const uploaded = await uploadBookImage(form);
        if (isErr(uploaded)) {
          setError(uploaded.error.message);
          return;
        }
        const added = await addBookImage({
          bookId,
          imageUrl: uploaded.value.url,
          isCover: images.length === 0 && index === 0,
          displayOrder: images.length + index,
        });
        if (isErr(added)) {
          setError(added.error.message);
          return;
        }
      }
      /* oxlint-enable no-await-in-loop */
      toast({ title: files.length === 1 ? "Foto agregada" : "Fotos agregadas" });
    } catch {
      setError("No se pudo subir la foto. Revisa tu conexión e inténtalo de nuevo.");
    } finally {
      setUploading(false);
      router.refresh();
    }
  };

  const makeCover = async (imageId: string) => {
    setError(null);
    const result = await setCoverImage({ imageId, bookId });
    if (isErr(result)) {
      setError(result.error.message);
      return;
    }
    toast({ title: "Portada actualizada" });
    router.refresh();
  };

  const remove = async (imageId: string) => {
    setError(null);
    const result = await deleteBookImage({ imageId, bookId });
    if (isErr(result)) {
      setError(result.error.message);
      return;
    }
    toast({ title: "Foto eliminada" });
    router.refresh();
  };

  return (
    <section aria-labelledby="fotos" className="grid gap-3">
      <SectionTitle id="fotos">Fotos ({images.length})</SectionTitle>
      {images.length > 0 && (
        <ul className="grid grid-cols-2 gap-4 sm:grid-cols-4">
          {images.map((image) => (
            <li key={image.id} className="grid gap-2">
              <div className="relative aspect-3/4 overflow-hidden rounded-sm border bg-sunken">
                <Image src={image.imageUrl} alt="" fill sizes="160px" className="object-cover" />
              </div>
              <div className="flex flex-wrap gap-1">
                <Button
                  variant="secondary"
                  className="flex-1 px-2"
                  disabled={image.isCover}
                  onClick={() => makeCover(image.id)}
                >
                  {image.isCover ? "Portada" : "Usar de portada"}
                </Button>
                <Button variant="quiet" className="px-2" onClick={() => remove(image.id)}>
                  Quitar<span className="sr-only"> foto</span>
                </Button>
              </div>
            </li>
          ))}
        </ul>
      )}
      <FormError message={error} />
      <div className="relative">
        <ImageDropzone
          onDrop={upload}
          onRejection={() =>
            setError("Archivo rechazado. Sube fotos JPG, PNG o WebP de hasta 25 MB.")
          }
          label={uploading ? "Subiendo…" : "Agregar fotos"}
        />
      </div>
    </section>
  );
}

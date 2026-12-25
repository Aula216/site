"use client";

import { useEffect, useEffectEvent, useRef, useState } from "react";
import { readQrCodes } from "@/lib/read-qr";
import { cn } from "@/lib/utils";
import { Button } from "./button";

/** A code is reported again only after it was out of view for this long. */
const FORGET_AFTER_MS = 2_000;

/** A label is small, so the camera is asked for more detail than a video needs. */
const CAMERA: MediaStreamConstraints = {
  video: { facingMode: "environment", width: { ideal: 1920 }, height: { ideal: 1080 } },
};

const PROBLEMS: Record<string, string> = {
  NotAllowedError:
    "El navegador no tiene permiso para usar la cámara. Actívalo en los ajustes de la página y prueba otra vez.",
  NotFoundError: "Este dispositivo no tiene cámara.",
  NotReadableError: "Otra aplicación está usando la cámara. Ciérrala y prueba otra vez.",
};
const NO_CAMERA_ACCESS =
  "Este navegador no deja usar la cámara. Abre la página en Chrome o en Safari.";
const UNKNOWN_PROBLEM = "No se pudo abrir la cámara. Prueba otra vez.";

const problemOf = (error: unknown) =>
  (error instanceof Error && PROBLEMS[error.name]) || UNKNOWN_PROBLEM;

/** The part of the picture that the person sees, since the video covers its frame. */
function visiblePicture(video: HTMLVideoElement, canvas: CanvasRenderingContext2D) {
  const { videoWidth, videoHeight, clientWidth, clientHeight } = video;
  const scale = Math.max(clientWidth / videoWidth, clientHeight / videoHeight);
  const width = Math.round(clientWidth / scale);
  const height = Math.round(clientHeight / scale);

  canvas.canvas.width = width;
  canvas.canvas.height = height;
  canvas.drawImage(video, (width - videoWidth) / 2, (height - videoHeight) / 2);
  return canvas.getImageData(0, 0, width, height);
}

interface QrScannerProps {
  /** Runs once for each code that comes into view. */
  onScan: (text: string) => void;
  className?: string;
  /** Lies over the bottom of the picture, such as the last code read. */
  children?: React.ReactNode;
}

/** The rear camera, open for as long as this is on the page. It reads every QR in view. */
export function QrScanner({ onScan, className, children }: QrScannerProps) {
  const [problem, setProblem] = useState<string | null>(null);

  if (problem) {
    return (
      <div className={cn("grid justify-items-start gap-3 rounded-lg bg-sunken p-4", className)}>
        <p role="alert">{problem}</p>
        <Button onClick={() => setProblem(null)}>Probar otra vez</Button>
      </div>
    );
  }

  return (
    <div className={cn("relative overflow-hidden rounded-lg bg-sunken", className)}>
      <CameraView onScan={onScan} onProblem={setProblem} />
      {children && <div className="absolute inset-x-0 bottom-0">{children}</div>}
    </div>
  );
}

interface CameraViewProps {
  onScan: (text: string) => void;
  /** Runs with what to tell the person, once the camera is closed. */
  onProblem: (message: string) => void;
}

function CameraView({ onScan, onProblem }: CameraViewProps) {
  const videoRef = useRef<HTMLVideoElement>(null);
  const report = useEffectEvent(onScan);
  const reportProblem = useEffectEvent(onProblem);

  useEffect(() => {
    const video = videoRef.current!;
    const canvas = document.createElement("canvas").getContext("2d", { willReadFrequently: true })!;
    const lastSeen = new Map<string, number>();
    let stream: MediaStream | null = null;
    let closed = false;

    const close = () => {
      closed = true;
      for (const track of stream?.getTracks() ?? []) track.stop();
    };
    const fail = (message: string) => {
      if (closed) return;
      close();
      reportProblem(message);
    };

    async function readFrame() {
      if (closed) return;
      // A phone pauses the video when the person looks at another application.
      if (video.paused) await video.play();
      if (video.videoWidth > 0 && video.clientWidth > 0) {
        const texts = await readQrCodes(visiblePicture(video, canvas));
        if (closed) return;
        const now = performance.now();
        for (const text of new Set(texts)) {
          const isNew = now - (lastSeen.get(text) ?? -Infinity) > FORGET_AFTER_MS;
          lastSeen.set(text, now);
          if (isNew) report(text);
        }
      }
      requestAnimationFrame(next);
    }
    const next = () => void readFrame().catch((error: unknown) => fail(problemOf(error)));

    async function open() {
      if (!navigator.mediaDevices) {
        fail(NO_CAMERA_ACCESS);
        return;
      }
      stream = await navigator.mediaDevices.getUserMedia(CAMERA);
      if (closed) {
        close();
        return;
      }
      for (const track of stream.getTracks()) {
        track.addEventListener("ended", () => fail(UNKNOWN_PROBLEM));
      }
      video.srcObject = stream;
      next();
    }
    open().catch((error: unknown) => fail(problemOf(error)));

    return close;
  }, []);

  return (
    <video
      ref={videoRef}
      muted
      playsInline
      aria-label="Cámara"
      className="aspect-4/3 w-full object-cover"
    />
  );
}

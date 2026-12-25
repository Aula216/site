"use client";

import { useState } from "react";
import { ScanQrCode } from "lucide-react";
import { Button } from "./button";
import { Dialog } from "./dialog";
import { FormError } from "./form-error";
import { QrScanner } from "./qr-scanner";
import { allowScanSound, signalScan } from "./scan-signal";

interface ScanButtonProps {
  /** What is scanned, such as "la etiqueta del libro". */
  label: string;
  /** Takes the text of a code. It returns why the text will not do, or null to close the camera. */
  onScan: (text: string) => string | null;
  className?: string;
}

/** Opens the camera to read one code. */
export function ScanButton({ label, onScan, className }: ScanButtonProps) {
  const [open, setOpen] = useState(false);
  const [refusal, setRefusal] = useState<string | null>(null);

  function read(text: string) {
    const refused = onScan(text);
    signalScan(refused ? "attention" : "ok");
    setRefusal(refused);
    if (!refused) setOpen(false);
  }

  return (
    <>
      <Button
        variant="quiet"
        shape="icon"
        aria-label={`Escanear ${label}`}
        onClick={() => {
          allowScanSound();
          setRefusal(null);
          setOpen(true);
        }}
        className={className}
      >
        <ScanQrCode aria-hidden />
      </Button>
      <Dialog
        open={open}
        onOpenChange={setOpen}
        title={`Escanear ${label}`}
        description="Apunta la cámara al código QR."
      >
        <div className="grid gap-3">
          <QrScanner onScan={read} />
          <FormError message={refusal} />
        </div>
      </Dialog>
    </>
  );
}

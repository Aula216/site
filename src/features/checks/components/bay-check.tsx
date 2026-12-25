"use client";

import { useState } from "react";
import Link from "next/link";
import { ScanQrCode, VideoOff } from "lucide-react";
import { StaffPage } from "@/components/staff/staff-page";
import { Button } from "@/components/ui/button";
import { CardList } from "@/components/ui/card";
import { Empty } from "@/components/ui/empty";
import { FormError } from "@/components/ui/form-error";
import { ItemRow } from "@/components/ui/item-row";
import { SectionTitle } from "@/components/ui/page";
import { QrScanner } from "@/components/ui/qr-scanner";
import { allowScanSound, signalScan } from "@/components/ui/scan-signal";
import { toast } from "@/components/ui/toast";
import { codeFromLabel } from "@/features/books/label-code";
import { placeName } from "@/features/books/labels";
import type { Place } from "@/features/books/types";
import { bayHref, readingNote } from "../format";
import type { Bay, BayCopy } from "../types";
import { CodeForm } from "./code-form";
import { FinishBay } from "./finish-bay";
import { ReadingRow } from "./reading-row";
import { useReadings } from "./use-readings";

interface CopySectionProps {
  title: string;
  copies: BayCopy[];
  action?: React.ReactNode;
  onSeen: (copy: BayCopy) => void;
}

function CopySection({ title, copies, action, onSeen }: CopySectionProps) {
  if (copies.length === 0) return null;
  return (
    <section>
      <div className="mb-1 flex min-h-control items-center justify-between gap-4">
        <SectionTitle>
          {title}{" "}
          <span className="font-normal text-muted-foreground tabular-nums">{copies.length}</span>
        </SectionTitle>
        {action}
      </div>
      <CardList aria-label={title}>
        {copies.map((copy) => (
          <ItemRow
            key={copy.id}
            title={copy.title}
            detail={copy.volume ? `${copy.code}, vol. ${copy.volume}` : copy.code}
            action={
              <Button onClick={() => onSeen(copy)}>
                Está<span className="sr-only">, {copy.code}</span>
              </Button>
            }
          />
        ))}
      </CardList>
    </section>
  );
}

interface BayCheckProps {
  checkId: string;
  place: Place | null;
  copies: BayCopy[];
  /** The next shelf with copies to look for. */
  next: Bay | null;
}

/** The check of one shelf: read the labels, then see what did not turn up. */
export function BayCheck({ checkId, place, copies, next }: BayCheckProps) {
  const { read, readings, error, add, remove, settle, retry } = useReadings(checkId);
  const [scanning, setScanning] = useState(false);
  const [last, setLast] = useState<string | null>(null);

  const placeId = place?.id ?? null;
  const isSeen = ({ code, result }: BayCopy) => result === "seen" || read.has(code);
  const unseen = copies.filter((copy) => !isSeen(copy) && copy.result === null);
  const missing = copies.filter((copy) => !isSeen(copy) && copy.result === "missing");
  const progress = `${copies.length - unseen.length} de ${copies.length}`;
  const notes = readings.flatMap((reading) => {
    const note = readingNote(reading.copy, placeId);
    return note ? [{ reading, note }] : [];
  });

  /** The tone comes at once: whoever scans is already looking at the next book. */
  function readCode(code: string) {
    const copy = copies.find((other) => other.code === code);
    signalScan(copy ? "ok" : "attention");
    setLast(copy?.title ?? `${code} no es de este tramo`);
    add(code);
  }

  function scan(text: string) {
    const code = codeFromLabel(text);
    if (code) {
      readCode(code);
    } else {
      signalScan("attention");
      setLast("Ese QR no es de la biblioteca");
    }
  }

  function markSeen(copy: BayCopy) {
    add(copy.code);
    toast({
      title: `${copy.code} está en su sitio`,
      action: {
        label: "Deshacer",
        description: `Volver a poner ${copy.code} por revisar`,
        onPress: () => void remove(copy),
      },
    });
  }

  return (
    <StaffPage
      title={placeName(place)}
      description={<span className="tabular-nums">{progress} revisados</span>}
      back={{ href: "/admin/check", label: "Revisión" }}
      action={
        <Button
          variant={scanning ? "secondary" : "primary"}
          onClick={() => {
            allowScanSound();
            setLast(null);
            setScanning(!scanning);
          }}
        >
          {scanning ? <VideoOff aria-hidden /> : <ScanQrCode aria-hidden />}
          {scanning ? "Cerrar cámara" : "Escanear"}
        </Button>
      }
      toolbar={<CodeForm onCode={readCode} />}
    >
      {scanning && (
        <div className="sticky top-2 z-10 mx-auto w-full max-w-sm">
          <QrScanner onScan={scan}>
            <div className="flex items-baseline justify-between gap-4 bg-surface px-3 py-2">
              <p role="status" className="min-w-0 truncate text-sm">
                {last ?? "Pasa la cámara por los lomos"}
              </p>
              <p className="shrink-0 font-semibold tabular-nums">{progress}</p>
            </div>
          </QrScanner>
        </div>
      )}

      {error && (
        <div className="grid justify-items-start gap-2">
          <FormError message={error} />
          <Button onClick={retry}>Reintentar</Button>
        </div>
      )}

      {notes.length > 0 && (
        <section>
          <SectionTitle className="mb-1">Avisos</SectionTitle>
          <CardList aria-label="Avisos">
            {notes.map(({ reading, note }) => (
              <ReadingRow
                key={reading.code}
                reading={reading}
                note={note}
                placeId={placeId}
                onSettled={() => settle(reading.code)}
              />
            ))}
          </CardList>
        </section>
      )}

      {unseen.length === 0 && (
        <Empty
          title="Tramo completo"
          action={
            <Button asChild variant={scanning ? "secondary" : "primary"}>
              <Link href={next ? bayHref(next) : "/admin/check"}>
                {next ? "Siguiente tramo" : "Volver a la revisión"}
              </Link>
            </Button>
          }
        >
          {next ? `Sigue ${placeName(next.place)}.` : "Era el último que faltaba."}
        </Empty>
      )}

      <CopySection
        title="Por revisar"
        copies={unseen}
        onSeen={markSeen}
        action={<FinishBay checkId={checkId} unseen={unseen} />}
      />
      <CopySection title="No encontrados" copies={missing} onSeen={markSeen} />
    </StaffPage>
  );
}

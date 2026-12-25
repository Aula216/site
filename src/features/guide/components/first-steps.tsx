"use client";

import Link from "next/link";
import { ChevronRight } from "lucide-react";
import { Button } from "@/components/ui/button";
import { FormError } from "@/components/ui/form-error";
import { SectionTitle } from "@/components/ui/page";
import { useChange } from "@/components/ui/use-change";
import { cn } from "@/lib/utils";
import { hideSteps } from "../actions";
import type { Onboarding } from "../repository";
import { DoneMark } from "./done-mark";

const STEPS = [
  {
    key: "figure",
    label: "Arma tu figura",
    detail: "Así apareces en El equipo.",
    href: "/account",
  },
  {
    key: "shift",
    label: "Toma un turno",
    detail: "Elige uno libre de la semana.",
    href: "/admin/shifts",
  },
  {
    key: "opened",
    label: "Abre la sala",
    detail: "Al llegar, desde esta misma página.",
    href: "/guia/abrir-y-cerrar",
  },
  {
    key: "lent",
    label: "Presta un libro",
    detail: "Con el buscador de aquí arriba.",
    href: "/guia/prestar-y-recibir",
  },
] as const;

/** What a volunteer has left to do for the first time. It goes away when there is nothing left. */
export function FirstSteps({ onboarding }: { onboarding: Onboarding }) {
  const { busy, error, run } = useChange();
  const done = STEPS.filter(({ key }) => onboarding[key]).length;
  if (onboarding.stepsHidden || done === STEPS.length) return null;

  return (
    <section aria-labelledby="primeros-pasos">
      <div className="mb-1 flex items-center justify-between gap-4">
        <SectionTitle id="primeros-pasos">
          Tus primeros pasos{" "}
          <span className="font-normal text-muted-foreground tabular-nums">
            {done} de {STEPS.length}
          </span>
        </SectionTitle>
        <Button
          variant="quiet"
          disabled={busy}
          aria-label="Ocultar tus primeros pasos"
          onClick={() => void run(() => hideSteps({}))}
        >
          Ocultar
        </Button>
      </div>
      <FormError message={error} />
      <ul className="divide-y rounded-lg bg-surface shadow-raised">
        {STEPS.map(({ key, label, detail, href }) => {
          const isDone = onboarding[key];
          const text = (
            <>
              <DoneMark done={isDone} />
              <span className="min-w-0 flex-1 sm:flex sm:gap-3">
                <span className={cn("block", isDone ? "text-muted-foreground" : "font-semibold")}>
                  {label}
                  {isDone && <span className="sr-only">, hecho</span>}
                </span>
                {!isDone && <span className="block text-muted-foreground">{detail}</span>}
              </span>
            </>
          );
          const row = "flex min-h-control items-center gap-3 px-4 py-2";
          return (
            <li key={key}>
              {isDone ? (
                <div className={row}>{text}</div>
              ) : (
                <Link href={href} className={cn(row, "transition-colors hover:bg-sunken")}>
                  {text}
                  <ChevronRight aria-hidden className="size-4 shrink-0 text-muted-foreground" />
                </Link>
              )}
            </li>
          );
        })}
      </ul>
    </section>
  );
}

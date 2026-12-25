"use client";

import Image from "next/image";
import { Fragment, useState } from "react";
import type { Figure } from "@/lib/db/schema/figure";
import { cn } from "@/lib/utils";
import { figurePieces, lidsOf, readerAt } from "../figure";
import styles from "./moving-figure.module.css";
import { Piece } from "./person-figure";
import { useNotice } from "./use-notice";

/** What stays in place when the head tilts. Hair, beard and glasses go with the head. */
const BODY = ["top", "bottom", "hands"];
const partOf = (piece: string) => piece.split("-")[0];

interface MovingFigureProps {
  /** Null until they build one. */
  figure: Figure | null;
  /** Where they stand, so readers side by side differ. */
  place: number;
  className?: string;
}

/** Looks over the book. The strip holds each step of it, side by side. */
function Reader({ place, className }: Omit<MovingFigureProps, "figure">) {
  const reader = readerAt(place);
  const strip = `/figures/moving/${reader}.webp`;
  const { ready, looking, props } = useNotice(strip, place);

  return (
    <span {...props} className={cn(styles.window, looking && styles.looking, className)}>
      {ready ? (
        <Image
          src={strip}
          alt=""
          width={3248}
          height={560}
          decoding="sync"
          loading="eager"
          className={styles.strip}
        />
      ) : (
        <Piece name={reader} />
      )}
    </span>
  );
}

/** Both hands are in one picture, so it is there twice: each copy shows one hand. */
function WavingHands({
  name,
  waving,
  onDone,
}: {
  name: string;
  waving: boolean;
  onDone: () => void;
}) {
  return (
    <>
      <Piece name={name} className={styles.handAtRest} />
      <Piece
        name={name}
        className={cn(styles.hand, waving && styles.waving)}
        onAnimationEnd={onDone}
      />
    </>
  );
}

/** Tilts the head and blinks, and waves if the pose does. */
function BuiltFigure({ figure, place, className }: MovingFigureProps & { figure: Figure }) {
  // Apart from `looking`, so the hand finishes when the mouse leaves half-way.
  const [waving, setWaving] = useState(false);
  const lids = `moving/${lidsOf(figure.skin)}`;
  const { ready, looking, props } = useNotice(`/figures/${lids}.webp`, place, () =>
    setWaving(true),
  );

  return (
    <span {...props} className={cn(styles.person, looking && styles.looking, className)}>
      {figurePieces(figure).map((piece) => {
        const part = partOf(piece);
        if (part === "hands" && figure.pose === "wave") {
          return (
            <WavingHands key={piece} name={piece} waving={waving} onDone={() => setWaving(false)} />
          );
        }
        return (
          <Fragment key={piece}>
            <Piece name={piece} className={cn(!BODY.includes(part) && styles.head)} />
            {part === "head" && ready && (
              <Piece name={lids} className={cn(styles.head, styles.lids)} />
            )}
          </Fragment>
        );
      })}
    </span>
  );
}

/** The person who stands for a volunteer, and who notices the visitor. */
export function MovingFigure({ figure, ...rest }: MovingFigureProps) {
  return figure ? <BuiltFigure figure={figure} {...rest} /> : <Reader {...rest} />;
}

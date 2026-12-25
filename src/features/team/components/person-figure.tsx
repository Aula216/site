import Image from "next/image";
import type { Figure } from "@/lib/db/schema/figure";
import { cn } from "@/lib/utils";
import { figurePieces } from "../figure";
import styles from "./person-figure.module.css";

/** In hats and behind their books, since nobody guesses what a volunteer looks like. */
const READERS = 5;

/** The readers in turn. Each row of five starts with another one. */
const readerAt = (place: number) =>
  `reader-${((place + 2 * Math.floor(place / READERS)) % READERS) + 1}`;

interface PersonFigureProps {
  /** Null until they build one. */
  figure: Figure | null;
  /** Where they stand, so readers side by side differ. */
  place?: number;
  className?: string;
}

/** The person who stands for a volunteer. All share one scale and one ground, so they line up. */
export function PersonFigure({ figure, place = 0, className }: PersonFigureProps) {
  const pieces = figure ? figurePieces(figure) : [readerAt(place)];

  return (
    <span className={cn(styles.pieces, className)}>
      {pieces.map((piece) => (
        <Image
          key={piece}
          src={`/figures/${piece}.webp`}
          alt=""
          width={406}
          height={560}
          className="w-full"
        />
      ))}
    </span>
  );
}

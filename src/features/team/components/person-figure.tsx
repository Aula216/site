import Image from "next/image";
import type { Figure } from "@/lib/db/schema/figure";
import { cn } from "@/lib/utils";
import { figurePieces } from "../figure";
import styles from "./person-figure.module.css";

interface PieceProps {
  /** A picture in `public/figures`, without its extension. */
  name: string;
  className?: string;
  onAnimationEnd?: () => void;
}

/** One picture of a figure. They all have the same size. */
export function Piece({ name, className, onAnimationEnd }: PieceProps) {
  return (
    <Image
      src={`/figures/${name}.webp`}
      alt=""
      width={406}
      height={560}
      className={cn("w-full", className)}
      onAnimationEnd={onAnimationEnd}
    />
  );
}

/** A figure that stands still. All share one scale and one ground, so they line up. */
export function PersonFigure({ figure, className }: { figure: Figure; className?: string }) {
  return (
    <span className={cn(styles.pieces, className)}>
      {figurePieces(figure).map((piece) => (
        <Piece key={piece} name={piece} />
      ))}
    </span>
  );
}

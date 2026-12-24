import Link from "next/link";
import { ChevronLeft, ChevronRight } from "lucide-react";
import { buttonVariants } from "./button";

interface Step {
  href: string;
  label: string;
}

interface StepNavProps {
  label: string;
  /** The week or month on screen. */
  current: string;
  previous: Step;
  next: Step;
  /** The way back to today, when the page shows another date. */
  today?: Step;
}

const arrow = buttonVariants({ variant: "secondary", shape: "icon" });

/** Moves through weeks or months. The arrows come first, so a longer date never moves them. */
export function StepNav({ label, current, previous, next, today }: StepNavProps) {
  return (
    <nav aria-label={label} className="flex min-w-0 flex-1 items-center gap-1">
      <Link href={previous.href} aria-label={previous.label} className={arrow}>
        <ChevronLeft aria-hidden />
      </Link>
      <Link href={next.href} aria-label={next.label} className={arrow}>
        <ChevronRight aria-hidden />
      </Link>
      <span className="ml-2 min-w-0 font-semibold tabular-nums">{current}</span>
      {today && (
        <Link href={today.href} className={buttonVariants({ variant: "quiet" })}>
          {today.label}
        </Link>
      )}
    </nav>
  );
}

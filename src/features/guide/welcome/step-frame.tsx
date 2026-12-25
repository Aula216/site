"use client";

import { useEffect, useRef } from "react";
import { cn } from "@/lib/utils";
import { DoneMark } from "../components/done-mark";

interface StepFrameProps {
  /** What the person tries, above what is said about it. */
  stage: React.ReactNode;
  title: string;
  text: React.ReactNode;
  /** The step was reached from another one, so a screen reader starts at its title. */
  arrived: boolean;
  /** What there is to do in the stage. */
  children?: React.ReactNode;
}

/** One step of the welcome. The stage is as tall in all of them, so the buttons stay in place. */
export function StepFrame({ stage, title, text, arrived, children }: StepFrameProps) {
  const heading = useRef<HTMLHeadingElement>(null);

  useEffect(() => {
    if (arrived) heading.current?.focus({ preventScroll: true });
  }, [arrived]);

  return (
    <>
      <div className="flex min-h-0 flex-1 flex-col overflow-y-auto border-b bg-ground p-4 sm:h-112 sm:flex-none sm:p-8">
        <div className="m-auto w-full animate-fade-in">{stage}</div>
      </div>
      <div className="px-4 pt-5 sm:min-h-40 sm:px-8 sm:pt-6">
        <h1 ref={heading} tabIndex={-1} className="text-xl font-semibold outline-none">
          {title}
        </h1>
        <p className="mt-1 max-w-measure text-muted-foreground">{text}</p>
        {children}
      </div>
    </>
  );
}

export interface Task {
  label: string;
  done: boolean;
  /** Prepares the stage, so the task is one press away. */
  onTry?: () => void;
}

/** What to try. Each line is ticked when the stage says it happened. */
export function TaskList({ tasks }: { tasks: Task[] }) {
  return (
    <ul className="mt-3 flex flex-wrap gap-x-6 gap-y-1">
      {tasks.map(({ label, done, onTry }) => (
        <li key={label} className="flex min-h-8 items-center gap-2 font-semibold">
          <DoneMark done={done} />
          {onTry && !done ? (
            <button
              type="button"
              onClick={onTry}
              className="min-h-8 rounded-sm text-left underline decoration-input underline-offset-4 transition-colors hover:decoration-current pointer-coarse:min-h-control"
            >
              {label}
            </button>
          ) : (
            <span className={cn(done && "text-muted-foreground")}>
              {label}
              {done && <span className="sr-only">, hecho</span>}
            </span>
          )}
        </li>
      ))}
    </ul>
  );
}

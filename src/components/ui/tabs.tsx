import Link from "next/link";
import { cn } from "@/lib/utils";
import { segment, segmentTrack } from "./segment";

interface Tab {
  href: string;
  label: string;
  /** How many things the tab holds. */
  count?: number;
}

interface TabsProps {
  label: string;
  tabs: readonly Tab[];
  /** The address of the open tab. */
  current: string;
}

/** The parts of one page, or the ways to narrow its list. Each is an address. */
export function Tabs({ label, tabs, current }: TabsProps) {
  return (
    <nav aria-label={label}>
      <ul className={segmentTrack}>
        {tabs.map((tab) => (
          <li key={tab.href} className="flex">
            <Link
              href={tab.href}
              aria-current={tab.href === current ? "page" : undefined}
              className={cn(
                segment,
                "aria-[current]:bg-raised aria-[current]:text-foreground aria-[current]:shadow-raised",
              )}
            >
              {tab.label}
              {tab.count !== undefined && (
                <span className="font-normal text-muted-foreground tabular-nums">{tab.count}</span>
              )}
            </Link>
          </li>
        ))}
      </ul>
    </nav>
  );
}

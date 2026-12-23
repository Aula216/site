import { cn } from "@/lib/utils";
import Image from "next/image";
import { clothFor } from "./cloth";

// The shadow's hairline keeps a white or pale cover from melting into the page.
const frame = "relative aspect-cover w-full overflow-hidden rounded-sm shadow-raised";

// The groove beside the spine of a cloth binding.
const hinge =
  "before:pointer-events-none before:absolute before:inset-y-0 before:left-2 before:w-1 before:bg-cloth-shade before:content-['']";

const sizes = {
  thumb: "64px",
  shelf: "(max-width: 640px) 45vw, 200px",
  page: "(max-width: 640px) 112px, 240px",
} as const;

interface BookCoverProps {
  title: string;
  author?: string | null;
  categoryCode: string;
  /** The spine code, printed on the label of a generated cover. */
  code?: string;
  imageUrl?: string | null;
  priority?: boolean;
  /** A generated `thumb` is only the initial of the title beside it. */
  size?: keyof typeof sizes;
  /** Set when the title is written beside the cover, so a screen reader hears it once. */
  decorative?: boolean;
  className?: string;
}

/** A photo when the book has one, otherwise a binding in the cloth of its subject. */
export function BookCover({
  title,
  author,
  categoryCode,
  code,
  imageUrl,
  priority = false,
  size = "shelf",
  decorative = false,
  className,
}: BookCoverProps) {
  if (imageUrl) {
    return (
      <div className={cn(frame, "bg-sunken", className)}>
        <Image
          src={imageUrl}
          alt={decorative ? "" : `Portada de ${title}`}
          width={480}
          height={720}
          priority={priority}
          loading={priority ? undefined : "lazy"}
          sizes={sizes[size]}
          className="size-full rounded-sm object-cover outline -outline-offset-1 outline-photo-edge"
        />
      </div>
    );
  }

  const cloth = cn(frame, hinge, "text-cloth-ink", clothFor(categoryCode), className);

  if (size === "thumb") {
    return (
      <div aria-hidden className={cn(cloth, "grid place-items-center")}>
        <span className="pl-3 text-xl font-semibold">{title.match(/\p{L}|\d/u)?.[0]}</span>
      </div>
    );
  }

  return (
    <div
      {...(decorative
        ? { "aria-hidden": true }
        : { role: "img", "aria-label": `Portada generada de ${title}` })}
      className={cloth}
    >
      <div className="absolute inset-0 flex flex-col items-start gap-2 py-4 pr-3 pl-6">
        <p
          className={cn(
            "line-clamp-5 max-w-full text-lg leading-tight font-semibold font-stretch-condensed hyphens-auto break-words",
            size === "page" && "max-sm:text-sm",
          )}
        >
          {title}
        </p>
        {author && <p className="line-clamp-2 text-xs">{author}</p>}
        {code && (
          <span className="mt-auto rounded-sm bg-cloth-label px-2 py-1 font-mono text-xs text-cloth-label-ink">
            {code}
          </span>
        )}
      </div>
    </div>
  );
}

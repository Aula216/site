import { cache } from "react";
import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { BackLink } from "@/components/ui/back-link";
import { buttonVariants } from "@/components/ui/button";
import { Column } from "@/components/ui/column";
import { IntentLink } from "@/components/ui/intent-link";
import { ShareButton } from "@/components/ui/share-button";
import { DonorShelf } from "@/features/donors/components/donor-shelf";
import { ElementTile } from "@/features/donors/components/element-tile";
import { elementFor, nextElement } from "@/features/donors/elements";
import { getDonorGift } from "@/features/donors/repository";
import { plural } from "@/lib/plural";

interface DonorPageProps {
  params: Promise<{ id: string }>;
}

/** The page and its metadata read the same donor once. */
const loadDonor = cache(getDonorGift);

/** A person's name is on this page, so search engines are asked to leave it out. */
export async function generateMetadata({ params }: DonorPageProps): Promise<Metadata> {
  const donor = await loadDonor((await params).id);
  return { title: donor?.name ?? "Donante no encontrado", robots: { index: false } };
}

export default async function DonorPage({ params }: DonorPageProps) {
  const donor = await loadDonor((await params).id);
  if (!donor) notFound();

  const { name, copyCount, loanCount, motivation, books } = donor;
  const element = elementFor(copyCount);
  const next = nextElement(copyCount);
  const gift = `${plural(copyCount, "libro", "libros")} a la Biblioteca 216`;

  return (
    <Column className="grid gap-12 pt-6 pb-12 sm:pt-8">
      <header>
        <BackLink href="/donors">Donantes</BackLink>
        <div className="mt-6 grid gap-6 sm:mt-10 sm:grid-cols-[auto_minmax(0,1fr)] sm:items-end sm:gap-10">
          <ElementTile element={element} size="badge" />
          <div className="min-w-0">
            <h1 className="text-4xl font-semibold wrap-anywhere">{name}</h1>
            <p className="mt-3 text-lg text-pretty text-muted-foreground">
              Donó {gift}.
              {loanCount > 0 && ` Ya se han prestado ${plural(loanCount, "vez", "veces")}.`}
            </p>
          </div>
        </div>
        {motivation && (
          <blockquote className="mt-8 max-w-measure text-xl text-pretty wrap-anywhere">
            «{motivation}»
          </blockquote>
        )}
        <div className="mt-8">
          <ShareButton text={`${name} donó ${gift}: ${element.name}, elemento ${element.number}.`}>
            Compartir
          </ShareButton>
        </div>
      </header>

      <section aria-labelledby="estante">
        <h2 id="estante" className="mb-4 text-xl font-semibold">
          Lo que dejó en la sala
        </h2>
        <DonorShelf books={books} />
      </section>

      <section aria-labelledby="insignia" className="border-t pt-8">
        <h2 id="insignia" className="text-xl font-semibold">
          Por qué {element.name}
        </h2>
        <p className="mt-2 max-w-measure text-pretty text-muted-foreground">
          El número de libros donados es el número atómico: {copyCount} de {element.name}.
          {next && ` Con un libro más llega a ${next.name}.`}
        </p>
        <IntentLink
          href="/donors#donar"
          className={buttonVariants({ variant: "primary", className: "mt-5" })}
        >
          Dona un libro
        </IntentLink>
      </section>
    </Column>
  );
}

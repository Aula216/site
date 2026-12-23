import { houseCloth } from "@/components/catalogue/cloth";
import { Band } from "@/components/ui/band";
import { PageTitle } from "@/components/ui/page";

interface PageHeadProps {
  title: React.ReactNode;
  /** One or two sentences under the title. */
  children?: React.ReactNode;
}

/** The band of a page about no subject: its title, on the cloth of the house. */
export function PageHead({ title, children }: PageHeadProps) {
  return (
    <Band cloth={houseCloth} className="grid gap-3 pt-4 pb-8 sm:pt-8 sm:pb-10">
      <PageTitle>{title}</PageTitle>
      {children && <div className="max-w-measure text-lg text-pretty">{children}</div>}
    </Band>
  );
}

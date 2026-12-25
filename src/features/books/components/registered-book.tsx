import Link from "next/link";
import { Check } from "lucide-react";
import { Badge } from "@/components/ui/badge";
import { Button, buttonVariants } from "@/components/ui/button";
import { FormActions } from "@/components/ui/form-actions";

export interface IssuedBook {
  id: string;
  code: string;
  copyCode: string;
  copies: number;
}

interface RegisteredBookProps {
  title: string;
  issued: IssuedBook;
  onNext: () => void;
}

/** The code to write on the spine or print, while the book is still in hand. */
export function RegisteredBook({ title, issued, onNext }: RegisteredBookProps) {
  return (
    <div role="status" aria-labelledby="registrado" className="grid gap-5">
      <div className="grid justify-items-start gap-2">
        <Badge tone="success">
          <Check aria-hidden />
          Libro registrado
        </Badge>
        <p id="registrado" className="text-lg font-semibold text-pretty">
          {title}
          {issued.copies > 1 && `, ${issued.copies} ejemplares`}
        </p>
      </div>
      <div className="grid gap-1 rounded-sm bg-sunken px-4 py-3">
        <p className="text-sm text-muted-foreground">Escribe en el lomo</p>
        <p className="font-mono text-2xl font-semibold">{issued.copyCode}</p>
        <Link
          href={`/admin/labels?book=${issued.id}`}
          className="inline-flex min-h-control items-center justify-self-start text-sm underline underline-offset-4"
        >
          Imprimir etiqueta
        </Link>
      </div>
      <FormActions>
        <Link href={`/admin/books/${issued.id}`} className={buttonVariants()}>
          Ubicación y fotos
        </Link>
        {/* oxlint-disable-next-line jsx-a11y/no-autofocus -- Submitting the form replaced it, so focus returns to the next step. */}
        <Button variant="primary" autoFocus onClick={onNext}>
          Registrar otro
        </Button>
      </FormActions>
    </div>
  );
}

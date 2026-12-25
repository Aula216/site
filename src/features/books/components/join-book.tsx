"use client";

import { useEffect, useRef, useState } from "react";
import { useRouter } from "next/navigation";
import { Button } from "@/components/ui/button";
import { CardList } from "@/components/ui/card";
import { Dialog } from "@/components/ui/dialog";
import { FormActions } from "@/components/ui/form-actions";
import { FormError } from "@/components/ui/form-error";
import { ItemRow } from "@/components/ui/item-row";
import { SearchBox } from "@/components/ui/search-box";
import { toast } from "@/components/ui/toast";
import { isErr } from "@/lib/result";
import { joinBooks } from "../actions";
import type { BookDetailed, BookListItem } from "../types";
import { useBookSearch } from "./use-book-search";

const MOST_MATCHES = 6;

const copyWord = (count: number) => (count === 1 ? "1 ejemplar" : `${count} ejemplares`);

const summary = (book: BookListItem) =>
  [book.code, book.author, book.category.name, copyWord(book.copyCount)]
    .filter(Boolean)
    .join(" · ");

/** The row that finds the other entry of a book registered twice, and makes the two one. */
export function JoinBook({ book }: { book: BookDetailed }) {
  const [open, setOpen] = useState(false);
  const [repeated, setRepeated] = useState<BookListItem | null>(null);

  const start = () => {
    setRepeated(null);
    setOpen(true);
  };

  return (
    <ItemRow
      title="Unir con un libro repetido"
      detail="Si este libro está dos veces en el catálogo, junta todos sus ejemplares aquí."
      action={<Button onClick={start}>Unir</Button>}
    >
      <Dialog
        open={open}
        onOpenChange={setOpen}
        search
        title={repeated ? "¿Son el mismo libro?" : "Unir con un libro repetido"}
        description={
          repeated
            ? "No se puede deshacer."
            : `Busca el otro registro de ${book.title} (${book.code}).`
        }
      >
        {repeated ? (
          <ConfirmJoin
            book={book}
            repeated={repeated}
            onBack={() => setRepeated(null)}
            onJoined={() => setOpen(false)}
          />
        ) : (
          <FindRepeated book={book} onPick={setRepeated} />
        )}
      </Dialog>
    </ItemRow>
  );
}

/** Starts from the title, since that is how the other entry is most likely called. */
function FindRepeated({
  book,
  onPick,
}: {
  book: BookDetailed;
  onPick: (repeated: BookListItem) => void;
}) {
  const [text, setText] = useState(book.title);
  const search = useBookSearch(text.trim());
  const others =
    search.status === "found"
      ? search.items.filter(({ id }) => id !== book.id).slice(0, MOST_MATCHES)
      : [];

  return (
    <div className="grid gap-3">
      <SearchBox
        name="repeated"
        label="Buscar el libro repetido"
        placeholder="Título, autor o código"
        enterKeyHint="search"
        landing
        value={text}
        onChange={setText}
        onClear={() => setText("")}
      />
      <p role="status" className="text-sm text-muted-foreground empty:hidden">
        {search.status === "loading" && "Buscando…"}
        {search.status === "failed" &&
          "No se pudo buscar. Cambia el texto para intentarlo otra vez."}
        {search.status === "found" &&
          others.length === 0 &&
          "No hay otro libro así. Prueba con menos palabras, el autor o el código."}
      </p>
      {others.length > 0 && (
        <CardList>
          {others.map((other) => (
            <ItemRow
              key={other.id}
              title={other.title}
              detail={summary(other)}
              onOpen={() => onPick(other)}
            />
          ))}
        </CardList>
      )}
    </div>
  );
}

function ConfirmJoin({
  book,
  repeated,
  onBack,
  onJoined,
}: {
  book: BookDetailed;
  repeated: BookListItem;
  onBack: () => void;
  onJoined: () => void;
}) {
  const router = useRouter();
  const [joining, setJoining] = useState(false);
  const [error, setError] = useState<string | null>(null);

  // The row that opened this step is gone, so the focus moves to the safe choice.
  const back = useRef<HTMLButtonElement>(null);
  useEffect(() => back.current?.focus(), []);

  const join = async () => {
    if (joining) return;
    setJoining(true);
    setError(null);
    const result = await joinBooks({ bookId: book.id, repeatedId: repeated.id });
    setJoining(false);
    if (isErr(result)) {
      setError(result.error.message);
      return;
    }
    toast({
      title: "Libros unidos",
      description: `${book.title} tiene ahora ${copyWord(book.copies.length + repeated.copyCount)}.`,
    });
    onJoined();
    router.refresh();
  };

  return (
    <div className="grid gap-4">
      <CardList>
        <ItemRow
          title={book.title}
          detail={[book.code, book.author, book.category.name].filter(Boolean).join(" · ")}
          fact="Se queda"
        />
        <ItemRow title={repeated.title} detail={summary(repeated)} fact="Se une al primero" />
      </CardList>
      <p className="text-sm text-muted-foreground">
        Pasan sus ejemplares, préstamos, pedidos y fotos. Cada ejemplar conserva su código, así que
        las etiquetas siguen sirviendo.
      </p>
      <FormError message={error} />
      <FormActions>
        <Button ref={back} onClick={onBack}>
          Elegir otro
        </Button>
        <Button variant="primary" aria-disabled={joining || undefined} onClick={() => void join()}>
          Unir libros
        </Button>
      </FormActions>
    </div>
  );
}

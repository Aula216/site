"use client";

import { useState, type FormEvent } from "react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/field";
import { FormError } from "@/components/ui/form-error";
import { codeFromLabel } from "@/features/books/label-code";

/** For a book without a QR, and for a reader that types what it reads and presses Enter. */
export function CodeForm({ onCode }: { onCode: (code: string) => void }) {
  const [text, setText] = useState("");
  const [refused, setRefused] = useState(false);

  function submit(event: FormEvent) {
    event.preventDefault();
    const code = codeFromLabel(text);
    setRefused(!code);
    if (!code) return;
    onCode(code);
    setText("");
  }

  return (
    <form onSubmit={submit} className="grid gap-2">
      <div className="flex items-center gap-2">
        <Input
          aria-label="Código del ejemplar"
          placeholder="Escribe un código, como CACM18.1"
          autoComplete="off"
          autoCapitalize="characters"
          spellCheck={false}
          enterKeyHint="done"
          required
          value={text}
          onChange={(event) => setText(event.target.value)}
        />
        <Button type="submit">Marcar</Button>
      </div>
      <FormError message={refused ? "Eso no es un código de la biblioteca." : null} />
    </form>
  );
}

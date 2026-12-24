"use client";

import { useRef, useState, type FormEvent } from "react";
import { useRouter } from "next/navigation";
import { Button } from "@/components/ui/button";
import { Card } from "@/components/ui/card";
import { Field, Input } from "@/components/ui/field";
import { FormActions } from "@/components/ui/form-actions";
import { FormError } from "@/components/ui/form-error";
import { Segmented } from "@/components/ui/segmented";
import { toast } from "@/components/ui/toast";
import { isErr } from "@/lib/result";
import { lendCopy, receiveCopy } from "../actions";
import { PersonPicker, type Person } from "./person-picker";
import { useReceived } from "./use-received";

type Task = "lend" | "receive";

const TASKS = [
  { value: "lend", label: "Prestar" },
  { value: "receive", label: "Recibir" },
] as const satisfies readonly { value: Task; label: string }[];

function CodeField({
  value,
  onChange,
  inputRef,
}: {
  value: string;
  onChange: (code: string) => void;
  inputRef: React.Ref<HTMLInputElement>;
}) {
  return (
    <Field label="Código del ejemplar" hint="Está en la etiqueta del lomo.">
      <Input
        ref={inputRef}
        required
        maxLength={40}
        autoComplete="off"
        autoCapitalize="characters"
        spellCheck={false}
        className="font-mono"
        value={value}
        onChange={(event) => onChange(event.target.value)}
      />
    </Field>
  );
}

function LendForm() {
  const router = useRouter();
  const codeInput = useRef<HTMLInputElement>(null);
  const [code, setCode] = useState("");
  const [person, setPerson] = useState<Person | null>(null);
  const [lent, setLent] = useState(0);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const lend = async (event: FormEvent) => {
    event.preventDefault();
    if (busy) return;
    if (!person) {
      setError("Elige quién se lleva el libro.");
      return;
    }
    setBusy(true);
    setError(null);
    const result = await lendCopy({
      code,
      email: person.email,
      newName: person.isNew ? person.name : null,
    });
    setBusy(false);
    if (isErr(result)) {
      setError(result.error.message);
      return;
    }
    const { title, reader, due } = result.value;
    toast({ title: `Prestado hasta el ${due}`, description: `${title}, a ${reader}` });
    setCode("");
    setPerson(null);
    setLent((count) => count + 1);
    codeInput.current?.focus();
    router.refresh();
  };

  return (
    <form onSubmit={lend} className="grid gap-4">
      <CodeField value={code} onChange={setCode} inputRef={codeInput} />
      {/* A new key after each loan clears the search for the last reader. */}
      <PersonPicker key={lent} person={person} onChange={setPerson} />
      <FormError message={error} />
      <FormActions>
        <Button type="submit" variant="primary" disabled={busy}>
          Prestar
        </Button>
      </FormActions>
    </form>
  );
}

function ReceiveForm() {
  const received = useReceived();
  const codeInput = useRef<HTMLInputElement>(null);
  const [code, setCode] = useState("");
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const receive = async (event: FormEvent) => {
    event.preventDefault();
    if (busy) return;
    setBusy(true);
    setError(null);
    const result = await receiveCopy({ code });
    setBusy(false);
    codeInput.current?.focus();
    if (isErr(result)) {
      setError(result.error.message);
      codeInput.current?.select();
      return;
    }
    setCode("");
    received(result.value);
  };

  return (
    <form onSubmit={receive} className="grid gap-4">
      <CodeField value={code} onChange={setCode} inputRef={codeInput} />
      <FormError message={error} />
      <FormActions>
        <Button type="submit" variant="primary" disabled={busy}>
          Recibir
        </Button>
      </FormActions>
    </form>
  );
}

/** Lending and receiving at the door, with the book in hand. */
export function Door() {
  const [task, setTask] = useState<Task>("lend");
  return (
    <div className="grid gap-6">
      <Segmented
        label="En la puerta"
        value={task}
        options={TASKS}
        onChange={setTask}
        className="justify-self-start"
      />
      <Card className="p-4">{task === "lend" ? <LendForm /> : <ReceiveForm />}</Card>
    </div>
  );
}

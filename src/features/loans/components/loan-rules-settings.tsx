"use client";

import { useState } from "react";
import { Button } from "@/components/ui/button";
import { Field, Input, Select } from "@/components/ui/field";
import { FormError } from "@/components/ui/form-error";
import { SectionTitle } from "@/components/ui/page";
import { useChange } from "@/components/ui/use-change";
import { updateLoanRules } from "../actions";
import { MAX_HOLD_DAYS, MAX_LOAN_DAYS, type LoanRules } from "../schemas";

/** The rules of the next loans. A book already lent keeps the date its reader was told. */
export function LoanRulesSettings({ rules }: { rules: LoanRules }) {
  const { busy, error, run } = useChange();
  const [loanDays, setLoanDays] = useState(String(rules.loanDays));
  const [holdDays, setHoldDays] = useState(String(rules.holdDays));
  const [renewable, setRenewable] = useState(rules.renewable);
  const sameDay = Number(loanDays) === 0;

  function save(event: React.FormEvent) {
    event.preventDefault();
    const next = { loanDays: Number(loanDays), holdDays: Number(holdDays), renewable };
    return run(() => updateLoanRules(next), "Reglas guardadas");
  }

  return (
    <section aria-labelledby="prestamos" className="grid gap-3">
      <SectionTitle id="prestamos">Préstamos</SectionTitle>
      <form onSubmit={save} className="grid gap-4">
        <p className="text-muted-foreground">
          Valen para los próximos préstamos. Los libros ya prestados conservan su fecha.
        </p>
        <Field
          label="Días de préstamo"
          hint="Con 0, el libro se devuelve el mismo día. Si la sala no abre el último día, vence el siguiente día que abra."
        >
          <Input
            type="number"
            required
            min={0}
            max={MAX_LOAN_DAYS}
            value={loanDays}
            onChange={(event) => setLoanDays(event.target.value)}
          />
        </Field>
        <Field label="Renovación" hint={sameDay ? "Con 0 días no hay renovación." : undefined}>
          <Select
            disabled={sameDay}
            value={renewable && !sameDay ? "once" : "never"}
            onChange={(event) => setRenewable(event.target.value === "once")}
          >
            <option value="once">Una vez, por los mismos días</option>
            <option value="never">Sin renovación</option>
          </Select>
        </Field>
        <Field
          label="Días para recoger un pedido"
          hint="Cuántos días de atención espera un libro apartado, sin contar el día en que se aparta."
        >
          <Input
            type="number"
            required
            min={1}
            max={MAX_HOLD_DAYS}
            value={holdDays}
            onChange={(event) => setHoldDays(event.target.value)}
          />
        </Field>
        <FormError message={error} />
        <div>
          <Button type="submit" variant="primary" disabled={busy}>
            Guardar
          </Button>
        </div>
      </form>
    </section>
  );
}

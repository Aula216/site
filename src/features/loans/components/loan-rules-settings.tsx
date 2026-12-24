"use client";

import { useId, useState } from "react";
import { Button } from "@/components/ui/button";
import { CardList, CardRow } from "@/components/ui/card";
import { Input, Select } from "@/components/ui/field";
import { FormActions } from "@/components/ui/form-actions";
import { FormError } from "@/components/ui/form-error";
import { useChange } from "@/components/ui/use-change";
import { updateLoanRules } from "../actions";
import { MAX_HOLD_DAYS, MAX_LOAN_DAYS, type LoanRules } from "../schemas";

/** A rule and what it means, with its value at the end of the row. */
function RuleRow({
  label,
  hint,
  children,
}: {
  label: string;
  hint?: string;
  children: (ids: { id: string; "aria-describedby": string }) => React.ReactNode;
}) {
  const id = useId();
  const hintId = `${id}-hint`;

  return (
    <CardRow className="grid items-center gap-x-8 gap-y-3 sm:grid-cols-[minmax(0,1fr)_14rem]">
      <div>
        <label htmlFor={id} className="font-semibold">
          {label}
        </label>
        <p id={hintId} className="text-sm text-pretty text-muted-foreground">
          {hint}
        </p>
      </div>
      {children({ id, "aria-describedby": hintId })}
    </CardRow>
  );
}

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
    <form onSubmit={save}>
      <CardList>
        <RuleRow
          label="Días de préstamo"
          hint="Con 0, el libro se devuelve el mismo día. Si la sala no abre el último día, vence el siguiente día que abra."
        >
          {(ids) => (
            <Input
              {...ids}
              type="number"
              required
              min={0}
              max={MAX_LOAN_DAYS}
              value={loanDays}
              onChange={(event) => setLoanDays(event.target.value)}
            />
          )}
        </RuleRow>
        <RuleRow
          label="Renovación"
          hint={
            sameDay
              ? "Con 0 días no hay renovación."
              : "Si el lector puede quedarse el libro más tiempo."
          }
        >
          {(ids) => (
            <Select
              {...ids}
              disabled={sameDay}
              value={renewable && !sameDay ? "once" : "never"}
              onChange={(event) => setRenewable(event.target.value === "once")}
            >
              <option value="once">Una vez, por los mismos días</option>
              <option value="never">Sin renovación</option>
            </Select>
          )}
        </RuleRow>
        <RuleRow
          label="Días para recoger un pedido"
          hint="Cuántos días de atención espera un libro apartado, sin contar el día en que se aparta."
        >
          {(ids) => (
            <Input
              {...ids}
              type="number"
              required
              min={1}
              max={MAX_HOLD_DAYS}
              value={holdDays}
              onChange={(event) => setHoldDays(event.target.value)}
            />
          )}
        </RuleRow>
        <CardRow className="grid gap-3">
          <FormError message={error} />
          <FormActions>
            <Button type="submit" variant="primary" disabled={busy}>
              Guardar
            </Button>
          </FormActions>
        </CardRow>
      </CardList>
    </form>
  );
}

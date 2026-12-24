"use client";

import { useState } from "react";
import { Button } from "@/components/ui/button";
import { Dialog } from "@/components/ui/dialog";
import { Field, Input } from "@/components/ui/field";
import { FormActions } from "@/components/ui/form-actions";

interface PeriodDialogProps {
  /** ISO days. */
  from: string;
  until: string;
}

/** Any dates, for a question a whole month does not answer. */
export function PeriodDialog({ from, until }: PeriodDialogProps) {
  const [open, setOpen] = useState(false);

  return (
    <>
      <Button onClick={() => setOpen(true)}>Elegir fechas</Button>
      <Dialog open={open} onOpenChange={setOpen} title="Elegir fechas" description="Hasta un año.">
        {/* A plain GET: the dates become the address of the report. */}
        <form className="grid gap-4">
          <div className="grid grid-cols-2 gap-3">
            <Field label="Desde">
              <Input type="date" name="from" required defaultValue={from} />
            </Field>
            <Field label="Hasta">
              <Input type="date" name="until" required defaultValue={until} />
            </Field>
          </div>
          <FormActions>
            <Button type="submit" variant="primary">
              Ver reporte
            </Button>
          </FormActions>
        </form>
      </Dialog>
    </>
  );
}

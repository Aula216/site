import { useState, type FormEvent } from "react";
import { Button } from "@/components/ui/button";
import { Dialog } from "@/components/ui/dialog";
import { Field, Input } from "@/components/ui/field";
import { FormActions } from "@/components/ui/form-actions";
import { FormError } from "@/components/ui/form-error";
import { ItemRow } from "@/components/ui/item-row";
import { useChange } from "@/components/ui/use-change";
import { setBotPhone } from "../actions";

function PhoneForm({ phone, onDone }: { phone: string | null; onDone: () => void }) {
  const { busy, error, run } = useChange();
  const [value, setValue] = useState(phone ? `+${phone}` : "");

  async function save(event: FormEvent) {
    event.preventDefault();
    if (await run(() => setBotPhone({ phone: value }), "Número guardado")) onDone();
  }

  return (
    <form onSubmit={save} className="grid gap-4">
      <Field label="Número con código de país">
        <Input
          name="phone"
          type="tel"
          autoComplete="off"
          placeholder="+51 900 000 000"
          pattern="\+?[0-9 ]{10,20}"
          title="Escribe el número con el código del país, por ejemplo +51 900 000 000"
          value={value}
          onChange={(event) => setValue(event.target.value)}
        />
      </Field>
      <FormError message={error} />
      <FormActions>
        <Button type="submit" variant="primary" disabled={busy}>
          Guardar
        </Button>
      </FormActions>
    </form>
  );
}

export function BotPhoneRow({ phone }: { phone: string | null }) {
  const [open, setOpen] = useState(false);

  return (
    <ItemRow
      title="Número de WhatsApp"
      detail={
        phone
          ? `+${phone}. Cada persona puede vincular su WhatsApp en Mi cuenta.`
          : "Sin número. Mi cuenta no ofrece vincular WhatsApp."
      }
      action={
        <Button aria-label="Cambiar el número de WhatsApp" onClick={() => setOpen(true)}>
          {phone ? "Cambiar" : "Agregar"}
        </Button>
      }
    >
      <Dialog
        open={open}
        onOpenChange={setOpen}
        title="Número de WhatsApp"
        description="El número donde escribe la gente. Déjalo vacío para no mostrarlo."
      >
        <PhoneForm phone={phone} onDone={() => setOpen(false)} />
      </Dialog>
    </ItemRow>
  );
}

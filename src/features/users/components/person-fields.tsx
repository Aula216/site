import { Field, Input } from "@/components/ui/field";

interface PersonFieldsProps {
  name: string;
  email: string;
  onName: (name: string) => void;
  onEmail: (email: string) => void;
  /** An address can be corrected, but not taken away. */
  emailRequired?: boolean;
}

/** The name and address of someone who has not signed in yet. */
export function PersonFields({ name, email, onName, onEmail, emailRequired }: PersonFieldsProps) {
  return (
    <>
      <Field label="Nombre">
        <Input
          required
          maxLength={100}
          autoComplete="off"
          value={name}
          onChange={(event) => onName(event.target.value)}
        />
      </Field>
      <Field
        label={emailRequired ? "Correo" : "Correo (opcional)"}
        hint="El de San Marcos. Con él crea su contraseña en «¿Olvidaste tu contraseña?» y entra."
      >
        <Input
          type="email"
          required={emailRequired}
          maxLength={255}
          autoComplete="off"
          value={email}
          onChange={(event) => onEmail(event.target.value)}
        />
      </Field>
    </>
  );
}

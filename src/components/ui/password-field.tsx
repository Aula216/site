"use client";

import { useId, useState } from "react";
import { Eye, EyeOff } from "lucide-react";
import { Input } from "./field";

interface PasswordFieldProps extends Omit<React.ComponentProps<"input">, "ref" | "type" | "id"> {
  label: string;
  hint?: string;
  /** `new-password` where one is made, so the browser offers to write a strong one. */
  autoComplete: "current-password" | "new-password";
}

/**
 * A `Field` for a password, which the person can read before sending it. That is why no form asks
 * for a password twice. The label does not wrap the button, or it would be part of the name.
 */
export function PasswordField({ label, hint, ...props }: PasswordFieldProps) {
  const id = useId();
  const [visible, setVisible] = useState(false);
  const Icon = visible ? EyeOff : Eye;

  return (
    <div className="grid content-start gap-1.5">
      <label htmlFor={id} className="text-sm font-semibold">
        {label}
      </label>
      <div className="relative">
        <Input
          id={id}
          type={visible ? "text" : "password"}
          required
          autoCapitalize="none"
          spellCheck={false}
          aria-describedby={hint && `${id}-hint`}
          className="pr-11"
          {...props}
        />
        <button
          type="button"
          aria-label={visible ? "Ocultar la contraseña" : "Mostrar la contraseña"}
          className="absolute right-0 top-0 inline-flex size-field items-center justify-center rounded-md text-muted-foreground transition-colors hover:bg-sunken hover:text-foreground"
          onClick={() => setVisible(!visible)}
        >
          <Icon aria-hidden className="size-4" />
        </button>
      </div>
      {hint && (
        <span id={`${id}-hint`} className="text-sm text-muted-foreground">
          {hint}
        </span>
      )}
    </div>
  );
}

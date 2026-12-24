import { Field } from "./field";
import { LandingInput } from "./landing-input";

type CodeFieldProps = Pick<React.ComponentProps<"input">, "value" | "onChange">;

/** The six digits we send by email. A phone offers to fill them in. */
export function CodeField(props: CodeFieldProps) {
  return (
    <Field label="Código">
      <LandingInput
        name="code"
        inputMode="numeric"
        autoComplete="one-time-code"
        required
        pattern="[0-9]{6}"
        maxLength={6}
        className="font-mono tracking-widest"
        {...props}
      />
    </Field>
  );
}

import { CardRow } from "./card";
import { FormError } from "./form-error";

interface ItemRowProps {
  title: React.ReactNode;
  detail?: React.ReactNode;
  /** Always at the right end, on phones too. */
  action?: React.ReactNode;
  /** Why the row's action failed. */
  error?: string | null;
  /** A dialog the row opens. */
  children?: React.ReactNode;
}

/** The plain row of a list: what it is, a line about it, and what can be done with it. */
export function ItemRow({ title, detail, action, error, children }: ItemRowProps) {
  return (
    <CardRow className="grid gap-2">
      <div className="flex items-center justify-between gap-4">
        <div className="min-w-0">
          <p className="font-semibold wrap-anywhere">{title}</p>
          {detail && <p className="text-sm text-muted-foreground wrap-anywhere">{detail}</p>}
        </div>
        {action && <div className="flex shrink-0 items-center gap-2">{action}</div>}
      </div>
      <FormError message={error} />
      {children}
    </CardRow>
  );
}

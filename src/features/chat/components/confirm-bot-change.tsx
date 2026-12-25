import {
  AlertDialogAction,
  AlertDialogCancel,
  AlertDialogContent,
  AlertDialogDescription,
  AlertDialogTitle,
} from "@/components/ui/alert-dialog";
import { FormActions } from "@/components/ui/form-actions";

interface ConfirmBotChangeProps {
  title: string;
  description: string;
  action: string;
  onConfirm: () => void;
}

/** Asks before a change that leaves the bot silent. */
export function ConfirmBotChange({ title, description, action, onConfirm }: ConfirmBotChangeProps) {
  return (
    <AlertDialogContent>
      <AlertDialogTitle>{title}</AlertDialogTitle>
      <AlertDialogDescription>{description}</AlertDialogDescription>
      <FormActions>
        <AlertDialogCancel>Cancelar</AlertDialogCancel>
        <AlertDialogAction danger onClick={onConfirm}>
          {action}
        </AlertDialogAction>
      </FormActions>
    </AlertDialogContent>
  );
}

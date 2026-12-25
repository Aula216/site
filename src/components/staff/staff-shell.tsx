import { TooltipProvider } from "@/components/ui/tooltip";
import { getDeskCounts } from "@/features/loans/service";
import type { Role } from "@/lib/db/schema";
import { DeskDialogProvider } from "./desk-dialog";
import { AreaPages, TabBar, TopBar } from "./phone-bars";
import { Rail } from "./rail";
import { StaffNavProvider } from "./staff-nav";

interface StaffShellProps {
  /** Someone who may open the panel. */
  user: { name: string; email: string; role: Role };
  children: React.ReactNode;
}

/** The frame of every page the staff opens, their own account included. */
export async function StaffShell({ user, children }: StaffShellProps) {
  const { name, email, role } = user;
  const pending = await getDeskCounts();

  return (
    <StaffNavProvider user={{ name, email, role }} pending={pending}>
      <TooltipProvider>
        <DeskDialogProvider>
          <div className="group/staff min-h-dvh lg:flex lg:bg-ground">
            <Rail />
            <TopBar />
            <AreaPages />
            <div className="min-w-0 flex-1 max-lg:not-print:pb-tab-bar lg:my-2 lg:mr-2 lg:flex lg:rounded-lg lg:bg-background lg:shadow-raised">
              {children}
            </div>
            <TabBar />
          </div>
        </DeskDialogProvider>
      </TooltipProvider>
    </StaffNavProvider>
  );
}

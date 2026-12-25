import { DeskDialogProvider } from "@/components/staff/desk-dialog";
import { AreaPages, TabBar, TopBar } from "@/components/staff/phone-bars";
import { Rail } from "@/components/staff/rail";
import { StaffNavProvider } from "@/components/staff/staff-nav";
import { getCurrentSession } from "@/features/auth/core/session";
import { can } from "@/features/auth/permissions";
import { getDeskCounts } from "@/features/loans/service";

export default async function StaffLayout({ children }: { children: React.ReactNode }) {
  const { user } = await getCurrentSession();
  // Each page sends away whoever may not open it. The layout only leaves out the navigation.
  if (!can(user, "loan.handle")) return children;
  const pending = await getDeskCounts();

  return (
    <StaffNavProvider user={{ name: user.name, role: user.role }} pending={pending}>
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
    </StaffNavProvider>
  );
}

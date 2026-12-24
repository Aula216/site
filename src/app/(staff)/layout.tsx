import { DeskDialogProvider } from "@/components/staff/desk-dialog";
import { AreaPages, TabBar, TopBar } from "@/components/staff/phone-bars";
import { Sidebar } from "@/components/staff/sidebar";
import { getCurrentSession } from "@/features/auth/core/session";
import { can } from "@/features/auth/permissions";
import { getDeskCounts } from "@/features/loans/service";

export default async function StaffLayout({ children }: { children: React.ReactNode }) {
  const { user } = await getCurrentSession();
  // Each page sends away whoever may not open it. The layout only leaves out the navigation.
  if (!can(user, "loan.handle")) return <main id="contenido">{children}</main>;
  const pending = await getDeskCounts();

  return (
    <DeskDialogProvider>
      <div className="group/staff min-h-dvh lg:flex lg:bg-ground">
        <Sidebar user={{ name: user.name, role: user.role }} pending={pending} />
        <TopBar />
        <AreaPages role={user.role} pending={pending} />
        <main
          id="contenido"
          className="min-w-0 flex-1 max-lg:pb-tab-bar lg:my-2 lg:mr-2 lg:rounded-lg lg:bg-background lg:shadow-raised"
        >
          {children}
        </main>
        <TabBar role={user.role} waiting={pending.waiting} />
      </div>
    </DeskDialogProvider>
  );
}

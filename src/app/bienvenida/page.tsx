import type { Metadata } from "next";
import { LogoMark } from "@/components/layout/logo";
import { requirePermissionPage } from "@/features/auth/protected-action";
import { SkipWelcome, Welcome } from "@/features/guide/welcome/welcome";
import { getLoanRules } from "@/features/loans/repository/rules";
import { randomFigure } from "@/features/team/figure";
import { listTeam } from "@/features/team/repository";
import { getTeamChoice } from "@/features/team/service";
import { firstName } from "@/lib/person-name";

export const metadata: Metadata = { title: "Bienvenida" };

export default async function WelcomePage() {
  const { user } = await requirePermissionPage("loan.handle");
  const [{ loanDays, holdDays }, team, choice] = await Promise.all([
    getLoanRules(),
    listTeam(),
    getTeamChoice(user),
  ]);
  const others = team.filter(({ id, current }) => current && id !== user.id);

  return (
    <div className="flex h-dvh flex-col bg-ground sm:h-auto sm:min-h-dvh">
      <header className="flex items-center justify-between px-4 py-1 sm:px-6 sm:py-2">
        <LogoMark />
        <SkipWelcome />
      </header>
      <main
        id="contenido"
        className="mx-auto flex min-h-0 w-full max-w-panel flex-1 flex-col sm:justify-center sm:px-6 sm:pt-4 sm:pb-16"
      >
        <Welcome
          name={firstName(user.name)}
          now={Date.now()}
          rules={{ loanDays, holdDays }}
          figure={choice?.figure ?? null}
          suggested={randomFigure()}
          others={others}
        />
      </main>
    </div>
  );
}

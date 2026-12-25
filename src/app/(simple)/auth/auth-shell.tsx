"use client";

import { useFormStatus } from "react-dom";
import { Button } from "@/components/ui/button";
import { Page, PageTitle } from "@/components/ui/page";

export function AuthShell({
  title,
  intro,
  children,
}: {
  title: string;
  intro?: string;
  children: React.ReactNode;
}) {
  return (
    <Page className="mx-auto grid max-w-sm gap-5 sm:pt-8">
      <header>
        <PageTitle>{title}</PageTitle>
        {intro && <p className="mt-1 text-pretty text-muted-foreground">{intro}</p>}
      </header>
      {children}
    </Page>
  );
}

export function SubmitButton({ idle, busy }: { idle: string; busy: string }) {
  const { pending } = useFormStatus();
  return (
    <Button type="submit" variant="primary" disabled={pending} aria-busy={pending}>
      {pending ? busy : idle}
    </Button>
  );
}

export const authLink =
  "inline-flex min-h-control items-center rounded-sm underline underline-offset-4";

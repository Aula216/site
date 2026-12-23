"use client";

import { useFormStatus } from "react-dom";
import { Button } from "@/components/ui/button";
import { PageHead } from "@/components/layout/page-head";
import { Page } from "@/components/ui/page";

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
    <>
      <PageHead title={title}>{intro}</PageHead>
      <Page width="form" className="grid gap-5">
        {children}
      </Page>
    </>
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
  "inline-flex min-h-control items-center rounded-sm text-accent underline underline-offset-4";

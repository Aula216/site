"use client";

import Link from "next/link";
import * as Menu from "@radix-ui/react-dropdown-menu";
import { Globe, LogOut } from "lucide-react";
import { Initials } from "@/components/ui/initials";
import { Tooltip } from "@/components/ui/tooltip";
import { signOutAction } from "@/features/auth/actions/session";
import { OWN_AREA } from "./nav";

const item =
  "flex min-h-8 w-full items-center gap-2.5 rounded-md px-2 py-1 text-left text-sm font-semibold outline-none data-[highlighted]:bg-sunken pointer-coarse:min-h-control [&_svg]:size-4 [&_svg]:shrink-0 [&_svg]:text-muted-foreground";

interface AccountMenuProps {
  user: { name: string; email: string };
  /** The shape of the button, which it shares with the icons around it. */
  className: string;
  /** One of the person's own pages is open. */
  open: boolean;
}

/** The person at the foot of the rail: their own pages, the readers' site and the way out. */
export function AccountMenu({ user, className, open }: AccountMenuProps) {
  return (
    // Not modal, so the page behind keeps its scrollbar and does not move.
    <Menu.Root modal={false}>
      <Tooltip label={user.name}>
        <Menu.Trigger
          aria-label={`Tu cuenta, ${user.name}`}
          aria-current={open ? "true" : undefined}
          className={className}
        >
          <Initials name={user.name} />
        </Menu.Trigger>
      </Tooltip>

      <Menu.Portal>
        <Menu.Content
          side="right"
          align="end"
          sideOffset={8}
          collisionPadding={8}
          className="z-50 w-area rounded-lg bg-surface p-1 shadow-overlay data-[state=open]:animate-fade-in"
        >
          <div className="px-2 pt-1.5 pb-2">
            <p className="truncate font-semibold">{user.name}</p>
            <p className="truncate text-sm text-muted-foreground">{user.email}</p>
          </div>

          <Menu.Separator className="-mx-1 mb-1 border-t" />
          {OWN_AREA.pages.map((page) => (
            <Menu.Item key={page.href} asChild className={item}>
              <Link href={page.href}>
                <page.icon aria-hidden />
                {page.label}
              </Link>
            </Menu.Item>
          ))}
          <Menu.Item asChild className={item}>
            <Link href="/">
              <Globe aria-hidden />
              Ver el catálogo
            </Link>
          </Menu.Item>

          <Menu.Separator className="-mx-1 my-1 border-t" />
          <Menu.Item className={item} onSelect={() => void signOutAction()}>
            <LogOut aria-hidden />
            Salir de la cuenta
          </Menu.Item>
        </Menu.Content>
      </Menu.Portal>
    </Menu.Root>
  );
}

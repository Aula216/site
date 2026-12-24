"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { CardList, CardRow } from "@/components/ui/card";
import { Select } from "@/components/ui/field";
import { FormError } from "@/components/ui/form-error";
import { SearchBox } from "@/components/ui/search-box";
import { toast } from "@/components/ui/toast";
import type { ActionResult } from "@/lib/action";
import { isErr } from "@/lib/result";
import type { Role } from "@/lib/db/schema";
import { setUserSuspended, updateUserRole } from "../actions";
import { ROLE_LABELS } from "../labels";
import type { User } from "../types";

const SEARCH_FROM = 8;

export function UserRoles({ users, selfId }: { users: User[]; selfId: string }) {
  const router = useRouter();
  const [query, setQuery] = useState("");
  const [saving, setSaving] = useState<string | null>(null);
  const [failure, setFailure] = useState<{ userId: string; message: string } | null>(null);

  const needle = query.trim().toLowerCase();
  const shown = needle
    ? users.filter(
        (user) =>
          user.name.toLowerCase().includes(needle) || user.email.toLowerCase().includes(needle),
      )
    : users;

  async function save(user: User, change: Promise<ActionResult<void>>, done: string) {
    setSaving(user.id);
    setFailure(null);
    const result = await change;
    setSaving(null);
    if (isErr(result)) {
      setFailure({ userId: user.id, message: result.error.message });
      return;
    }
    toast({ title: `${user.name}: ${done}` });
    router.refresh();
  }

  return (
    <div className="grid gap-6">
      {users.length >= SEARCH_FROM && (
        <SearchBox
          name="person"
          label="Buscar persona"
          placeholder="Nombre o correo"
          enterKeyHint="search"
          value={query}
          onChange={setQuery}
          onClear={() => setQuery("")}
        />
      )}
      {shown.length === 0 ? (
        <p className="py-3 text-muted-foreground">Nadie coincide con esa búsqueda.</p>
      ) : (
        <CardList>
          {shown.map((user) => {
            const suspended = user.suspendedAt !== null;
            const locked = user.id === selfId || saving === user.id;
            return (
              <CardRow
                key={user.id}
                className="grid grid-cols-[1fr_6rem] items-center gap-x-2 gap-y-3 sm:grid-cols-[1fr_10rem_6rem]"
              >
                <div className="min-w-0 max-sm:col-span-full">
                  <p className="flex items-center gap-2 font-semibold">
                    <span className="truncate">{user.name}</span>
                    {suspended && <Badge>Suspendida</Badge>}
                  </p>
                  <p className="truncate text-sm text-muted-foreground">{user.email}</p>
                </div>
                <Select
                  aria-label={`Rol de ${user.name}`}
                  value={user.role}
                  disabled={locked}
                  onChange={(event) => {
                    const newRole = event.target.value as Role;
                    void save(
                      user,
                      updateUserRole({ userId: user.id, newRole }),
                      ROLE_LABELS[newRole].toLowerCase(),
                    );
                  }}
                >
                  {(Object.keys(ROLE_LABELS) as Role[]).map((role) => (
                    <option key={role} value={role}>
                      {ROLE_LABELS[role]}
                    </option>
                  ))}
                </Select>
                <Button
                  className="justify-self-end"
                  aria-label={`${suspended ? "Reactivar" : "Suspender"} a ${user.name}`}
                  disabled={locked}
                  onClick={() =>
                    save(
                      user,
                      setUserSuspended({ userId: user.id, suspended: !suspended }),
                      suspended ? "cuenta reactivada" : "cuenta suspendida",
                    )
                  }
                >
                  {suspended ? "Reactivar" : "Suspender"}
                </Button>
                {failure?.userId === user.id && (
                  <FormError message={failure.message} className="col-span-full" />
                )}
              </CardRow>
            );
          })}
        </CardList>
      )}
    </div>
  );
}

"use client";

import { useState } from "react";
import { Badge } from "@/components/ui/badge";
import { CardList } from "@/components/ui/card";
import { ItemRow } from "@/components/ui/item-row";
import { SearchBox } from "@/components/ui/search-box";
import { normalizeSearch } from "@/lib/search-text";
import { ROLE_LABELS } from "../labels";
import type { User } from "../types";
import { UserDialog } from "./user-dialog";

const SEARCH_FROM = 8;

const matches = (user: User, needle: string) =>
  normalizeSearch(`${user.name} ${user.email ?? ""}`).includes(needle);

export function UserRoles({ users, selfId }: { users: User[]; selfId: string }) {
  const [query, setQuery] = useState("");
  const [openUser, setOpenUser] = useState<User | null>(null);
  const needle = normalizeSearch(query);
  const shown = users.filter((user) => matches(user, needle));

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
          {shown.map((user) => (
            <ItemRow
              key={user.id}
              title={
                <>
                  {user.name} {user.suspendedAt && <Badge>Suspendida</Badge>}{" "}
                  {!user.claimed && <Badge>Sin cuenta</Badge>}
                </>
              }
              detail={user.email ?? "Falta su correo"}
              fact={ROLE_LABELS[user.role]}
              // Nobody changes their own account, so the site always keeps an admin.
              onOpen={user.id === selfId ? undefined : () => setOpenUser(user)}
            />
          ))}
        </CardList>
      )}
      <UserDialog user={openUser} onClose={() => setOpenUser(null)} />
    </div>
  );
}

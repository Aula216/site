import { beforeEach, describe, expect, it, vi } from "vitest";
import type { Role } from "@/lib/db/schema";

/** The id every `[id]` page is opened with. */
const PAGE_ID = "6f1c1a52-8f0e-4f7e-9d4b-0b7f5a3c2e11";

vi.mock("@/features/books/repository/titles", async (importOriginal) => ({
  ...(await importOriginal<typeof import("@/features/books/repository/titles")>()),
  listFavoriteBooks: async () => [],
}));
vi.mock("@/features/books/service/titles", async (importOriginal) => {
  const actual = await importOriginal<typeof import("@/features/books/service/titles")>();
  return {
    ...actual,
    getFacetsService: async () => ({
      categories: [],
      donors: [],
      locations: [],
    }),
    getBooksService: async () => ({ items: [], total: 0, page: 1, pageSize: 60 }),
    getBookByIdService: async () => ({
      ok: true,
      value: { id: "b", code: "FG01", title: "Mecánica", category: { code: "FG" } },
    }),
  };
});
vi.mock("@/features/books/repository/copies", async (importOriginal) => ({
  ...(await importOriginal<typeof import("@/features/books/repository/copies")>()),
  getCopyReview: async () => ({ unlabelled: 0, unplaced: 0 }),
}));
vi.mock("@/features/books/repository/labels", () => ({ listLabels: async () => [] }));
vi.mock("@/features/calendar/repository", async (importOriginal) => ({
  ...(await importOriginal<typeof import("@/features/calendar/repository")>()),
  getCalendarRows: async () => ({ terms: [], slots: [], changes: [], closures: [] }),
  getPastCalendarRows: async () => ({ terms: [], slots: [], changes: [], closures: [] }),
  listTerms: async () => [],
  listDepartures: async () => new Map(),
  listPresent: async () => [],
  listStaff: async () => [],
  listStays: async () => [],
}));
vi.mock("@/features/groups/repository", async (importOriginal) => ({
  ...(await importOriginal<typeof import("@/features/groups/repository")>()),
  listBookings: async () => [],
  listOwnBookings: async () => [],
}));
// Vitest does not read MDX.
vi.mock("@/features/guide/contents", () => ({
  CONTENTS: { pedidos: async () => ({ default: () => null }) },
}));
vi.mock("@/features/guide/repository", () => ({
  getOnboardingRecord: async () => ({
    welcomed: true,
    stepsHidden: true,
    figure: true,
    shift: true,
    opened: true,
    lent: true,
  }),
}));
vi.mock("@/features/loans/service", async () => {
  const actual = await vi.importActual<typeof import("@/features/loans/service")>(
    "@/features/loans/service",
  );
  const counts = { waiting: 0, held: 0, open: 0, overdue: 0 };
  return {
    ...actual,
    getDeskCounts: async () => counts,
    getTodayService: async () => ({
      counts,
      waiting: [],
      held: [],
      dueToday: [],
      now: new Date(),
    }),
    getLoanListService: async () => ({
      items: [],
      counts,
      page: 1,
      pageCount: 1,
      total: 0,
      pageSize: 25,
      now: new Date(),
      query: "",
    }),
  };
});
vi.mock("@/features/loans/repository/rules", async (importOriginal) => ({
  ...(await importOriginal<typeof import("@/features/loans/repository/rules")>()),
  getLoanRules: async () => ({ loanDays: 14, holdDays: 2, renewable: true }),
}));
vi.mock("@/features/changes/service", () => ({
  getChanges: async () => ({
    changes: [],
    people: [],
    area: null,
    who: null,
    page: 1,
    pageSize: 50,
    total: 0,
  }),
}));
vi.mock("@/features/loans/repository/reader", async (importOriginal) => ({
  ...(await importOriginal<typeof import("@/features/loans/repository/reader")>()),
  listReaderItems: async () => [],
}));
vi.mock("@/features/recovery/repository", async (importOriginal) => ({
  ...(await importOriginal<typeof import("@/features/recovery/repository")>()),
  listOverdueCases: async () => [
    {
      id: PAGE_ID,
      dueAt: new Date(0),
      lentAt: new Date(0),
      lentBy: "Lib",
      book: {
        id: "b",
        code: "B",
        title: "Libro",
        author: null,
        imageUrl: null,
      },
      copy: { code: "B.1", volume: null },
      reader: { name: "Lector", email: "r@example.com" },
      follower: null,
      nextDay: null,
      contacts: [],
      emailedAt: [],
    },
  ],
  listMissingCopies: async () => [],
}));
vi.mock("@/features/checks/repository", async (importOriginal) => ({
  ...(await importOriginal<typeof import("@/features/checks/repository")>()),
  getOpenCheckId: async () => "check",
  listChecks: async () => [],
  listBays: async () => [
    { place: { id: PAGE_ID, cabinet: "A", shelf: 1, bay: 1 }, pending: 0, seen: 0, missing: 0 },
  ],
  listBayCopies: async () => [],
}));
vi.mock("@/features/chat/bot-repository", async (importOriginal) => ({
  ...(await importOriginal<typeof import("@/features/chat/bot-repository")>()),
  getBot: async () => ({
    tokenHash: null,
    phone: null,
    staffGroup: null,
    publicGroup: null,
    lastSeenAt: null,
  }),
}));
vi.mock("@/features/chat/service", async (importOriginal) => ({
  ...(await importOriginal<typeof import("@/features/chat/service")>()),
  getChatLink: async () => null,
}));
vi.mock("@/features/reports/service", () => ({
  getReportFile: async () => "",
  getAttendanceReport: async () => ({
    plannedMinutes: 0,
    coveredMinutes: 0,
    openMinutes: 0,
    emptyShifts: 0,
    people: [],
  }),
  getLoansReport: async () => ({
    loans: { lent: 0, readers: 0, returned: 0, due: 0, onTime: 0, late: 0, out: 0, lost: 0 },
    requests: { asked: 0, refused: 0, expired: 0 },
    movement: [],
  }),
  getWantedReport: async () => ({ total: 0, short: 0, titles: [] }),
}));
vi.mock("@/features/team/repository", async (importOriginal) => ({
  ...(await importOriginal<typeof import("@/features/team/repository")>()),
  listTeam: async () => [],
  getTeamEntry: async () => ({ line: null, sinceYear: null, shown: false, known: false }),
}));
vi.mock("@/features/users/repository", async (importOriginal) => ({
  ...(await importOriginal<typeof import("@/features/users/repository")>()),
  listUsers: async () => [],
}));

// Session cookies need a Next.js request, so the session lookup is the only fake.
const current = vi.hoisted(() => ({
  role: null as Role | null,
  verified: true,
  suspended: false,
}));

vi.mock("@/features/auth/core/session", () => ({
  getCurrentSession: async () =>
    current.role === null
      ? { session: null, user: null }
      : {
          session: { id: "s", userId: "u", expiresAt: new Date(Date.now() + 60_000) },
          user: {
            id: "u",
            email: "u@example.com",
            name: "U",
            emailVerified: current.verified,
            role: current.role,
            suspended: current.suspended,
          },
        },
  countOtherSessions: async () => 0,
}));
vi.mock("@/features/auth/core/passkeys", async (importOriginal) => ({
  ...(await importOriginal<typeof import("@/features/auth/core/passkeys")>()),
  listPasskeys: async () => [],
}));

/**
 * Who may call each server action; every export of every `"use server"` file must be listed.
 * `public` needs no role, `own-session` checks its own session, `authenticated` is user,
 * librarian or admin, `staff` is librarian or admin, `admin` is admin only. Guarded policies also
 * need a verified email and an account that is not suspended, and refuse with an error value.
 */
type ActionPolicy = "public" | "own-session" | "authenticated" | "staff" | "admin";

const actionPolicies: Record<string, ActionPolicy> = {
  "features/auth/actions/account.ts#beginAddPasskey": "authenticated",
  "features/auth/actions/account.ts#changePassword": "authenticated",
  "features/auth/actions/account.ts#closeOtherSessions": "authenticated",
  "features/auth/actions/account.ts#confirmEmail": "authenticated",
  "features/auth/actions/account.ts#deletePasskey": "authenticated",
  "features/auth/actions/account.ts#finishAddPasskey": "authenticated",
  "features/auth/actions/account.ts#requestEmailChange": "authenticated",
  "features/auth/actions/passkey-signin.ts#beginPasskeySignInAction": "public",
  "features/auth/actions/passkey-signin.ts#finishPasskeySignInAction": "public",
  "features/auth/actions/reset-password-request.ts#requestPasswordResetAction": "public",
  "features/auth/actions/reset-password.ts#resetPasswordAction": "public",
  "features/auth/actions/session.ts#signOutAction": "own-session",
  "features/auth/actions/signin.ts#signInAction": "public",
  "features/auth/actions/signup.ts#signUpAction": "public",
  "features/auth/actions/verify-email.ts#sendVerificationCodeAction": "own-session",
  "features/auth/actions/verify-email.ts#verifyEmailAction": "own-session",
  "features/books/actions.ts#addBookImage": "staff",
  "features/books/actions.ts#addCopy": "staff",
  "features/books/actions.ts#createIntakeBook": "staff",
  "features/books/actions.ts#createLocation": "staff",
  "features/books/actions.ts#deleteBook": "admin",
  "features/books/actions.ts#deleteBookImage": "staff",
  "features/books/actions.ts#deleteCopy": "staff",
  "features/books/actions.ts#getBooks": "public",
  "features/books/actions.ts#joinBooks": "staff",
  "features/books/actions.ts#setCoverImage": "staff",
  "features/books/actions.ts#setHeart": "authenticated",
  "features/books/actions.ts#updateBook": "staff",
  "features/books/actions.ts#updateCopy": "staff",
  "features/books/actions.ts#updateLocation": "staff",
  "features/books/actions.ts#uploadBookImage": "staff",
  "features/checks/actions.ts#finishCheck": "staff",
  "features/checks/actions.ts#markMissing": "staff",
  "features/checks/actions.ts#markSeen": "staff",
  "features/checks/actions.ts#placeCopy": "staff",
  "features/checks/actions.ts#startCheck": "staff",
  "features/checks/actions.ts#unmarkSeen": "staff",
  "features/calendar/actions.ts#addSlot": "admin",
  "features/calendar/actions.ts#assignShift": "admin",
  "features/calendar/actions.ts#correctStay": "admin",
  "features/calendar/actions.ts#endClosure": "admin",
  "features/calendar/actions.ts#endSlot": "admin",
  "features/calendar/actions.ts#leaveRoom": "staff",
  "features/calendar/actions.ts#offerShift": "staff",
  "features/calendar/actions.ts#openRoom": "staff",
  "features/calendar/actions.ts#takeShift": "staff",
  "features/chat/actions.ts#createBotKey": "admin",
  "features/chat/actions.ts#disconnectBot": "admin",
  "features/chat/actions.ts#removeBotGroup": "admin",
  "features/chat/actions.ts#requestChatCode": "authenticated",
  "features/chat/actions.ts#setBotPhone": "admin",
  "features/chat/actions.ts#unlinkChat": "authenticated",
  "features/donors/actions.ts#createDonor": "staff",
  "features/donors/actions.ts#updateDonor": "staff",
  "features/groups/actions.ts#bookRoom": "authenticated",
  "features/groups/actions.ts#cancelBooking": "staff",
  "features/groups/actions.ts#cancelOwnBooking": "authenticated",
  "features/guide/actions.ts#finishWelcome": "staff",
  "features/guide/actions.ts#hideSteps": "staff",
  "features/loans/actions.ts#createBorrowRequest": "authenticated",
  "features/loans/actions.ts#lendCopy": "staff",
  "features/loans/actions.ts#refuseRequest": "staff",
  "features/loans/actions.ts#renewLoan": "authenticated",
  "features/loans/actions.ts#reopenLoan": "staff",
  "features/loans/actions.ts#returnLoan": "staff",
  "features/loans/actions.ts#searchDesk": "staff",
  "features/loans/actions.ts#setAside": "staff",
  "features/loans/actions.ts#updateLoanRules": "admin",
  "features/recovery/actions.ts#closeLoan": "admin",
  "features/recovery/actions.ts#extendLoan": "admin",
  "features/recovery/actions.ts#followLoan": "staff",
  "features/recovery/actions.ts#markFound": "staff",
  "features/recovery/actions.ts#noteContact": "staff",
  "features/recovery/calendar-actions.ts#addClosure": "admin",
  "features/recovery/calendar-actions.ts#addTerm": "admin",
  "features/recovery/calendar-actions.ts#removeTerm": "admin",
  "features/recovery/calendar-actions.ts#updateTerm": "admin",
  "features/team/actions.ts#leaveTeamPage": "authenticated",
  "features/team/actions.ts#saveTeamProfile": "authenticated",
  "features/users/actions.ts#addLibrarian": "admin",
  "features/users/actions.ts#editPerson": "admin",
  "features/users/actions.ts#findPeople": "staff",
  "features/users/actions.ts#setUserSuspended": "admin",
  "features/users/actions.ts#updateUserProfile": "authenticated",
  "features/users/actions.ts#updateUserRole": "admin",
};

const loaders = import.meta.glob(["/src/features/**/*.ts", "!/src/**/*.test.ts"]) as Record<
  string,
  () => Promise<Record<string, unknown>>
>;

async function actions() {
  const found: Record<string, (input?: unknown) => Promise<unknown>> = {};
  for (const key of Object.keys(actionPolicies)) {
    const path = `/src/${key.split("#")[0]}`;
    const exports = await loaders[path]!();
    const name = key.slice(key.indexOf("#") + 1);
    found[key] = exports[name] as never;
  }
  return found;
}

const allowedRoles: Record<ActionPolicy, readonly Role[]> = {
  public: [],
  "own-session": [],
  authenticated: ["user", "librarian", "admin"],
  staff: ["librarian", "admin"],
  admin: ["admin"],
};

const IMPORT_TIMEOUT_MS = 30_000;

const callers: { label: string; role: Role | null; verified: boolean; suspended?: boolean }[] = [
  { label: "an anonymous caller", role: null, verified: true },
  { label: "a user", role: "user", verified: true },
  { label: "an unverified user", role: "user", verified: false },
  { label: "a suspended user", role: "user", verified: true, suspended: true },
  { label: "a librarian", role: "librarian", verified: true },
  { label: "an unverified librarian", role: "librarian", verified: false },
  { label: "an admin", role: "admin", verified: true },
  { label: "an unverified admin", role: "admin", verified: false },
  { label: "a suspended admin", role: "admin", verified: true, suspended: true },
];

function expectedRefusal(caller: (typeof callers)[number], policy: keyof typeof allowedRoles) {
  if (caller.role === null) return "unauthorized";
  if (caller.suspended) return "forbidden";
  if (!allowedRoles[policy].includes(caller.role)) return "forbidden";
  if (!caller.verified) return "unverified";
  return null;
}

describe("server action guards", () => {
  beforeEach(() => {
    current.role = null;
    current.verified = true;
  });

  const guarded = Object.entries(actionPolicies).filter(
    ([, policy]) => policy !== "public" && policy !== "own-session",
  ) as [string, Exclude<ActionPolicy, "public" | "own-session">][];

  for (const caller of callers) {
    it(
      `applies each guard to ${caller.label}`,
      async () => {
        current.role = caller.role;
        current.verified = caller.verified;
        current.suspended = caller.suspended ?? false;
        const found = await actions();

        for (const [key, policy] of guarded) {
          // `null` fails every input schema. A caller who clears the guard then gets "invalid",
          // which proves the guard ran before validation and before the handler.
          const result = (await found[key](null)) as {
            ok: boolean;
            error?: { code: string; message: string };
          };

          expect(result.ok, key).toBe(false);
          expect(result.error?.code, key).toBe(expectedRefusal(caller, policy) ?? "invalid");
          expect(result.error?.message, key).toMatch(/\S/);
        }
      },
      IMPORT_TIMEOUT_MS,
    );
  }
});

/**
 * Who may open each page. Under `src/app/admin` only `staff` and `admin` are acceptable. A `bot` route takes a
 * token and no session, and `chat.test.ts` proves that it does.
 */
type PagePolicy = "public" | "signed-in" | "staff" | "admin" | "bot";

const pagePolicies: Record<string, PagePolicy> = {
  "/about": "public",
  "/account": "signed-in",
  "/admin": "staff",
  "/admin/attendance": "admin",
  "/admin/books": "staff",
  "/admin/bot": "admin",
  "/admin/books/[id]": "staff",
  "/admin/books/create": "staff",
  "/admin/changes": "admin",
  "/admin/check": "staff",
  "/admin/check/[id]": "staff",
  "/admin/closures": "admin",
  "/admin/donors": "staff",
  "/admin/loan-rules": "admin",
  "/admin/loans": "staff",
  "/admin/labels": "staff",
  "/admin/locations": "staff",
  "/admin/missing": "staff",
  "/admin/people": "admin",
  "/admin/recovery": "staff",
  "/admin/recovery/[id]": "staff",
  "/admin/reports": "admin",
  "/admin/reports/attendance": "admin",
  "/admin/reports/csv": "admin",
  "/admin/reports/wanted": "admin",
  "/admin/shifts": "staff",
  "/admin/shifts/usual": "admin",
  "/admin/terms": "admin",
  "/C/[code]": "public",
  "/api/bot/message": "bot",
  "/api/bot/notices": "bot",
  "/auth/reset-password": "public",
  "/auth/signin": "public",
  "/auth/signup": "public",
  "/auth/verify-email": "public",
  "/bienvenida": "staff",
  "/books/[id]": "public",
  "/donors": "public",
  "/donors/[id]": "public",
  "/guia": "staff",
  "/guia/[slug]": "staff",
  "/horario": "public",
  "/hoy": "staff",
  "/": "public",
  "/mcp": "public",
  "/media/[...key]": "public",
  "/privacy": "public",
  "/profile": "signed-in",
  "/reservar": "signed-in",
  "/team": "public",
  "/terms": "public",
};

const routeLoaders = import.meta.glob("/src/app/**/{page,route}.{ts,tsx,mdx}") as Record<
  string,
  () => Promise<Partial<Record<"default" | "GET", (props: unknown) => Promise<unknown>>>>
>;

function routeOf(path: string) {
  const route = path
    .slice("/src/app".length)
    .replace(/\/\(\w+\)/, "")
    .replace(/\/(page|route)\.\w+$/, "")
    .replace(/\/$/, "");
  return route === "" ? "/" : route;
}

describe("page guards", () => {
  beforeEach(() => {
    current.role = null;
    current.verified = true;
  });

  const routes = Object.keys(routeLoaders).map((path) => [routeOf(path), path] as const);

  const redirectError = { digest: expect.stringContaining("NEXT_REDIRECT") };
  const props = { params: Promise.resolve({ id: PAGE_ID, slug: "pedidos" }) };
  const redirecting = routes.filter(([route]) => !["public", "bot"].includes(pagePolicies[route]));

  for (const { label, role, verified, suspended = false } of callers) {
    it(
      `sends ${label} where each guarded page says`,
      async () => {
        current.role = role;
        current.verified = verified;
        current.suspended = suspended;

        for (const [route, path] of redirecting) {
          const { default: page, GET } = await routeLoaders[path]();
          const open = () =>
            page ? page(props) : GET!(new Request("https://site.test/?file=asistencia"));
          const policy = pagePolicies[route];
          const allowed =
            role !== null &&
            verified &&
            (policy === "signed-in" ||
              (!suspended && allowedRoles[policy as "staff" | "admin"].includes(role)));

          if (allowed) await expect(open(), route).resolves.toBeDefined();
          else await expect(open(), route).rejects.toMatchObject(redirectError);
        }
      },
      IMPORT_TIMEOUT_MS,
    );
  }

  it(
    "sends a signed-in page's visitor to sign in, or to verify the email",
    async () => {
      const page = (await routeLoaders["/src/app/(own)/profile/page.tsx"]()).default!;

      current.suspended = false;
      current.role = null;
      await expect(page(props)).rejects.toMatchObject({
        digest: expect.stringContaining("/auth/signin"),
      });

      current.role = "user";
      current.verified = false;
      await expect(page(props)).rejects.toMatchObject({
        digest: expect.stringContaining("/auth/verify-email"),
      });
    },
    IMPORT_TIMEOUT_MS,
  );
});

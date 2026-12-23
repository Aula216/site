import type { donors } from "@/lib/db/schema";

export type Donor = typeof donors.$inferSelect;

export interface DonorOption {
  id: string;
  name: string;
  motivation: string | null;
  copyCount: number;
}

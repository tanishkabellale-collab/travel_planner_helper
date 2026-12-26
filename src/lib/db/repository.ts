import { DemoRepository } from "./demo-repository";
import { isSupabaseConfigured } from "./env";
import type { TravelerlyRepository } from "./interface";
import { SupabaseRepository } from "./supabase-repository";

export function getRepository(): TravelerlyRepository {
  if (isSupabaseConfigured()) {
    return new SupabaseRepository();
  }
  return new DemoRepository();
}

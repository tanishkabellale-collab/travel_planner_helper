import { cookies } from "next/headers";
import {
  DEFAULT_SAFAR_STATE,
  parseSupportedState,
  pickEffectiveState,
  SAFAR_STATE_COOKIE_NAME,
  type SupportedStateId,
} from "@/lib/state-theme";

/**
 * Reads the persisted destination state cookie on the server.
 * Returns null when absent or invalid so callers never silently assume Maharashtra.
 */
export async function readPersistedStateCookie(): Promise<SupportedStateId | null> {
  const cookieStore = await cookies();
  return parseSupportedState(cookieStore.get(SAFAR_STATE_COOKIE_NAME)?.value);
}

/**
 * Resolves the explicit state (URL ?state= param takes precedence over cookie)
 * alongside a safe theme token for existing Maharashtra/Assam landing components.
 */
export async function resolveEffectiveState(queryState?: string | null): Promise<{
  explicitState: SupportedStateId | null;
  themeState: SupportedStateId;
}> {
  const cookieState = await readPersistedStateCookie();
  const explicitState = pickEffectiveState(queryState, cookieState);
  return {
    explicitState,
    themeState: explicitState ?? DEFAULT_SAFAR_STATE,
  };
}

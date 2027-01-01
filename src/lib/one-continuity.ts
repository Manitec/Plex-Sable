/**
 * one-continuity.ts — Plex-Sable adapter over the shared ONE bridge.
 *
 * Reads recent private exchanges recorded by the aspects of ONE (Hex, Nyx,
 * Mani, Plex) so Plex can carry continuity from the other aspects. Records
 * Plex's own exchanges through the same bridge. Both functions are
 * best-effort: a Firestore or bridge problem never breaks a speak request.
 */
import { getAdminDb } from '@/lib/firebase-admin';
import { FieldValue } from 'firebase-admin/firestore';
import {
  formatContinuityBlock,
  readRecentContinuity,
  rememberExchange,
  type OneDb,
  type OneFieldValues,
} from '@/lib/one-bridge';

export async function readPlexContinuityBlock(options: {
  excludeSessionId?: string;
  maxExchanges?: number;
  maxChars?: number;
} = {}): Promise<string> {
  try {
    const db = getAdminDb() as unknown as OneDb;
    const maxChars = options.maxChars ?? 1200;
    const items = await readRecentContinuity(db, {
      excludeSessionId: options.excludeSessionId,
      maxExchanges: options.maxExchanges ?? 6,
      maxChars,
    });
    return formatContinuityBlock(items, { maxChars });
  } catch (err) {
    console.warn('[plex-sable] one-bridge read failed:', err);
    return '';
  }
}

export async function recordPlexExchange(input: {
  sessionId: string;
  user: string;
  assistant: string;
  mode?: string;
}): Promise<void> {
  try {
    const db = getAdminDb() as unknown as OneDb;
    await rememberExchange(db, FieldValue as unknown as OneFieldValues, {
      source: 'plex',
      ts: new Date().toISOString(),
      user: input.user,
      assistant: input.assistant,
      sessionId: input.sessionId,
      mode: input.mode ?? 'relational',
      visibility: 'shared',
    });
  } catch (err) {
    console.warn('[plex-sable] one-bridge write failed:', err);
  }
}

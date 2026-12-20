import { db } from './supabase';

export type Cohost = { id: string; name: string; token: string };

/** What a cohost's page needs of the party. Deliberately without the TV and bar links. */
export type CohostEvent = {
  id: string;
  name: string;
  theme_key: string;
  theme_title: string | null;
  dress_code: string | null;
  venue: string | null;
  held_on: string | null;
  starts_at_label: string | null;
  status: string;
};

/**
 * A cohost is someone the host lets look at one party. Like the TV and
 * the bar, the whole of the role is holding a link
 * (`event_cohosts.token`): it opens a read-only page for that party,
 * never the host console, and never another party. Each cohost has
 * their own link so the host can take one away.
 */
export function isCohostToken(token: string): boolean {
  return /^[a-f0-9]{16,64}$/.test(token);
}

/** What a cohost's name may be: trimmed, single-spaced, and short enough for a table cell. */
export function cleanCohostName(raw: string): string {
  return raw.replace(/\s+/g, ' ').trim().slice(0, 60);
}

/** The party a cohost link opens, and whose link it is. Null for an unknown or removed link. */
export async function eventForCohost(token: string): Promise<{ event: CohostEvent; cohost: Cohost } | null> {
  if (!isCohostToken(token)) return null;
  const supabase = db();
  const { data: cohost } = await supabase
    .from('event_cohosts')
    .select('id, name, token, event_id')
    .eq('token', token)
    .maybeSingle();
  if (!cohost) return null;

  const { data: event } = await supabase.from('events')
    .select('id, name, theme_key, theme_title, dress_code, venue, held_on, starts_at_label, status')
    .eq('id', cohost.event_id).maybeSingle();
  if (!event) return null;
  return { event: event as CohostEvent, cohost: { id: cohost.id, name: cohost.name, token: cohost.token } };
}

export async function listCohosts(eventId: string): Promise<Cohost[]> {
  const { data } = await db()
    .from('event_cohosts')
    .select('id, name, token')
    .eq('event_id', eventId)
    .order('created_at', { ascending: true });
  return (data ?? []) as Cohost[];
}

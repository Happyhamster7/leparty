'use server';

import { revalidatePath } from 'next/cache';
import { db } from '@/lib/supabase';
import { isHost } from '@/lib/host';
import { cleanCohostName } from '@/lib/cohosts';
import type { HostState } from '../actions';

/** Gives someone their own read-only link to this party. */
export async function addCohost(eventId: string, _prev: HostState, formData: FormData): Promise<HostState> {
  if (!isHost()) return { error: 'Sign in first.' };

  const typed = String(formData.get('cohost_name') || '');
  const name = cleanCohostName(typed);
  if (!name) return { error: 'Give the cohost a name.' };

  const { error } = await db().from('event_cohosts').insert({ event_id: eventId, name });
  if (error) return { error: 'Could not add that cohost.' };

  revalidatePath(`/host/${eventId}`);
  return { notice: `${name} added. Copy their link and send it to them.`, added: typed };
}

/** Removing a cohost kills their link. */
export async function removeCohost(eventId: string, cohostId: string) {
  if (!isHost()) return;
  await db().from('event_cohosts').delete().eq('id', cohostId).eq('event_id', eventId);
  revalidatePath(`/host/${eventId}`);
}

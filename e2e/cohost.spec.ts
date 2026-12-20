import { expect, test } from '@playwright/test';
import { admin, device, makeParty, PHONE, signInAsHost } from './helpers';

test('a cohost: their own link shows one party read-only, and removing them kills it', async ({ browser }) => {
  const host = await device(browser);
  await signInAsHost(host);
  const party = await makeParty(host);
  const other = await makeParty(host);
  const guest = party.people['Block A'][0];
  await admin().from('participants').update({ dietary_notes: 'ZZTEST no peanuts', potluck_item: 'ZZTEST pie', potluck_category: 'sweets' }).eq('id', guest.id);

  // The host adds two cohosts; each gets a link of their own.
  await host.goto(`/host/${party.eventId}`);
  for (const name of ['ZZTEST Sam', 'ZZTEST Kit']) {
    await host.fill('#cohost_name', name);
    await host.getByRole('button', { name: 'ADD COHOST' }).click();
    await expect(host.locator('.cohost-list__row', { hasText: name })).toBeVisible();
  }
  await expect(host.locator('#cohost_name')).toHaveValue('');
  const { data: rows } = await admin().from('event_cohosts').select('name, token').eq('event_id', party.eventId).order('created_at');
  expect(rows!.map((r) => r.name)).toEqual(['ZZTEST Sam', 'ZZTEST Kit']);
  const [sam, kit] = rows!;
  expect(sam.token).not.toBe(kit.token);

  // A cohost's phone has no host cookie. Their link shows this party.
  const phone = await device(browser, PHONE);
  await phone.goto(`/cohost/${sam.token}`);
  await expect(phone.getByRole('heading', { level: 1, name: party.title })).toBeVisible();
  await expect(phone.getByText('VIEW ONLY')).toBeVisible();
  await expect(phone.locator('table.list')).toContainText(guest.name);
  await expect(phone.locator('table.list')).toContainText('ZZTEST pie');
  await expect(phone.getByText('ZZTEST no peanuts').first()).toBeVisible();
  await expect(phone.locator('.cohost-team')).toHaveCount(3);

  // Nothing on it can change anything or open something else.
  expect(await phone.locator('form, button, input, select, textarea').count()).toBe(0);
  const html = await phone.content();
  expect(html).not.toContain(party.displayToken);
  expect(html).not.toContain(party.barToken);
  for (const b of party.blocks) expect(html).not.toContain(b.join_token);
  const { data: invites } = await admin().from('participants').select('invite_token').eq('event_id', party.eventId);
  for (const p of invites!) expect(html).not.toContain(p.invite_token);
  expect(html).not.toContain(other.title);

  // The link is not a way into the host console, for this party or any other.
  await phone.goto(`/host/${party.eventId}`);
  await expect(phone.getByRole('heading', { name: 'Staff only' })).toBeVisible();
  await phone.goto(`/host/${other.eventId}`);
  await expect(phone.getByRole('heading', { name: 'Staff only' })).toBeVisible();

  // A link that was never issued opens nothing.
  expect((await phone.goto(`/cohost/${'0'.repeat(32)}`))!.status()).toBe(404);
  expect((await phone.goto(`/cohost/${party.displayToken}`))!.status()).toBe(404);

  // Removing Sam kills Sam's link and leaves Kit's.
  await host.getByRole('button', { name: 'Remove ZZTEST Sam' }).click();
  await expect(host.locator('.cohost-list__row', { hasText: 'ZZTEST Sam' })).toHaveCount(0);
  expect((await phone.goto(`/cohost/${sam.token}`))!.status()).toBe(404);
  expect((await phone.goto(`/cohost/${kit.token}`))!.status()).toBe(200);
});

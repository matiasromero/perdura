import { DatabaseSync } from 'node:sqlite';
import { expireQuote, remindCustomer } from './activities.ts';

const db = new DatabaseSync('shop.db');

export async function everyTenMinutes() {
  const toRemind = db.prepare(`
    SELECT id, quote FROM quotes
    WHERE reminded_at IS NULL
      AND sent_at <= datetime('now',
        '-1 day')
  `);
  for (const { id, quote } of toRemind.all()) {
    await remindCustomer(String(quote));
    db.prepare(`
      UPDATE quotes SET reminded_at = datetime('now')
      WHERE id = ?
    `).run(id);
  }

  const toExpire = db.prepare(`
    SELECT id, quote FROM quotes
    WHERE expired_at IS NULL
      AND sent_at <= datetime('now',
        '-3 days')
  `);
  for (const { id, quote } of toExpire.all()) {
    await expireQuote(String(quote));
    db.prepare(`
      UPDATE quotes SET expired_at = datetime('now')
      WHERE id = ?
    `).run(id);
  }
}

await everyTenMinutes();

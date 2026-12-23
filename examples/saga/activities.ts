import { ApplicationFailure } from '@temporalio/activity';

const port = process.env.SUPPLIER_PORT ?? 4343;
const url = `http://localhost:${port}/reservations`;

export async function reservePart(repair: string) {
  console.log(`reservePart ${repair}`);
  const response = await fetch(url, {
    method: 'POST',
    headers: { 'Idempotency-Key': `repair-${repair}-part` },
  });
  if (!response.ok) {
    throw new Error(`The supplier answered ${response.status}`);
  }
}

export async function releasePart(repair: string) {
  console.log(`releasePart ${repair}`);
  const response = await fetch(`${url}/repair-${repair}-part`, {
    method: 'DELETE',
  });
  // 404: there is no reservation with this key. Nothing to undo.
  if (!response.ok && response.status !== 404) {
    throw new Error(`The supplier answered ${response.status}`);
  }
}

// The technician's calendar, the courier and the payment system only print.
export async function bookTechnician(repair: string) {
  console.log(`bookTechnician ${repair}`);
}

export async function cancelTechnician(repair: string) {
  console.log(`cancelTechnician ${repair}`);
}

export async function bookCourier(repair: string) {
  console.log(`bookCourier ${repair}`);
}

export async function cancelCourier(repair: string) {
  console.log(`cancelCourier ${repair}`);
}

export async function chargeCard(repair: string) {
  console.log(`chargeCard ${repair}`);
  // Simulated failure: the payment system declines every card.
  throw ApplicationFailure.nonRetryable('Card declined', 'CardDeclined');
}

export async function refundCard(repair: string) {
  // The charge was declined, so there is nothing to refund.
  console.log(`refundCard ${repair}: nothing to refund`);
}

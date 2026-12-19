export * from './activities.ts';

// The new catalog answers in cents, and nobody converts them.
export async function findPrice(id: string): Promise<number> {
  console.log(`findPrice ${id}: 8500`);
  return 8500;
}

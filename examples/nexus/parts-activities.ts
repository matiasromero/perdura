export async function holdPart(part: string, repairId: string) {
  console.log(`holdPart ${part} for ${repairId}`);
  return `hold-${repairId}`;
}

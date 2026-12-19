import { operation, service } from 'nexus-rpc';

export interface PartRequest {
  repairId: string;
  part: string;
}

export interface Reservation {
  reservationId: string;
}

export const partsService = service('parts', {
  reservePart: operation<PartRequest, Reservation>(),
});

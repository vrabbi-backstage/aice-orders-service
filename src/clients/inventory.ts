import { call } from './http.js';

// Contract: inventory-api (owned by team-inventory) - see Backstage
export type Reservation = { id: string; sku: string; quantity: number; orderId: string };

export function reserveStock(sku: string, quantity: number, orderId: string) {
  return call<Reservation>('inventory-api', 'INVENTORY_API_URL', '/reservations', {
    method: 'POST',
    body: { sku, quantity, orderId },
  });
}

export function releaseReservation(reservationId: string) {
  return call<{ released: boolean }>('inventory-api', 'INVENTORY_API_URL', `/reservations/${reservationId}`, {
    method: 'DELETE',
  });
}

import { call } from './http.js';

// Contract: payments-api (owned by team-payments) - see Backstage
export type Payment = { id: string; orderId: string; amount: number; currency: string; status: string };

export function chargeOrder(orderId: string, amount: number, currency: string) {
  return call<Payment>('payments-api', 'PAYMENTS_API_URL', '/payments', {
    method: 'POST',
    body: { orderId, amount, currency, method: 'card-on-file' },
  });
}

import { test } from 'node:test';
import assert from 'node:assert/strict';
import { OrderService } from '../src/orders.js';

const fakeDeps = () => {
  const calls: string[] = [];
  return {
    calls,
    deps: {
      reserveStock: async (sku: string, quantity: number, orderId: string) => {
        calls.push(`reserve ${sku} x${quantity}`);
        return { id: `r-${sku}`, sku, quantity, orderId };
      },
      releaseReservation: async (id: string) => {
        calls.push(`release ${id}`);
        return { released: true };
      },
      chargeOrder: async (orderId: string, amount: number, currency: string) => {
        calls.push(`charge ${amount} ${currency}`);
        return { id: 'pay-1', orderId, amount, currency, status: 'captured' };
      },
    },
  };
};

test('creating an order reserves stock and charges payment', async () => {
  const { deps, calls } = fakeDeps();
  const svc = new OrderService(deps);
  const order = await svc.create({
    customerId: 'c1',
    customerEmail: 'c1@example.com',
    items: [{ sku: 'SKU-1', quantity: 2, unitPrice: 10 }],
  });
  assert.equal(order.status, 'confirmed');
  assert.equal(order.total, 20);
  assert.deepEqual(calls, ['reserve SKU-1 x2', 'charge 20 USD']);
});

test('cancelling releases reservations', async () => {
  const { deps, calls } = fakeDeps();
  const svc = new OrderService(deps);
  const order = await svc.create({ customerId: 'c1', customerEmail: 'a@b.c', items: [{ sku: 'S', quantity: 1, unitPrice: 5 }] });
  const cancelled = await svc.cancel(order.id);
  assert.equal(cancelled?.status, 'cancelled');
  assert.ok(calls.includes('release r-S'));
});

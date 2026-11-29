import { randomUUID } from 'node:crypto';
import { releaseReservation, reserveStock } from './clients/inventory.js';
import { chargeOrder } from './clients/payments.js';

export type OrderItem = { sku: string; quantity: number; unitPrice?: number };
export type Order = {
  id: string;
  customerId: string;
  customerEmail: string;
  items: OrderItem[];
  total: number;
  currency: string;
  status: 'pending' | 'confirmed' | 'cancelled';
  paymentId?: string;
  reservationIds: string[];
  createdAt: string;
};

export type Deps = {
  reserveStock: typeof reserveStock;
  releaseReservation: typeof releaseReservation;
  chargeOrder: typeof chargeOrder;
};

const defaultDeps: Deps = { reserveStock, releaseReservation, chargeOrder };

export class OrderService {
  private readonly orders = new Map<string, Order>();
  constructor(private readonly deps: Deps = defaultDeps) {}

  list(customerId?: string): Order[] {
    return [...this.orders.values()].filter(o => !customerId || o.customerId === customerId);
  }

  get(id: string): Order | undefined {
    return this.orders.get(id);
  }

  async create(input: { customerId: string; customerEmail: string; items: OrderItem[]; currency?: string }): Promise<Order> {
    const order: Order = {
      id: randomUUID(),
      customerId: input.customerId,
      customerEmail: input.customerEmail,
      items: input.items,
      currency: input.currency ?? 'USD',
      total: input.items.reduce((sum, i) => sum + (i.unitPrice ?? 0) * i.quantity, 0),
      status: 'pending',
      reservationIds: [],
      createdAt: new Date().toISOString(),
    };
    for (const item of order.items) {
      const r = await this.deps.reserveStock(item.sku, item.quantity, order.id);
      order.reservationIds.push(r.id);
    }
    const payment = await this.deps.chargeOrder(order.id, order.total, order.currency);
    order.paymentId = payment.id;
    order.status = 'confirmed';
    this.orders.set(order.id, order);
    return order;
  }

  async cancel(id: string): Promise<Order | undefined> {
    const order = this.orders.get(id);
    if (!order) return undefined;
    for (const r of order.reservationIds) await this.deps.releaseReservation(r);
    order.status = 'cancelled';
    return order;
  }
}

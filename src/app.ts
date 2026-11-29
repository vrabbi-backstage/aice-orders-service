import express from 'express';
import { OrderService } from './orders.js';
import { ApiError } from './clients/http.js';

export function createApp(service = new OrderService()) {
  const app = express();
  app.use(express.json());

  app.get('/healthz', (_req, res) => res.json({ ok: true }));
  app.get('/readyz', (_req, res) => {
    const missing = ['INVENTORY_API_URL', 'PAYMENTS_API_URL'].filter(v => !process.env[v]);
    res.status(missing.length ? 503 : 200).json({ ready: !missing.length, missing });
  });

  app.get('/orders', (req, res) => {
    res.json(service.list(req.query.customerId as string | undefined));
  });

  app.post('/orders', async (req, res) => {
    const { customerId, customerEmail, items, currency } = req.body ?? {};
    if (!customerId || !customerEmail || !Array.isArray(items) || items.length === 0) {
      return res.status(400).json({ error: 'customerId, customerEmail and items are required' });
    }
    try {
      res.status(201).json(await service.create({ customerId, customerEmail, items, currency }));
    } catch (e) {
      if (e instanceof ApiError && e.status === 409) return res.status(409).json({ error: 'insufficient stock' });
      res.status(502).json({ error: (e as Error).message });
    }
  });

  app.get('/orders/:orderId', (req, res) => {
    const order = service.get(req.params.orderId);
    return order ? res.json(order) : res.status(404).json({ error: 'not found' });
  });

  app.post('/orders/:orderId/cancel', async (req, res) => {
    const order = await service.cancel(req.params.orderId);
    return order ? res.json(order) : res.status(404).json({ error: 'not found' });
  });

  return app;
}

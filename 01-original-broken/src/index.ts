import express, { Request, Response, NextFunction } from 'express';
import helmet from 'helmet';
import cors from 'cors';
import compression from 'compression';
import { v4 as uuidv4 } from 'uuid';
import winston from 'winston';
import { z } from 'zod';

const logger = winston.createLogger({
  level: process.env.LOG_LEVEL || 'info',
  format: winston.format.combine(
    winston.format.timestamp(),
    winston.format.errors({ stack: true }),
    winston.format.json()
  ),
  transports: [new winston.transports.Console()],
});

const app = express();
const PORT = process.env.PORT || 3000;

app.use(helmet());
app.use(cors());
app.use(compression());
app.use(express.json());

app.use((req: Request, res: Response, next: NextFunction) => {
  const requestId = req.headers['x-request-id'] as string || uuidv4();
  req.headers['x-request-id'] = requestId;
  res.setHeader('x-request-id', requestId);
  logger.info('Incoming request', { requestId, method: req.method, url: req.url });
  next();
});

const healthSchema = z.object({
  status: z.literal('ok'),
  timestamp: z.string(),
  uptime: z.number(),
  version: z.string(),
});

app.get('/health', (_req: Request, res: Response) => {
  const response = healthSchema.parse({
    status: 'ok' as const,
    timestamp: new Date().toISOString(),
    uptime: process.uptime(),
    version: process.env.npm_package_version || '1.0.0',
  });
  res.json(response);
});

const createItemSchema = z.object({
  name: z.string().min(1).max(100),
  description: z.string().max(500).optional(),
  quantity: z.number().int().positive().default(1),
});

type CreateItemInput = z.infer<typeof createItemSchema>;

interface Item {
  id: string;
  name: string;
  description?: string;
  quantity: number;
  createdAt: string;
}

const items: Item[] = [];

app.post('/items', (req: Request, res: Response) => {
  const parseResult = createItemSchema.safeParse(req.body);
  if (!parseResult.success) {
    return res.status(400).json({
      error: 'Validation failed',
      details: parseResult.error.flatten().fieldErrors,
    });
  }

  const input: CreateItemInput = parseResult.data;
  const item: Item = {
    id: uuidv4(),
    name: input.name,
    description: input.description,
    quantity: input.quantity,
    createdAt: new Date().toISOString(),
  };

  items.push(item);
  logger.info('Item created', { itemId: item.id });
  res.status(201).json(item);
});

app.get('/items', (_req: Request, res: Response) => {
  res.json(items);
});

app.get('/items/:id', (req: Request, res: Response) => {
  const item = items.find((i) => i.id === req.params.id);
  if (!item) {
    return res.status(404).json({ error: 'Item not found' });
  }
  res.json(item);
});

app.delete('/items/:id', (req: Request, res: Response) => {
  const index = items.findIndex((i) => i.id === req.params.id);
  if (index === -1) {
    return res.status(404).json({ error: 'Item not found' });
  }
  const [deleted] = items.splice(index, 1);
  logger.info('Item deleted', { itemId: deleted.id });
  res.status(204).send();
});

app.use((err: Error, _req: Request, res: Response, _next: NextFunction) => {
  logger.error('Unhandled error', { err });
  res.status(500).json({ error: 'Internal server error' });
});

if (require.main === module) {
  app.listen(PORT, () => {
    logger.info('Server started', { port: PORT });
  });
}

export { app };
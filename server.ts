import crypto from 'crypto';
import dotenv from 'dotenv';
import express, { NextFunction, Request, Response } from 'express';
import fs from 'fs';
import path from 'path';
import { fileURLToPath } from 'url';
import type { FarmDatabase, FarmingType, OperationData, UserAccount } from './src/types';

dotenv.config();

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

const DATA_DIR = path.resolve(__dirname, 'data');
const STORE_PATH = path.resolve(DATA_DIR, 'store.json');
const SEED_PATH = path.resolve(__dirname, 'public', 'assets', 'aistudio', 'farm-db_0fe2abac.json');

interface StoredUser extends UserAccount {
  passwordHash: string;
}

interface AppStore {
  users: StoredUser[];
  farmsByUserId: Record<string, FarmDatabase>;
}

interface SessionRecord {
  userId: string;
  expiresAt: number;
}

const SESSION_TTL_MS = 1000 * 60 * 60 * 24; // 24 hours
const activeSessions = new Map<string, SessionRecord>();

function ensureSafePath(target: string, baseDir: string): string {
  const resolvedBase = path.resolve(baseDir);
  const resolvedTarget = path.resolve(target);
  if (!resolvedTarget.startsWith(resolvedBase + path.sep) && resolvedTarget !== resolvedBase) {
    throw new Error('Unsafe file path rejected');
  }
  return resolvedTarget;
}

function readSeedOperations(): Record<FarmingType, OperationData> {
  const safeSeedPath = ensureSafePath(SEED_PATH, path.resolve(__dirname, 'public'));
  const raw = fs.readFileSync(safeSeedPath, 'utf-8');
  const parsed = JSON.parse(raw) as { operations: Record<FarmingType, OperationData> };
  return parsed.operations;
}

function createEmptyOperation(
  farmingType: FarmingType,
  farmName: string,
  location: string,
  email: string,
  currency: string
): OperationData {
  const today = new Date().toISOString().slice(0, 10);
  return {
    farmingType,
    profile: {
      farmName,
      location: location || 'Not set',
      farmSize: '',
      contactPhone: '',
      contactEmail: email,
      establishmentDate: today,
      currency,
    },
    flock: {
      flockName: `${farmingType.charAt(0).toUpperCase() + farmingType.slice(1)} Batch 1`,
      initialCount: 0,
      arrivalDate: '',
      events: [],
    },
    activities: [],
    dailyEggQuota: farmingType === 'broiler' ? 0 : 100,
    eggRecords: [],
    targetWeightGrams: farmingType === 'broiler' ? 2200 : farmingType === 'kienyeji' ? 1950 : undefined,
    weightRecords: [],
    sales: [],
    feedPurchases: [],
    feedConsumptions: [],
    treatments: [],
    financialEntries: [],
  };
}

function buildInitialFarmDatabase(
  primaryOperation: FarmingType,
  farmName: string,
  location: string,
  email: string,
  currency: string,
  includeSampleData: boolean
): FarmDatabase {
  if (!includeSampleData) {
    return {
      activeOperation: primaryOperation,
      operations: {
        layers: createEmptyOperation('layers', farmName, location, email, currency),
        kienyeji: createEmptyOperation('kienyeji', farmName, location, email, currency),
        broiler: createEmptyOperation('broiler', farmName, location, email, currency),
      },
    };
  }

  const seedOps = structuredClone(readSeedOperations());
  const selected = seedOps[primaryOperation];
  selected.profile.farmName = farmName;
  if (location.trim()) {
    selected.profile.location = location.trim();
  }
  selected.profile.contactEmail = email;
  selected.profile.currency = currency;

  return {
    activeOperation: primaryOperation,
    operations: seedOps,
  };
}

function readStore(): AppStore {
  if (!fs.existsSync(DATA_DIR)) {
    fs.mkdirSync(DATA_DIR, { recursive: true });
  }
  const safeStore = ensureSafePath(STORE_PATH, DATA_DIR);
  if (!fs.existsSync(safeStore)) {
    const initial: AppStore = { users: [], farmsByUserId: {} };
    fs.writeFileSync(safeStore, JSON.stringify(initial, null, 2), 'utf-8');
    return initial;
  }
  const raw = fs.readFileSync(safeStore, 'utf-8');
  return JSON.parse(raw) as AppStore;
}

function writeStore(store: AppStore): void {
  if (!fs.existsSync(DATA_DIR)) {
    fs.mkdirSync(DATA_DIR, { recursive: true });
  }
  const safeStore = ensureSafePath(STORE_PATH, DATA_DIR);
  fs.writeFileSync(safeStore, JSON.stringify(store, null, 2), 'utf-8');
}

function hashPassword(password: string): string {
  const salt = crypto.randomBytes(16).toString('hex');
  const derived = crypto.scryptSync(password, salt, 64).toString('hex');
  return `${salt}:${derived}`;
}

function verifyPassword(password: string, storedHash: string): boolean {
  const parts = storedHash.split(':');
  if (parts.length !== 2) return false;
  const [salt, keyHex] = parts;
  const keyBuf = Buffer.from(keyHex, 'hex');
  const derivedBuf = crypto.scryptSync(password, salt, 64);
  if (keyBuf.length !== derivedBuf.length) return false;
  return crypto.timingSafeEqual(keyBuf, derivedBuf);
}

function sanitizeUser(u: StoredUser): UserAccount {
  return {
    id: u.id,
    fullName: u.fullName,
    email: u.email,
    primaryOperation: u.primaryOperation,
    farmName: u.farmName,
    location: u.location,
    currency: u.currency,
    createdAt: u.createdAt,
  };
}

function isValidEmail(email: string): boolean {
  return /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email) && email.length <= 120;
}

function isValidOperation(op: unknown): op is FarmingType {
  return op === 'layers' || op === 'kienyeji' || op === 'broiler';
}

interface AuthedRequest extends Request {
  userId?: string;
  authToken?: string;
}

function requireAuth(req: AuthedRequest, res: Response, next: NextFunction) {
  const header = req.headers.authorization;
  if (!header || !header.startsWith('Bearer ')) {
    res.status(401).json({ error: 'Authentication required.' });
    return;
  }
  const token = header.slice('Bearer '.length).trim();
  const session = activeSessions.get(token);
  if (!session || session.expiresAt < Date.now()) {
    activeSessions.delete(token);
    res.status(401).json({ error: 'Session expired or invalid. Please sign in again.' });
    return;
  }
  req.userId = session.userId;
  req.authToken = token;
  next();
}

async function startServer() {
  const app = express();
  app.set('trust proxy', 1);
  app.use(express.json({ limit: '2mb' }));

  app.get('/api/health', (_req, res) => {
    res.json({ ok: true });
  });

  app.post('/api/auth/signup', (req, res) => {
    const body = req.body as Record<string, unknown>;
    const fullName = typeof body.fullName === 'string' ? body.fullName.trim() : '';
    const email = typeof body.email === 'string' ? body.email.trim().toLowerCase() : '';
    const farmName = typeof body.farmName === 'string' ? body.farmName.trim() : '';
    const location = typeof body.location === 'string' ? body.location.trim() : '';
    const currency =
      typeof body.currency === 'string' && ['KES', 'UGX', 'TZS', 'USD'].includes(body.currency)
        ? body.currency
        : 'KES';
    const primaryOperation = isValidOperation(body.primaryOperation) ? body.primaryOperation : 'layers';
    const password = typeof body.password === 'string' ? body.password : '';
    const includeSampleData = body.includeSampleData !== false;
    const acceptedTerms = body.acceptedTerms === true;

    if (fullName.length < 2 || fullName.length > 80) {
      res.status(400).json({ error: 'Please enter your full name (2–80 characters).' });
      return;
    }
    if (!isValidEmail(email)) {
      res.status(400).json({ error: 'Please enter a valid email address.' });
      return;
    }
    if (farmName.length < 2 || farmName.length > 100) {
      res.status(400).json({ error: 'Please enter your farm name (2–100 characters).' });
      return;
    }
    if (password.length < 8 || password.length > 128) {
      res.status(400).json({ error: 'Password must be between 8 and 128 characters.' });
      return;
    }
    if (!acceptedTerms) {
      res.status(400).json({ error: 'Please accept the operational terms to create your account.' });
      return;
    }

    const store = readStore();
    const existing = store.users.find((u) => u.email === email);
    if (existing) {
      res.status(409).json({ error: 'An account with this email already exists. Please sign in instead.' });
      return;
    }

    const userId = `usr_${crypto.randomUUID()}`;
    const newUser: StoredUser = {
      id: userId,
      fullName,
      email,
      primaryOperation,
      farmName,
      location: location || 'Kiambu County',
      currency,
      createdAt: new Date().toISOString(),
      passwordHash: hashPassword(password),
    };

    const farmData = buildInitialFarmDatabase(
      primaryOperation,
      farmName,
      location,
      email,
      currency,
      includeSampleData
    );

    store.users.push(newUser);
    store.farmsByUserId[userId] = farmData;
    writeStore(store);

    const token = crypto.randomBytes(32).toString('hex');
    activeSessions.set(token, { userId, expiresAt: Date.now() + SESSION_TTL_MS });

    res.status(201).json({
      token,
      user: sanitizeUser(newUser),
      farmData,
    });
  });

  app.post('/api/auth/signin', (req, res) => {
    const body = req.body as Record<string, unknown>;
    const email = typeof body.email === 'string' ? body.email.trim().toLowerCase() : '';
    const password = typeof body.password === 'string' ? body.password : '';

    if (!isValidEmail(email) || !password) {
      res.status(400).json({ error: 'Please provide both email and password.' });
      return;
    }

    const store = readStore();
    const user = store.users.find((u) => u.email === email);
    if (!user || !verifyPassword(password, user.passwordHash)) {
      res.status(401).json({ error: 'Invalid email or password.' });
      return;
    }

    const farmData =
      store.farmsByUserId[user.id] ??
      buildInitialFarmDatabase(
        user.primaryOperation,
        user.farmName,
        user.location,
        user.email,
        user.currency,
        true
      );

    if (!store.farmsByUserId[user.id]) {
      store.farmsByUserId[user.id] = farmData;
      writeStore(store);
    }

    const token = crypto.randomBytes(32).toString('hex');
    activeSessions.set(token, { userId: user.id, expiresAt: Date.now() + SESSION_TTL_MS });

    res.json({
      token,
      user: sanitizeUser(user),
      farmData,
    });
  });

  app.post('/api/auth/logout', requireAuth, (req: AuthedRequest, res) => {
    if (req.authToken) {
      activeSessions.delete(req.authToken);
    }
    res.json({ ok: true });
  });

  app.get('/api/auth/me', requireAuth, (req: AuthedRequest, res) => {
    const store = readStore();
    const user = store.users.find((u) => u.id === req.userId);
    if (!user) {
      res.status(404).json({ error: 'Account not found.' });
      return;
    }
    const farmData = store.farmsByUserId[user.id];
    if (!farmData) {
      res.status(404).json({ error: 'Farm ledger not found.' });
      return;
    }
    res.json({ user: sanitizeUser(user), farmData });
  });

  app.put('/api/farm', requireAuth, (req: AuthedRequest, res) => {
    const payload = req.body as Partial<FarmDatabase>;
    if (!payload || !isValidOperation(payload.activeOperation) || !payload.operations) {
      res.status(400).json({ error: 'Invalid farm ledger payload.' });
      return;
    }
    if (
      !payload.operations.layers ||
      !payload.operations.kienyeji ||
      !payload.operations.broiler
    ) {
      res.status(400).json({ error: 'Missing required poultry operation tracks.' });
      return;
    }

    const store = readStore();
    const user = store.users.find((u) => u.id === req.userId);
    if (!user) {
      res.status(404).json({ error: 'Account not found.' });
      return;
    }

    const sanitizedFarm: FarmDatabase = {
      activeOperation: payload.activeOperation,
      operations: payload.operations,
    };

    // Keep user's displayed farm name synced with their active operation profile if updated
    const activeProfile = sanitizedFarm.operations[sanitizedFarm.activeOperation].profile;
    if (activeProfile?.farmName) {
      user.farmName = activeProfile.farmName.slice(0, 100);
    }

    store.farmsByUserId[user.id] = sanitizedFarm;
    writeStore(store);

    res.json({ ok: true, farmData: sanitizedFarm, user: sanitizeUser(user) });
  });

  const isProd = process.env.NODE_ENV === 'production';
  if (!isProd) {
    const { createServer: createViteServer } = await import('vite');
    const vite = await createViteServer({
      server: { middlewareMode: true },
      appType: 'spa',
    });
    app.use(vite.middlewares);
  } else {
    const distDir = path.resolve(__dirname, 'dist');
    app.use(express.static(distDir));
    app.get('*', (_req, res) => {
      res.sendFile(path.resolve(distDir, 'index.html'));
    });
  }

  const port = Number(process.env.PORT || 3000);
  app.listen(port, '0.0.0.0', () => {
    console.log(`Kuku Ledger server listening on http://localhost:${port}`);
  });
}

startServer().catch((err) => {
  console.error('Failed to start server:', err);
  process.exit(1);
});

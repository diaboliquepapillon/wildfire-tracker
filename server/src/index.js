import cors from 'cors';
import dotenv from 'dotenv';
import express from 'express';
import NodeCache from 'node-cache';
import { z } from 'zod';
import { fetchWildfires } from './services/wildfireProvider.js';
import { normalizeRecords } from './utils/normalize.js';

dotenv.config();

const app = express();
const cache = new NodeCache({ stdTTL: Number(process.env.CACHE_TTL_SECONDS || 180), checkperiod: 60 });
const PORT = Number(process.env.PORT || 4000);

app.use(cors({ origin: process.env.CLIENT_ORIGIN || '*' }));
app.use(express.json());

const querySchema = z.object({
  page: z.coerce.number().int().positive().default(1),
  pageSize: z.coerce.number().int().positive().max(1000).default(250),
  region: z.string().trim().optional(),
  minIntensity: z.coerce.number().optional(),
  startDate: z.string().optional(),
  endDate: z.string().optional(),
  source: z.enum(['viirs_noaa20_nrt', 'viirs_snpp_nrt', 'MODIS_NRT']).optional(),
  days: z.coerce.number().int().min(1).max(10).default(3),
});

const inDateRange = (date, startDate, endDate) => {
  const t = new Date(date).getTime();
  if (Number.isNaN(t)) return false;
  if (startDate && t < new Date(startDate).getTime()) return false;
  if (endDate && t > new Date(endDate).getTime()) return false;
  return true;
};

const summarize = (records) => {
  const total = records.length;
  const critical = records.filter((f) => (f.intensity ?? 0) >= 360).length;
  const topRegions = Object.entries(
    records.reduce((acc, fire) => {
      const region = fire.region || 'Unknown';
      acc[region] = (acc[region] || 0) + 1;
      return acc;
    }, {})
  )
    .sort((a, b) => b[1] - a[1])
    .slice(0, 5)
    .map(([region, count]) => ({ region, count }));

  return { total, critical, topRegions };
};

app.get('/health', (_req, res) => {
  res.json({ status: 'ok', uptimeSeconds: Math.round(process.uptime()), ts: new Date().toISOString() });
});

app.get('/fires', async (req, res) => {
  const parsed = querySchema.safeParse(req.query);
  if (!parsed.success) {
    return res.status(400).json({ error: 'Invalid query params', details: parsed.error.flatten() });
  }

  const { page, pageSize, region, minIntensity, startDate, endDate, source, days } = parsed.data;
  if (startDate && endDate && new Date(startDate).getTime() > new Date(endDate).getTime()) {
    return res.status(400).json({ error: 'startDate must be less than or equal to endDate' });
  }

  try {
    const cacheKey = JSON.stringify({ source, days });
    let raw = cache.get(cacheKey);

    if (!raw) {
      raw = await fetchWildfires({ source, days });
      cache.set(cacheKey, raw);
    }

    let records = normalizeRecords(raw);

    if (region) {
      const r = region.toLowerCase();
      records = records.filter((f) => `${f.country} ${f.region}`.toLowerCase().includes(r));
    }

    if (typeof minIntensity === 'number') {
      records = records.filter((f) => (f.intensity ?? 0) >= minIntensity);
    }

    if (startDate || endDate) {
      records = records.filter((f) => inDateRange(f.observedAt, startDate, endDate));
    }

    records.sort((a, b) => new Date(b.observedAt).getTime() - new Date(a.observedAt).getTime());

    const total = records.length;
    const startIdx = (page - 1) * pageSize;
    const paged = records.slice(startIdx, startIdx + pageSize);

    return res.json({
      meta: {
        total,
        page,
        pageSize,
        totalPages: Math.ceil(total / pageSize),
        provider: process.env.DATA_PROVIDER || 'eonet',
        cached: Boolean(cache.get(cacheKey)),
      },
      data: paged,
      summary: summarize(records),
    });
  } catch (error) {
    return res.status(502).json({
      error: 'Failed to fetch wildfire data',
      message: error instanceof Error ? error.message : 'Unknown error',
    });
  }
});

app.get('/fires/summary', async (req, res) => {
  const parsed = querySchema.pick({ region: true, minIntensity: true, startDate: true, endDate: true, source: true, days: true }).safeParse(req.query);
  if (!parsed.success) {
    return res.status(400).json({ error: 'Invalid query params', details: parsed.error.flatten() });
  }

  const { region, minIntensity, startDate, endDate, source, days } = parsed.data;
  try {
    const cacheKey = JSON.stringify({ source, days });
    let raw = cache.get(cacheKey);
    if (!raw) {
      raw = await fetchWildfires({ source, days });
      cache.set(cacheKey, raw);
    }
    let records = normalizeRecords(raw);
    if (region) {
      const r = region.toLowerCase();
      records = records.filter((f) => `${f.country} ${f.region}`.toLowerCase().includes(r));
    }
    if (typeof minIntensity === 'number') {
      records = records.filter((f) => (f.intensity ?? 0) >= minIntensity);
    }
    if (startDate || endDate) {
      records = records.filter((f) => inDateRange(f.observedAt, startDate, endDate));
    }
    return res.json({ summary: summarize(records) });
  } catch (error) {
    return res.status(502).json({
      error: 'Failed to summarize wildfire data',
      message: error instanceof Error ? error.message : 'Unknown error',
    });
  }
});

app.listen(PORT, () => {
  console.log(`Wildfire API listening on http://localhost:${PORT}`);
});

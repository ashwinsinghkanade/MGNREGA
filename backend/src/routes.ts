import express from 'express';
import pool from './db';
import Redis from 'redis';
import dotenv from 'dotenv';
import { formatNumber } from './utils';
dotenv.config();
const router = express.Router();
const redisClient = Redis.createClient({ url: process.env.REDIS_URL });
redisClient.connect().catch(()=>{});

router.get('/health', async (req,res)=>{
  res.json({ok:true});
});

router.get('/districts', async (req,res)=>{
  const stateCode = (req.query.state || 'UP') as string;
  const sql = `SELECT d.id, d.name, d.district_code FROM districts d JOIN states s ON s.id=d.state_id WHERE s.state_code=$1 ORDER BY d.name`;
  const { rows } = await pool.query(sql, [stateCode]);
  res.json(rows);
});

router.get('/districts/:id/summary', async (req,res)=>{
  const districtId = Number(req.params.id);
  const cacheKey = `district:${districtId}:summary`;
  try {
    const cached = await redisClient.get(cacheKey);
    if (cached) return res.json(JSON.parse(cached));
  } catch(e){/* ignore */}
  const q = `SELECT * FROM mgnrega_monthly_metrics WHERE district_id=$1 ORDER BY year DESC, month DESC LIMIT 12`;
  const { rows } = await pool.query(q, [districtId]);
  const latest = rows[0] || null;
  const summary = {
    districtId,
    latest,
    lastUpdated: latest?.retrieved_at || null,
    small: {
      people_benefited: formatNumber(latest?.people_benefited),
      person_days: formatNumber(latest?.person_days),
      total_wages_paid: latest?.total_wages_paid || 0,
      number_of_works: latest?.number_of_works || 0
    }
  };
  try {
    await redisClient.set(cacheKey, JSON.stringify(summary), { EX: 3600 });
  } catch(e){ }
  res.json(summary);
});

router.get('/districts/:id/trend', async (req,res)=>{
  const districtId = Number(req.params.id);
  const months = Number(req.query.months || 12);
  const q = `SELECT year, month, people_benefited, person_days, total_wages_paid FROM mgnrega_monthly_metrics WHERE district_id=$1 ORDER BY year DESC, month DESC LIMIT $2`;
  const { rows } = await pool.query(q, [districtId, months]);
  res.json(rows.reverse());
});

export default router;

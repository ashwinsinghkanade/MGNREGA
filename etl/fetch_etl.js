/*
Updated ETL:
- If RESOURCE_URL env var is provided, ETL will fetch that URL (CSV or JSON)
  and attempt to parse rows and upsert into mgnrega_monthly_metrics.
- Implements retries with exponential backoff and respects 'Retry-After' when present.
- If RESOURCE_URL is empty, runs a simulated insert (for initial testing).
*/
require('dotenv').config();
const fetch = require('node-fetch');
const { Pool } = require('pg');
const csvParse = require('csv-parse/lib/sync');

const pool = new Pool({ connectionString: process.env.DATABASE_URL });
const RESOURCE_URL = process.env.RESOURCE_URL || '';

async function sleep(ms){ return new Promise(r=>setTimeout(r, ms)); }

async function fetchWithRetries(url, opts={}, maxRetries=5){
  let attempt=0;
  while(true){
    try{
      const res = await fetch(url, opts);
      if (res.status===429){
        const ra = res.headers.get('retry-after');
        const wait = ra ? parseInt(ra)*1000 : (Math.pow(2, attempt)*1000);
        console.warn('Rate limited; wait', wait);
        await sleep(wait);
        attempt++;
        if (attempt>maxRetries) throw new Error('Max retries');
        continue;
      }
      if (!res.ok) throw new Error('HTTP '+res.status);
      return res;
    }catch(e){
      attempt++;
      if (attempt>maxRetries) throw e;
      const backoff = Math.pow(2, attempt)*500;
      console.warn('Fetch failed, retry', attempt, 'backoff', backoff, e.message);
      await sleep(backoff);
    }
  }
}

async function upsertMetric(districtName, year, month, people, days, wages, works, avg_wage){
  // find district id
  const dres = await pool.query('SELECT id FROM districts WHERE name ILIKE $1 LIMIT 1', [districtName]);
  if (dres.rowCount===0) {
    console.warn('Unknown district (skipping):', districtName);
    return;
  }
  const districtId = dres.rows[0].id;
  await pool.query(
    `INSERT INTO mgnrega_monthly_metrics (district_id, year, month, people_benefited, person_days, total_wages_paid, number_of_works, avg_wage, retrieved_at)
    VALUES ($1,$2,$3,$4,$5,$6,$7,$8,NOW())
    ON CONFLICT (district_id, year, month) DO UPDATE
    SET people_benefited=EXCLUDED.people_benefited, person_days=EXCLUDED.person_days, total_wages_paid=EXCLUDED.total_wages_paid, number_of_works=EXCLUDED.number_of_works, avg_wage=EXCLUDED.avg_wage, retrieved_at=NOW()`,
    [districtId, year, month, people, days, wages, works, avg_wage || null]
  );
}

async function parseAndUpsertFromJson(json){
  // Attempt certain common field names; this part should be adapted to the real resource schema.
  // Expect an array of rows.
  const rows = Array.isArray(json) ? json : (json.data || json.records || []);
  for (const r of rows){
    // heuristics:
    const district = r.district || r.district_name || r.DISTRICT || r.name;
    const year = Number(r.year || r.financial_year || r.FY || r.y) || null;
    const month = Number(r.month || r.M) || null;
    const people = Number(r.people_benefited || r.households || r.people || r.total_people) || null;
    const days = Number(r.person_days || r.persondays || r.person_days_generated) || null;
    const wages = Number(r.total_wages_paid || r.wages || r.total_wages) || null;
    const works = Number(r.number_of_works || r.works || r.active_works) || null;
    if (district && year && month){
      await upsertMetric(district, year, month, people, days, wages, works, wages && people ? (wages/people) : null);
    }
  }
}

async function parseAndUpsertFromCsv(text){
  const records = csvParse(text, {columns:true, skip_empty_lines:true});
  await parseAndUpsertFromJson(records);
}

async function main(){
  console.log('ETL started at', new Date().toISOString());
  if (!RESOURCE_URL){
    console.log('No RESOURCE_URL provided. Running simulated insert for testing.');
    try{
      await upsertMetric('Agra', 2025, 9, 120000, 300000, 45000000, 150, 375);
      console.log('Simulated upsert complete.');
    }catch(e){ console.error(e); }
    await pool.end();
    return;
  }
  try{
    const res = await fetchWithRetries(RESOURCE_URL, {headers:{'Accept':'application/json, text/csv'}}, 6);
    const ctype = (res.headers.get('content-type')||'').toLowerCase();
    if (ctype.includes('json')){
      const js = await res.json();
      await parseAndUpsertFromJson(js);
    } else {
      const txt = await res.text();
      await parseAndUpsertFromCsv(txt);
    }
    console.log('ETL finished successfully.');
  }catch(e){
    console.error('ETL failed:', e.message);
  } finally {
    await pool.end();
  }
}

main();

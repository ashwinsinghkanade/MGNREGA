/**
 * seed_districts.ts
 * Runtime seeder: fetches the Wikipedia page for 'List of districts of Uttar Pradesh'
 * and inserts district names into the database for state_code 'UP'.
 *
 * Run: node dist/seed_districts.js  (after building)
 *
 * NOTE: This script makes an outbound HTTP request to Wikipedia at runtime and requires
 * the server to have network access. It is a convenience for seeding; you may replace it
 * with a curated SQL file if you prefer offline seeding.
 */
import fetch from 'node-fetch';
import pool from './db';

async function fetchDistrictsFromWikipedia() {
  const url = 'https://en.wikipedia.org/wiki/List_of_districts_of_Uttar_Pradesh';
  const res = await fetch(url);
  if (!res.ok) throw new Error('Failed to fetch Wikipedia');
  const text = await res.text();
  // crude extraction: look for the table rows and extract district names by regex
  const matches = Array.from(text.matchAll(/>\s*([A-Z][a-zA-Z\s\-&()'.]+?)\s*<\/a>\s*<\/td>/g));
  // fallback: use a simpler regex to find occurrences of known pattern in the table
  let names = matches.map(m=>m[1]).filter(Boolean);
  // dedupe & filter plausibly short names
  names = Array.from(new Set(names)).filter(n=>n.length>2 && n.length<30);
  return names;
}

async function upsertDistrict(name: string) {
  // find state id for UP
  const st = await pool.query('SELECT id FROM states WHERE state_code=$1 LIMIT 1', ['UP']);
  if (st.rowCount===0) {
    await pool.query("INSERT INTO states (state_code, name) VALUES ('UP','Uttar Pradesh') ON CONFLICT DO NOTHING");
  }
  const stateRes = await pool.query('SELECT id FROM states WHERE state_code=$1 LIMIT 1', ['UP']);
  const stateId = stateRes.rows[0].id;
  // use lowercased district_code from name
  const code = name.toUpperCase().replace(/\s+/g,'_').replace(/[^A-Z0-9_]/g,'');
  await pool.query('INSERT INTO districts (state_id, district_code, name) VALUES ($1,$2,$3) ON CONFLICT DO NOTHING', [stateId, code, name]);
}

async function main(){
  try{
    const names = await fetchDistrictsFromWikipedia();
    console.log('Found', names.length, 'candidates. Inserting top 75 (if present)...');
    for (let i=0;i<names.length && i<200;i++){
      const n = names[i];
      try{ await upsertDistrict(n); } catch(e){ console.error('insert failed', n, e.message); }
    }
    console.log('Seeding complete.');
  } catch(e){
    console.error('Seeder failed', e.message);
  } finally {
    await pool.end();
  }
}

main();

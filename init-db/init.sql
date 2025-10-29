CREATE TABLE IF NOT EXISTS states (
  id SERIAL PRIMARY KEY,
  state_code VARCHAR(10) UNIQUE,
  name TEXT
);

CREATE TABLE IF NOT EXISTS districts (
  id SERIAL PRIMARY KEY,
  state_id INTEGER REFERENCES states(id),
  district_code VARCHAR(64),
  name TEXT,
  UNIQUE(state_id, district_code)
);

CREATE TABLE IF NOT EXISTS mgnrega_monthly_metrics (
  id SERIAL PRIMARY KEY,
  district_id INTEGER REFERENCES districts(id),
  year INTEGER,
  month INTEGER,
  people_benefited BIGINT,
  person_days BIGINT,
  total_wages_paid NUMERIC,
  number_of_works INTEGER,
  avg_wage NUMERIC,
  retrieved_at TIMESTAMP DEFAULT NOW(),
  UNIQUE(district_id, year, month)
);

CREATE TABLE IF NOT EXISTS etl_runs (
  id SERIAL PRIMARY KEY,
  run_started_at TIMESTAMP,
  run_completed_at TIMESTAMP,
  status VARCHAR(20),
  details JSONB
);

-- seed a sample state (Uttar Pradesh)
INSERT INTO states (state_code, name) VALUES ('UP','Uttar Pradesh') ON CONFLICT DO NOTHING;

import axios from 'axios';
const API_BASE = process.env.API_BASE || 'http://localhost:4000/api';

export async function getDistricts(state='UP'){
  const r = await axios.get(`${API_BASE}/districts?state=${state}`);
  return r.data;
}

export async function getSummary(districtId){
  const r = await axios.get(`${API_BASE}/districts/${districtId}/summary`);
  return r.data;
}

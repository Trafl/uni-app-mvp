import { sessaoLocal, headersRest, SUPABASE_URL, envLocal } from './tests/e2e/supabaseLocal';
const s = await sessaoLocal(envLocal('UNI_EMAIL')!);
const h = headersRest(String(s.access_token));
const r = await fetch(`${SUPABASE_URL}/rest/v1/personagens?tipo=eq.PC&select=id,nome,ativo&order=nome`, { headers: h });
console.log(JSON.stringify(await r.json(), null, 1));

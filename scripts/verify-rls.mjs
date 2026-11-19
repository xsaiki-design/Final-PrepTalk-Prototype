// Checks the Row Level Security rules from Step 1 against a real Supabase project.
// Usage (values are never printed):
//   VITE_SUPABASE_URL=... VITE_SUPABASE_ANON_KEY=... \
//   ADMIN_EMAIL=... ADMIN_PASSWORD=... [OTHER_EMAIL=... OTHER_PASSWORD=...] npm run verify:rls
// ADMIN_* is a teammate on test_admins. OTHER_* (optional) is any account NOT on it.
import { createClient } from '@supabase/supabase-js';
import { randomUUID } from 'node:crypto';

const { VITE_SUPABASE_URL: url, VITE_SUPABASE_ANON_KEY: key, ADMIN_EMAIL, ADMIN_PASSWORD, OTHER_EMAIL, OTHER_PASSWORD } = process.env;
if (!url || !key) { console.error('Set VITE_SUPABASE_URL and VITE_SUPABASE_ANON_KEY (for example from .env.local).'); process.exit(2); }

const results = [];
const check = (name, pass, note = '') => { results.push({ name, pass, note }); console.log(`${pass ? 'PASS' : 'FAIL'}  ${name}${note ? '  (' + note + ')' : ''}`); };
const client = () => createClient(url, key, { auth: { persistSession: false, autoRefreshToken: false } });

const sid = randomUUID(), eid = randomUUID();
const session = { id: sid, session_name: 'RLS check (safe to delete)', participant_id: 'P9999', started_at: new Date().toISOString(), app_version: 'verify-rls' };
const event = { id: eid, session_id: sid, ts: new Date().toISOString(), participant_id: 'P9999', event_type: 'tap', element_id: 'verify-rls' };

// ---- anon (a participant device)
const anon = client();
let r = await anon.from('test_sessions').insert(session);
check('anon can insert a session', !r.error, r.error?.message);
r = await anon.from('test_events').insert(event);
check('anon can insert an event', !r.error, r.error?.message);
r = await anon.from('test_events').upsert({ ...event }, { onConflict: 'id', ignoreDuplicates: true });
check('anon re-sending the same event is accepted without a duplicate', !r.error, r.error ? `${r.error.code} ${r.error.message}; the app falls back to plain inserts` : 'upsert ignore-duplicates works');
r = await anon.from('test_sessions').select('id');
check('anon reads 0 sessions', !r.error && r.data.length === 0, r.error?.message || `${r.data?.length} rows`);
r = await anon.from('test_events').select('id');
check('anon reads 0 events', !r.error && r.data.length === 0, r.error?.message || `${r.data?.length} rows`);
r = await anon.from('test_sessions').update({ facilitator_notes: 'hacked' }).eq('id', sid).select('id');
check('anon cannot update', !!r.error || r.data.length === 0, r.error?.message || `${r.data.length} rows changed`);
r = await anon.from('test_sessions').delete().eq('id', sid).select('id');
check('anon cannot delete', !!r.error || r.data.length === 0, r.error?.message || `${r.data.length} rows deleted`);

// ---- a signed-in account that is NOT on the allowlist
if (OTHER_EMAIL && OTHER_PASSWORD) {
  const other = client();
  const s = await other.auth.signInWithPassword({ email: OTHER_EMAIL, password: OTHER_PASSWORD });
  if (s.error) check('non-allowlisted account signs in', false, s.error.message);
  else {
    r = await other.from('test_sessions').select('id');
    check('non-allowlisted account reads 0 sessions', !r.error && r.data.length === 0, r.error?.message || `${r.data.length} rows`);
    r = await other.rpc('is_test_admin');
    check('is_test_admin() is false for a non-allowlisted account', r.data === false, r.error?.message);
  }
} else console.log('SKIP  non-allowlisted account checks (set OTHER_EMAIL and OTHER_PASSWORD)');

// ---- an allowlisted teammate
if (ADMIN_EMAIL && ADMIN_PASSWORD) {
  const admin = client();
  const s = await admin.auth.signInWithPassword({ email: ADMIN_EMAIL, password: ADMIN_PASSWORD });
  if (s.error) check('admin signs in', false, s.error.message);
  else {
    r = await admin.rpc('is_test_admin');
    check('is_test_admin() is true for the admin', r.data === true, r.error?.message);
    r = await admin.from('test_sessions').select('id').eq('id', sid);
    check('admin reads the test session', !r.error && r.data.length === 1, r.error?.message);
    r = await admin.from('test_events').select('id').eq('session_id', sid);
    check('admin reads its events (no duplicates)', !r.error && r.data.length === 1, r.error?.message || `${r.data.length} rows`);
    r = await admin.from('test_sessions').update({ facilitator_notes: 'checked by verify-rls' }).eq('id', sid).select('id');
    check('admin can update notes', !r.error && r.data.length === 1, r.error?.message);
    r = await admin.from('test_sessions').delete().eq('id', sid).select('id');
    check('admin can delete (events go with it)', !r.error && r.data.length === 1, r.error?.message);
  }
} else console.log(`SKIP  admin checks (set ADMIN_EMAIL and ADMIN_PASSWORD). Delete the session "RLS check (safe to delete)", id ${sid}, from the dashboard.`);

const failed = results.filter((x) => !x.pass).length;
console.log(`\n${results.length - failed} passed, ${failed} failed`);
process.exit(failed ? 1 : 0);

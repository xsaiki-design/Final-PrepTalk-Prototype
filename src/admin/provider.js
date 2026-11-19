// The dashboard's data source: Supabase, signed in as a team member.
import { getClient } from '../testing/supabase.js';
import { storage } from '../testing/storage.js';
import { isConfigured } from '../testing/config.js';

export function realProvider() {
  const st = storage();
  const client = () => getClient();
  return {
    configured: isConfigured(),
    async getUser() { const { data } = await (await client()).auth.getSession(); return data.session?.user || null; },
    onAuth(cb) { client().then((c) => c.auth.onAuthStateChange((_e, session) => cb(session?.user || null))); },
    async signIn(email, password) {
      const { data, error } = await (await client()).auth.signInWithPassword({ email, password });
      if (error) throw error;
      return data.user;
    },
    async sendLink(email) {
      const { error } = await (await client()).auth.signInWithOtp({ email, options: { emailRedirectTo: location.origin + location.pathname, shouldCreateUser: false } });
      if (error) throw error;
    },
    async signOut() { await (await client()).auth.signOut(); },
    async isAdmin() {
      const { data, error } = await (await client()).rpc('is_test_admin');
      if (error) throw error;
      return data === true;
    },
    // New sessions appear live; polling every 15 seconds covers the case where Realtime is off.
    watch(onChange) {
      let pending = null;
      const nudge = () => { clearTimeout(pending); pending = setTimeout(onChange, 400); };
      client().then((c) => {
        try {
          c.channel('test-sessions').on('postgres_changes', { event: 'INSERT', schema: 'public', table: 'test_sessions' }, nudge).subscribe();
        } catch (e) { console.warn('[admin] realtime unavailable, polling only', e); }
      });
      setInterval(onChange, 15000);
    },
    fetchAll: () => st.fetchAll(),
    updateNotes: (id, v) => st.updateNotes(id, v),
    updateSessionName: (id, v) => st.updateSessionName(id, v),
    deleteSession: (ids) => st.deleteSession(ids),
    importSessions: (json) => st.importSessions(json),
  };
}

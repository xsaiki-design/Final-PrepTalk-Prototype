// Public settings only. The anon (publishable) key is safe in the browser because
// Row Level Security limits it to inserting rows. Never put the service-role key here.
export const SUPABASE_URL = import.meta.env.VITE_SUPABASE_URL || '';
export const SUPABASE_ANON_KEY = import.meta.env.VITE_SUPABASE_ANON_KEY || '';
export const APP_VERSION = typeof __APP_VERSION__ === 'string' ? __APP_VERSION__ : 'dev';
export const isConfigured = () => !!(SUPABASE_URL && SUPABASE_ANON_KEY);

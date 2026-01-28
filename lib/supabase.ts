import { createClient } from '@supabase/supabase-js';

const supabaseUrl = process.env.NEXT_PUBLIC_SUPABASE_URL;
const supabaseAnonKey = process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY;

if (!supabaseUrl || !supabaseAnonKey) {
    // It's okay to fail during build time if these aren't set, but in runtime we need them.
    // We'll log a warning.
    if (typeof window !== 'undefined') {
        console.warn('Supabase credentials missing in environment variables.');
    }
}

// Client for frontend usage (and backend data access with RLS policies applied to the anon user or logged in user)
export const supabase = createClient(supabaseUrl || '', supabaseAnonKey || '');

// Admin client for backend bypass (only use if necessary and safe)
// Not exported by default to prevent accidental client-side usage
export const getServiceSupabase = () => {
    const serviceKey = process.env.SUPABASE_SERVICE_ROLE_KEY;
    if (!serviceKey) throw new Error('SUPABASE_SERVICE_ROLE_KEY is missing');
    return createClient(supabaseUrl || '', serviceKey);
};

// Supabase client for the browser.
// The publishable key is meant to be public: Row Level Security on sv_sneakers
// limits every read and write to the signed-in owner. Never put the service role key here.
import { createClient } from 'https://cdn.jsdelivr.net/npm/@supabase/supabase-js@2/+esm';

const SUPABASE_URL = 'https://gmxhporxvtgiagboaccf.supabase.co';
const SUPABASE_PUBLISHABLE_KEY = 'sb_publishable_TTh0aHdV1vLireBDG5ktdQ_dVmoQPNz';

export const supabase = createClient(SUPABASE_URL, SUPABASE_PUBLISHABLE_KEY);

export const TABLE = 'sv_sneakers';

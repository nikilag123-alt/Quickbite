import { createClient } from 'https://esm.sh/@supabase/supabase-js@2';

const SUPABASE_URL = 'https://tnrdyxcoommiowogtmyo.supabase.co';
const SUPABASE_KEY = 'sb_publishable_ix5uQ-YpnOZDlMgGnfgylA_pOGuprSL';

export const supabase = createClient(
    SUPABASE_URL,
    SUPABASE_KEY
);
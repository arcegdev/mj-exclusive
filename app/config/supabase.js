import { createClient } from '@supabase/supabase-js';

// const supabaseUrl = process.env.SUPABASE_URL;
const supabaseUrl =  `https://potphdmclxyfbkoghvsm.supabase.co`;//'https://aixcluztbncvrfqsuwiz.supabase.co'
const supabaseKey = process.env.SUPABASE_KEY;
// const supabaseKey = 'eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9.eyJpc3MiOiJzdXBhYmFzZSIsInJlZiI6ImFpeGNsdXp0Ym5jdnJmcXN1d2l6Iiwicm9sZSI6InNlcnZpY2Vfcm9sZSIsImlhdCI6MTc3MDA0NjMzOCwiZXhwIjoyMDg1NjIyMzM4fQ.izOu3SSQt8SxZVkgKBrTIFRIfQazmAt5mU2tVOcdTa4'
console.log('supbase: ', supabaseKey)
const supabase = createClient(supabaseUrl, supabaseKey);

export default supabase;
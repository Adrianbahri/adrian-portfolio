import { createClient } from '@supabase/supabase-js';
import { config } from 'dotenv';
import { execFileSync } from 'node:child_process';

config({ path: '.env.local' });

async function checkDeployment() {
  for (const name of ['NEXT_PUBLIC_SUPABASE_URL', 'NEXT_PUBLIC_SUPABASE_ANON_KEY']) {
    if (!process.env[name]) throw new Error(`Missing ${name}`);
  }
  const backendUrl = process.env.NEXT_PUBLIC_SUPABASE_URL!.trim().replace(/\/$/, '');
  const bunBackend = backendUrl === 'https://api.dri4n.com';
  if (!bunBackend && !process.env.SUPABASE_SERVICE_ROLE_KEY) throw new Error('Missing SUPABASE_SERVICE_ROLE_KEY');
  const mail = [process.env.RESEND_API_KEY, process.env.CONTACT_EMAIL_FROM, process.env.CONTACT_EMAIL_TO];
  if (mail.some(Boolean) && !mail.every(Boolean)) throw new Error('Incomplete contact email configuration.');

  const db = createClient(process.env.NEXT_PUBLIC_SUPABASE_URL!, process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY!);
  for (const table of ['projects', 'articles', 'achievements', 'experiences']) {
    const { error } = await db.from(table).select('id', { head: true }).limit(1);
    if (error) throw new Error(`Public table check failed for ${table}`);
  }
  const { error, status } = await db.from('messages').select('id', { head: true }).limit(1);
  if (bunBackend ? status !== 401 : error?.code !== '42501') throw new Error('Expected anonymous inbox access to be denied by the database grant.');

  execFileSync('npm', ['run', 'build'], { stdio: 'inherit' });
}

checkDeployment().catch(error => {
  console.error(error.message);
  process.exitCode = 1;
});

import { readFile } from 'node:fs/promises';
import path from 'node:path';
import SyncPanel from './SyncPanel';

export default async function SyncPage() {
  const dir = path.join(process.cwd(), 'supabase');
  const sqlScript = await readFile(path.join(dir, 'migrations/202612090001_portfolio_security.sql'), 'utf8');
  return <SyncPanel sqlScript={sqlScript} />;
}

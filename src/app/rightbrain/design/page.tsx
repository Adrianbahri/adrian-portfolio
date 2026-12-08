import type { Metadata } from 'next';
import { fetchPublicTable } from '@/lib/supabase';
import {
  isDefaultMockDesigns,
  mapDesignThemesToIdentitasDesigns,
  parseIdentitasShowcase,
  type IdentitasDesignItem,
} from '@/lib/identitasShowcase';
import RightbrainDesignListView from '@/components/RightbrainDesignListView';

export const dynamic = 'force-dynamic';

export const metadata: Metadata = {
  title: 'Design Archive',
  description:
    'Complete editorial design & infographic archive by Adrian (Dri4n) for PK Identitas Unhas.',
  alternates: {
    canonical: '/rightbrain/design',
  },
};

export default async function RightbrainDesignPage() {
  let initialSettings: Record<string, string> = {};
  let initialDesigns: IdentitasDesignItem[] = [];

  try {
    const [settingsRows, designThemeRows] = await Promise.all([
      fetchPublicTable<{ key: string; value: string }>(
        'site_settings',
        'select=key,value'
      ),
      fetchPublicTable<{
        id: string | number;
        title?: string | null;
        description?: string | null;
        images?: string[] | null;
      }>('design_themes', 'select=*&order=created_at.desc'),
    ]);

    initialSettings = settingsRows.reduce(
      (acc: Record<string, string>, item) => {
        acc[item.key] = item.value;
        return acc;
      },
      {}
    );

    const parsed = parseIdentitasShowcase(initialSettings.identitas_showcase);
    const legacy = mapDesignThemesToIdentitasDesigns(designThemeRows);

    initialDesigns =
      isDefaultMockDesigns(parsed.designs) && legacy.length > 0
        ? legacy
        : !isDefaultMockDesigns(parsed.designs)
        ? parsed.designs
        : legacy;
  } catch (e) {
    console.error('Error fetching designs for /rightbrain/design:', e);
  }

  return (
    <RightbrainDesignListView
      initialDesigns={initialDesigns}
      initialSettings={initialSettings}
    />
  );
}

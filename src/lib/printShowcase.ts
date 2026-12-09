export type PrintWorkCategory = 'magazine' | 'infographic' | 'product';
export type PrintFilterKey = 'all' | PrintWorkCategory;

export interface PrintWorkItem {
  id: string;
  title: string;
  category: PrintWorkCategory;
  spec: string;
  year: string;
  narrative: string;
  image: string;
  extraImages: string[];
  pdfUrl?: string;
}

export interface PrintShowcaseConfig {
  sectionLabel: string;
  items: PrintWorkItem[];
}

export const PRINT_CATEGORY_LABELS: Record<PrintFilterKey, string> = {
  all: 'All',
  magazine: 'Magazine',
  infographic: 'Infographic',
  product: 'Product',
};

export const DEFAULT_PRINT_SHOWCASE: PrintShowcaseConfig = {
  sectionLabel: 'Print & Objects',
  items: [],
};

export function parsePrintShowcase(
  rawJson: string | undefined | null
): PrintShowcaseConfig {
  if (!rawJson) return DEFAULT_PRINT_SHOWCASE;
  try {
    const parsed = JSON.parse(rawJson);
    if (parsed && Array.isArray(parsed.items) && parsed.items.length > 0) {
      return {
        sectionLabel:
          String(parsed.sectionLabel || '').trim() ||
          DEFAULT_PRINT_SHOWCASE.sectionLabel,
        items: parsed.items,
      };
    }
  } catch {
    // fallback to defaults
  }
  return DEFAULT_PRINT_SHOWCASE;
}

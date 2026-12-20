export interface Testimonial {
  quote: string;
  author: string;
  place?: string;
}

export const DEFAULT_TESTIMONIALS: Testimonial[] = [];

export function parseTestimonials(raw: string | null | undefined): Testimonial[] {
  if (!raw?.trim()) return [];
  try {
    const parsed = JSON.parse(raw) as unknown;
    if (!Array.isArray(parsed)) return [];
    return parsed.filter(
      (item): item is Testimonial =>
        Boolean(
          item &&
            typeof item === 'object' &&
            typeof (item as Testimonial).quote === 'string' &&
            (item as Testimonial).quote.trim() &&
            typeof (item as Testimonial).author === 'string' &&
            (item as Testimonial).author.trim(),
        ),
    );
  } catch {
    return [];
  }
}

export function serializeTestimonials(items: Testimonial[]): string {
  return JSON.stringify(
    items
      .map((item) => ({
        quote: item.quote.trim(),
        author: item.author.trim(),
        place: item.place?.trim() || undefined,
      }))
      .filter((item) => item.quote && item.author),
  );
}

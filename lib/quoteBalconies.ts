export const QUOTE_TILE_SIZES = ["Small", "Medium", "Large", "Extra large"];

export type QuoteBalcony = {
  leakage: string;
  area: string;
  tileSizes: string[];
};

export function balconyAreaSquareMetres(value: string): string | undefined {
  const parts = value.trim().split(/\s*[x×]\s*/i);
  if (parts.length > 2) return undefined;
  const dimensions = parts.map(Number);
  if (dimensions.some(dimension => !Number.isFinite(dimension) || dimension <= 0)) return undefined;
  const area = dimensions[0] * (dimensions[1] ?? 1);
  if (!Number.isFinite(area) || area <= 0) return undefined;
  return parts.length === 1 ? value.trim() : String(Number(area.toPrecision(12)));
}

export function parseAdditionalBalconies(raw: string): QuoteBalcony[] {
  const parsed: unknown = JSON.parse(raw);
  if (!Array.isArray(parsed)) throw new Error("Expected a list of balconies");
  return parsed.map((balcony) => {
    if (!balcony || typeof balcony !== "object") throw new Error("Invalid balcony details");
    const { leakage, area, tileSizes } = balcony;
    const squareMetres = typeof area === "string" ? balconyAreaSquareMetres(area) : undefined;
    if ((leakage !== "Yes" && leakage !== "No") || !squareMetres
      || !Array.isArray(tileSizes) || !tileSizes.every((size) => QUOTE_TILE_SIZES.includes(size))) {
      throw new Error("Invalid balcony details");
    }
    return { leakage, area: squareMetres, tileSizes: [...new Set<string>(tileSizes)] };
  });
}

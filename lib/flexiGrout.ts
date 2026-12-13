type CatalogItem = {
  code?: string;
  service?: string;
  scope?: string;
  description?: string;
  category?: string;
};

const polymerCode = /(?:^|[^a-z0-9])PG(?:$|[^a-z0-9])/i;
const epoxyCode = /(?:^|[^a-z0-9])EG(?:$|[^a-z0-9])/i;
const polymer = /\bpolymer(?:[- ]fortified)?\b/i;
const epoxy = /\bepoxy\b/i;

export function isPolymerGrout(item: CatalogItem) {
  return polymerCode.test(item.code || "") ||
    [item.service, item.description, item.scope, item.category].some(value => polymer.test(value || ""));
}

export function isFlexiGrout(item: CatalogItem) {
  return epoxyCode.test(item.code || "") ||
    [item.service, item.description, item.scope].some(value => /\bflexi\s+grout\b/i.test(value || ""));
}

export function flexiGroutText(value: string): string {
  return value.split(/(https?:\/\/[^\s<>"']+)/gi).map((part, index) => index % 2 ? part : part
    .replace(/(?:Regrouting|Grouting) using premium non-porous epoxy grout[^\r\n]*/gi, "Regrouting using Flexi Grout.")
    .replace(/\bepoxy[- ]regrouting\b/gi, "Flexi Grout Regrouting")
    .replace(/\b(epoxy|flexi)[- ]grouting\b/gi, "Flexi Grouting")
    .replace(/\bepoxy[- ]grout\b/gi, "Flexi Grout")
    .replace(/\bepoxy\b/gi, "Flexi Grout")).join("");
}

export function flexiGroutItem<T extends CatalogItem>(item: T): T {
  if (![item.service, item.description, item.scope, item.category].some(value => epoxy.test(value || ""))) return item;
  return {
    ...item,
    ...(item.service === undefined ? {} : { service: flexiGroutText(item.service) }),
    ...(item.description === undefined ? {} : { description: flexiGroutText(item.description) }),
    ...(item.scope === undefined ? {} : { scope: flexiGroutText(item.scope) }),
    ...(item.category === undefined ? {} : { category: flexiGroutText(item.category) }),
  };
}

export function flexiGroutCatalog<T extends CatalogItem>(items: readonly T[]): T[] {
  return items.filter(item => !isPolymerGrout(item)).map(flexiGroutItem);
}

export function flexiGroutQuoteError(items: readonly CatalogItem[], scope?: string) {
  if (isPolymerGrout({ scope }) || items.some(isPolymerGrout)) {
    return "Remove Polymer Grout from this quote and select the matching Flexi Grout item.";
  }
  return null;
}

export class FlexiGroutQuoteError extends Error {}

export function prepareFlexiGroutQuote<T extends { quoteItems?: CatalogItem[]; quoteScope?: string }>(values: T): T {
  const items = Array.isArray(values.quoteItems) ? values.quoteItems : [];
  const error = flexiGroutQuoteError(items, values.quoteScope);
  if (error) throw new FlexiGroutQuoteError(error);
  return {
    ...values,
    ...(values.quoteItems ? { quoteItems: items.map(flexiGroutItem) } : {}),
    ...(typeof values.quoteScope === "string" ? { quoteScope: flexiGroutText(values.quoteScope) } : {}),
  };
}

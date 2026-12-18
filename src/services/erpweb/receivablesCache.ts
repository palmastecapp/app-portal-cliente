import { ReceivableItem } from '@/types/finance';

const cache = new Map<string, ReceivableItem>();

export function registerReceivableCache(items: ReceivableItem[]): void {
  items.forEach((item) => {
    cache.set(String(item.id), item);
  });
}

export function getCachedReceivable(id: string): ReceivableItem | undefined {
  return cache.get(String(id));
}

export function getAllCachedReceivables(): ReceivableItem[] {
  return Array.from(cache.values());
}

export function clearReceivableCache(): void {
  cache.clear();
}

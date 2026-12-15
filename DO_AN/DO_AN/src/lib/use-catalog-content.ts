import { useCallback, useState } from 'react';
import { useFocusEffect } from 'expo-router';

import { listCatalogContent, type CatalogContentItem } from './catalog-content-api';

export function useCatalogContent() {
  const [items, setItems] = useState<CatalogContentItem[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const load = useCallback(async () => {
    setLoading(true);
    try {
      const nextItems = await listCatalogContent();
      setItems(nextItems);
      setError('');
    } catch (cause) {
      setError(cause instanceof Error ? cause.message : 'Không thể tải nội dung dịch vụ.');
    } finally {
      setLoading(false);
    }
  }, []);

  useFocusEffect(useCallback(() => {
    void load();
  }, [load]));

  return { items, loading, error, refresh: load };
}

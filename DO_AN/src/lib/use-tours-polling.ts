import { useCallback, useRef, useState } from 'react';
import { useFocusEffect } from 'expo-router';

import { getTours, type Tour } from '@/lib/tours-api';

export const TOUR_POLL_INTERVAL_MS = 5_000;

function toursAreEqual(current: Tour[], incoming: Tour[]) {
  if (current.length !== incoming.length) return false;
  return current.every((tour, index) => {
    const next = incoming[index];
    return tour.id === next.id
      && tour.name === next.name
      && tour.location === next.location
      && tour.tourType === next.tourType
      && tour.description === next.description
      && tour.price === next.price
      && tour.image === next.image;
  });
}

function messageForError(error: unknown) {
  return error instanceof Error ? error.message : 'Đã có lỗi xảy ra. Vui lòng thử lại.';
}

export function useToursPolling() {
  const [tours, setTours] = useState<Tour[]>([]);
  const [loading, setLoading] = useState(true);
  const [refreshing, setRefreshing] = useState(false);
  const [error, setError] = useState('');
  const toursRef = useRef<Tour[]>([]);
  const activePollRef = useRef<((manualRefresh?: boolean) => Promise<void>) | null>(null);

  useFocusEffect(useCallback(() => {
    let active = true;
    let requestInFlight: Promise<void> | null = null;
    let queuedManualRefresh: Promise<void> | null = null;
    const poll = (manualRefresh = false): Promise<void> => {
      if (!active) return Promise.resolve();
      if (requestInFlight) {
        if (!manualRefresh) return requestInFlight;
        if (queuedManualRefresh) return queuedManualRefresh;
        const currentRequest = requestInFlight;
        let queuedRefresh: Promise<void>;
        queuedRefresh = currentRequest.then(() => active ? poll(true) : undefined).finally(() => {
          if (queuedManualRefresh === queuedRefresh) queuedManualRefresh = null;
        });
        queuedManualRefresh = queuedRefresh;
        return queuedRefresh;
      }
      if (manualRefresh) setRefreshing(true);

      const currentRequest = (async () => {
        try {
          const latestTours = await getTours();
          if (!active) return;

          setError('');
          if (!toursAreEqual(toursRef.current, latestTours)) {
            toursRef.current = latestTours;
            setTours(latestTours);
          }
        } catch (cause) {
          if (!active) return;
          const message = messageForError(cause);
          setError(message);
        } finally {
          if (active) {
            setLoading(false);
            setRefreshing(false);
          }
        }
      })();
      requestInFlight = currentRequest;
      void currentRequest.then(() => {
        if (requestInFlight === currentRequest) requestInFlight = null;
      });
      return currentRequest;
    };

    activePollRef.current = poll;
    void poll();
    const intervalId = setInterval(() => { void poll(); }, TOUR_POLL_INTERVAL_MS);

    return () => {
      active = false;
      clearInterval(intervalId);
      if (activePollRef.current === poll) activePollRef.current = null;
    };
  }, []));

  const refresh = useCallback(async () => {
    await activePollRef.current?.(true);
  }, []);

  return { tours, loading, refreshing, loadError: error, refresh };
}

"use client";

import useSWR from "swr";
import { useMemo } from "react";
import type { IndicatorState, Timeframe } from "@/store/chart-store";
import { extractIndicatorPayload } from "@/lib/indicators";

const fetcher = (url: string) =>
  fetch(url, { cache: "no-store" }).then((res) => {
    if (!res.ok) {
      throw new Error(`Unable to load market data (${res.status})`);
    }
    return res.json();
  });

export interface Candle {
  time: number;
  open: number;
  high: number;
  low: number;
  close: number;
  volume: number;
}

export function useCandles(
  symbol: string,
  exchange: string,
  timeframe: Timeframe,
  indicators: IndicatorState,
) {
  const { data, error, isLoading, mutate } = useSWR<{ candles: Candle[] }>(
    () =>
      `/api/candles?symbol=${symbol}&exchange=${exchange}&timeframe=${timeframe}`,
    fetcher,
    {
      refreshInterval: 15000,
      revalidateOnFocus: false,
    },
  );

  const candles = useMemo(() => data?.candles ?? [], [data]);
  const indicatorPayload = useMemo(
    () => extractIndicatorPayload(candles, indicators),
    [candles, indicators],
  );

  return {
    candles,
    indicatorPayload,
    isLoading,
    error,
    refresh: mutate,
  };
}

import { create } from "zustand";
import { persist } from "zustand/middleware";

export type ChartType = "candlestick" | "area" | "line" | "bar";

export type Timeframe =
  | "1m"
  | "3m"
  | "5m"
  | "15m"
  | "30m"
  | "1h"
  | "2h"
  | "4h"
  | "1d"
  | "1w";

export interface IndicatorState {
  sma20: boolean;
  ema50: boolean;
  volume: boolean;
}

interface ChartState {
  symbol: string;
  exchange: string;
  timeframe: Timeframe;
  chartType: ChartType;
  darkMode: boolean;
  layoutPreset: "single" | "two" | "quad";
  indicators: IndicatorState;
  setSymbol: (symbol: string, exchange?: string) => void;
  setTimeframe: (timeframe: Timeframe) => void;
  setChartType: (chartType: ChartType) => void;
  toggleDarkMode: () => void;
  setLayoutPreset: (preset: ChartState["layoutPreset"]) => void;
  toggleIndicator: (name: keyof IndicatorState) => void;
}

export const useChartStore = create<ChartState>()(
  persist(
    (set) => ({
      symbol: "BTCUSDT",
      exchange: "BINANCE",
      timeframe: "1h",
      chartType: "candlestick",
      darkMode: true,
      layoutPreset: "single",
      indicators: {
        sma20: true,
        ema50: false,
        volume: true,
      },
      setSymbol: (symbol, exchange) =>
        set(() => ({
          symbol: symbol.toUpperCase(),
          exchange: exchange ?? "BINANCE",
        })),
      setTimeframe: (timeframe) => set(() => ({ timeframe })),
      setChartType: (chartType) => set(() => ({ chartType })),
      toggleDarkMode: () =>
        set((state) => ({ darkMode: !state.darkMode })),
      setLayoutPreset: (layoutPreset) => set(() => ({ layoutPreset })),
      toggleIndicator: (name) =>
        set((state) => ({
          indicators: {
            ...state.indicators,
            [name]: !state.indicators[name],
          },
        })),
    }),
    {
      name: "atlasview-chart-store",
      partialize: (state) => ({
        symbol: state.symbol,
        timeframe: state.timeframe,
        chartType: state.chartType,
        darkMode: state.darkMode,
        indicators: state.indicators,
      }),
    },
  ),
);

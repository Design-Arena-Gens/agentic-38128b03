"use client";

import {
  ColorType,
  CrosshairMode,
  IChartApi,
  ISeriesApi,
  LineStyle,
  createChart,
} from "lightweight-charts";
import type {
  AreaSeriesPartialOptions,
  BarSeriesPartialOptions,
  CandlestickSeriesPartialOptions,
  HistogramSeriesPartialOptions,
  LineSeriesPartialOptions,
  Time,
} from "lightweight-charts";
import type {
  AreaData,
  BarData,
  CandlestickData,
  HistogramData,
  LineData,
} from "lightweight-charts";
import { useEffect, useRef, useState } from "react";
import type { Candle } from "@/hooks/use-candles";
import type { IndicatorPayload } from "@/lib/indicators";
import type { ChartType } from "@/store/chart-store";
import { DrawingCanvas } from "./drawing-canvas";

interface TradingChartProps {
  candles: Candle[];
  indicators: IndicatorPayload;
  chartType: ChartType;
  darkMode: boolean;
  isLoading?: boolean;
}

const CHART_BACKGROUND = {
  dark: "#0b101c",
  light: "#f8fafc",
};

const PANEL_BACKGROUND = {
  dark: "#111827",
  light: "#ffffff",
};

type PrimarySeries =
  | ISeriesApi<"Candlestick">
  | ISeriesApi<"Area">
  | ISeriesApi<"Line">
  | ISeriesApi<"Bar">;

type SeriesMap = Partial<Record<string, ISeriesApi<"Line">>>;

type LegacyChartApi = IChartApi & {
  addAreaSeries: (options?: AreaSeriesPartialOptions) => ISeriesApi<"Area">;
  addLineSeries: (options?: LineSeriesPartialOptions) => ISeriesApi<"Line">;
  addBarSeries: (options?: BarSeriesPartialOptions) => ISeriesApi<"Bar">;
  addCandlestickSeries: (
    options?: CandlestickSeriesPartialOptions,
  ) => ISeriesApi<"Candlestick">;
  addHistogramSeries: (
    options?: HistogramSeriesPartialOptions,
  ) => ISeriesApi<"Histogram">;
};

export function TradingChart({
  candles,
  indicators,
  chartType,
  darkMode,
  isLoading,
}: TradingChartProps) {
  const containerRef = useRef<HTMLDivElement | null>(null);
  const chartRef = useRef<IChartApi | null>(null);
  const mainSeriesRef = useRef<PrimarySeries | null>(null);
  const indicatorSeriesRef = useRef<SeriesMap>({});
  const volumeSeriesRef = useRef<ISeriesApi<"Histogram"> | null>(null);
  const resizeObserver = useRef<ResizeObserver | null>(null);
  const [isReady, setIsReady] = useState(false);
  const [chartApi, setChartApi] = useState<IChartApi | null>(null);
  const [primarySeries, setPrimarySeries] = useState<PrimarySeries | null>(null);

  useEffect(() => {
    if (!containerRef.current) return;
    const chart = createChart(containerRef.current, {
      layout: {
        background: { type: ColorType.Solid, color: CHART_BACKGROUND.dark },
        textColor: "#cbd5f5",
        fontSize: 12,
        fontFamily: "var(--font-geist-sans, 'Inter')",
      },
      grid: {
        vertLines: { color: "rgba(148, 163, 184, 0.12)" },
        horzLines: { color: "rgba(148, 163, 184, 0.12)" },
      },
      crosshair: {
        mode: CrosshairMode.Normal,
        vertLine: {
          color: "rgba(59, 130, 246, 0.75)",
          style: LineStyle.Solid,
          width: 1,
          labelBackgroundColor: "rgba(15, 23, 42, 0.9)",
        },
        horzLine: {
          color: "rgba(59, 130, 246, 0.75)",
          style: LineStyle.Solid,
          width: 1,
          labelBackgroundColor: "rgba(15, 23, 42, 0.9)",
        },
      },
      rightPriceScale: {
        borderColor: "rgba(148, 163, 184, 0.35)",
        scaleMargins: {
          top: 0.15,
          bottom: 0.25,
        },
      },
      timeScale: {
        borderColor: "rgba(148, 163, 184, 0.35)",
        timeVisible: true,
        secondsVisible: false,
      },
    });

    chartRef.current = chart;
    setChartApi(chart);

    const observeResize = () => {
      if (!containerRef.current) return;
      const { width, height } = containerRef.current.getBoundingClientRect();
      chart.applyOptions({ width, height });
    };

    resizeObserver.current = new ResizeObserver(() => observeResize());
    resizeObserver.current.observe(containerRef.current);
    observeResize();
    setIsReady(true);

    return () => {
      resizeObserver.current?.disconnect();
      chart.remove();
      chartRef.current = null;
      mainSeriesRef.current = null;
      indicatorSeriesRef.current = {};
      volumeSeriesRef.current = null;
      setIsReady(false);
      setChartApi(null);
      setPrimarySeries(null);
    };
  }, []);

  useEffect(() => {
    const chart = chartRef.current;
    if (!chart) return;
    chart.applyOptions({
      layout: {
        background: {
          type: ColorType.Solid,
          color: darkMode ? CHART_BACKGROUND.dark : CHART_BACKGROUND.light,
        },
        textColor: darkMode ? "#cbd5f5" : "#0f172a",
      },
      grid: {
        vertLines: {
          color: darkMode
            ? "rgba(148, 163, 184, 0.12)"
            : "rgba(148, 163, 184, 0.18)",
        },
        horzLines: {
          color: darkMode
            ? "rgba(148, 163, 184, 0.12)"
            : "rgba(148, 163, 184, 0.18)",
        },
      },
      crosshair: {
        vertLine: {
          labelBackgroundColor: darkMode
            ? "rgba(15, 23, 42, 0.9)"
            : "rgba(255, 255, 255, 0.9)",
        },
        horzLine: {
          labelBackgroundColor: darkMode
            ? "rgba(15, 23, 42, 0.9)"
            : "rgba(255, 255, 255, 0.9)",
        },
      },
    });
  }, [darkMode]);

  useEffect(() => {
    const chart = chartRef.current;
    if (!chart || !isReady) return;

    if (mainSeriesRef.current) {
      chart.removeSeries(mainSeriesRef.current);
      mainSeriesRef.current = null;
    }

    const legacyChart = chart as LegacyChartApi;

    const series = (() => {
      switch (chartType) {
        case "area":
          return legacyChart.addAreaSeries({
            priceLineVisible: false,
            lineColor: "#38bdf8",
            topColor: "rgba(14, 165, 233, 0.35)",
            bottomColor: "rgba(14, 165, 233, 0.02)",
          });
        case "line":
          return legacyChart.addLineSeries({
            priceLineVisible: false,
            color: "#38bdf8",
            lineWidth: 2,
          }) as PrimarySeries;
        case "bar":
          return legacyChart.addBarSeries({
            upColor: "#22c55e",
            downColor: "#ef4444",
            thinBars: false,
          });
        case "candlestick":
        default:
          return legacyChart.addCandlestickSeries({
            upColor: "#22c55e",
            downColor: "#ef4444",
            borderVisible: true,
            wickUpColor: "#22c55e",
            wickDownColor: "#ef4444",
            borderUpColor: "#22c55e",
            borderDownColor: "#ef4444",
          });
      }
    })() as PrimarySeries;

    mainSeriesRef.current = series;
    setPrimarySeries(series);
    indicatorSeriesRef.current = {};

    return () => {
      if (series) {
        chart.removeSeries(series);
      }
      setPrimarySeries((current) => (current === series ? null : current));
    };
  }, [chartType, isReady]);

  useEffect(() => {
    const series = mainSeriesRef.current;
    if (!series || !candles.length) return;

    if (chartType === "candlestick") {
      const mapped: CandlestickData[] = candles.map((item) => ({
        time: item.time as Time,
        open: item.open,
        high: item.high,
        low: item.low,
        close: item.close,
      }));
      (series as ISeriesApi<"Candlestick">).setData(mapped);
    } else if (chartType === "bar") {
      const mapped: BarData[] = candles.map((item) => ({
        time: item.time as Time,
        open: item.open,
        high: item.high,
        low: item.low,
        close: item.close,
      }));
      (series as ISeriesApi<"Bar">).setData(mapped);
    } else if (chartType === "area") {
      const mapped: AreaData[] = candles.map((item) => ({
        time: item.time as Time,
        value: item.close,
      }));
      (series as ISeriesApi<"Area">).setData(mapped);
    } else {
      const mapped: LineData[] = candles.map((item) => ({
        time: item.time as Time,
        value: item.close,
      }));
      (series as ISeriesApi<"Line">).setData(mapped);
    }
  }, [candles, chartType]);

  useEffect(() => {
    const chart = chartRef.current;
    const mainSeries = mainSeriesRef.current;
    if (!chart || !mainSeries) return;

    const ensureSeries = (
      key: string,
      creator: () => ISeriesApi<"Line">,
    ) => {
      if (indicatorSeriesRef.current[key]) return indicatorSeriesRef.current[key];
      const newSeries = creator();
      indicatorSeriesRef.current[key] = newSeries;
      return newSeries;
    };

    const legacyChart = chart as LegacyChartApi;

    if (indicators.sma20 && indicators.sma20.length) {
      const series = ensureSeries("sma20", () =>
        legacyChart.addLineSeries({
          color: "#facc15",
          lineWidth: 2,
          priceLineVisible: false,
        }),
      );
      series.setData(
        indicators.sma20.map((point) => ({
          time: point.time as Time,
          value: point.value,
        })),
      );
    } else if (indicatorSeriesRef.current.sma20) {
      chart.removeSeries(indicatorSeriesRef.current.sma20);
      delete indicatorSeriesRef.current.sma20;
    }

    if (indicators.ema50 && indicators.ema50.length) {
      const series = ensureSeries("ema50", () =>
        legacyChart.addLineSeries({
          color: "#f97316",
          lineWidth: 2,
          priceLineVisible: false,
        }),
      );
      series.setData(
        indicators.ema50.map((point) => ({
          time: point.time as Time,
          value: point.value,
        })),
      );
    } else if (indicatorSeriesRef.current.ema50) {
      chart.removeSeries(indicatorSeriesRef.current.ema50);
      delete indicatorSeriesRef.current.ema50;
    }

    if (indicators.volume && indicators.volume.length) {
      if (!volumeSeriesRef.current) {
        volumeSeriesRef.current = legacyChart.addHistogramSeries({
          color: "#38bdf8",
          priceScaleId: "volume",
          priceFormat: { type: "volume" },
        });
        chart.priceScale("volume").applyOptions({
          scaleMargins: {
            top: 0.8,
            bottom: 0,
          },
        });
      }
      const volumePayload: HistogramData[] = indicators.volume.map((item) => ({
        time: item.time as Time,
        value: item.value,
        color: item.value >= 0 ? "rgba(59,130,246,0.55)" : "rgba(239,68,68,0.55)",
      }));
      volumeSeriesRef.current.setData(volumePayload);
    } else if (volumeSeriesRef.current) {
      chart.removeSeries(volumeSeriesRef.current);
      volumeSeriesRef.current = null;
    }
  }, [indicators]);

  return (
    <div className="relative h-full w-full overflow-hidden rounded-xl border border-slate-800/70 bg-[var(--panel)] shadow-xl shadow-sky-900/10">
      <div
        ref={containerRef}
        className="h-full w-full"
        style={{
          background: darkMode ? PANEL_BACKGROUND.dark : PANEL_BACKGROUND.light,
        }}
      />
      <DrawingCanvas chart={chartApi} series={primarySeries} interactive={!isLoading} />
      {isLoading && (
        <div className="absolute inset-0 grid place-content-center bg-slate-950/30 backdrop-blur-sm">
          <div className="h-10 w-10 animate-spin rounded-full border-2 border-sky-500 border-r-transparent" />
        </div>
      )}
    </div>
  );
}

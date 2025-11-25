"use client";

import { useEffect, useMemo, useState } from "react";
import {
  AreaChart,
  BarChart3,
  CalendarClock,
  ChevronDown,
  CircleDot,
  Cloud,
  Flame,
  Fullscreen,
  Layers,
  LineChart,
  Loader2,
  Moon,
  RefreshCcw,
  Search,
  Settings,
  Sun,
  TrendingUp,
} from "lucide-react";
import { useChartStore } from "@/store/chart-store";
import { useCandles } from "@/hooks/use-candles";
import { TradingChart } from "@/components/chart/trading-chart";
import { DrawingToolbar } from "@/components/chart/drawing-toolbar";
import { SYMBOLS, type SymbolInfo } from "@/lib/symbols";
import { TIMEFRAMES } from "@/lib/timeframes";

function formatPrice(value?: number) {
  if (value === undefined) return "--";
  if (value >= 1000) {
    return value.toLocaleString(undefined, {
      maximumFractionDigits: 2,
      minimumFractionDigits: 2,
    });
  }
  if (value >= 1) {
    return value.toLocaleString(undefined, {
      maximumFractionDigits: 2,
      minimumFractionDigits: 2,
    });
  }
  return value.toLocaleString(undefined, {
    maximumFractionDigits: 6,
    minimumFractionDigits: 2,
  });
}

function SymbolBadge({ info }: { info: SymbolInfo | undefined }) {
  if (!info) return null;
  const typeMap: Record<SymbolInfo["type"], string> = {
    crypto: "bg-sky-500/15 text-sky-300",
    stock: "bg-emerald-500/15 text-emerald-300",
    forex: "bg-purple-500/15 text-purple-300",
    index: "bg-amber-500/15 text-amber-300",
  };
  return (
    <span
      className={`rounded-full px-3 py-1 text-xs font-medium uppercase tracking-wide ${typeMap[info.type]}`}
    >
      {info.type}
    </span>
  );
}

export function TradingWorkspace() {
  const {
    symbol,
    exchange,
    timeframe,
    chartType,
    darkMode,
    indicators,
    setSymbol,
    setTimeframe,
    setChartType,
    toggleDarkMode,
    toggleIndicator,
  } = useChartStore();
  const { candles, indicatorPayload, isLoading, error, refresh } = useCandles(
    symbol,
    exchange,
    timeframe,
    indicators,
  );

  const [query, setQuery] = useState("");
  const [searchResults, setSearchResults] = useState(SYMBOLS);
  const [isSearching, setIsSearching] = useState(false);
  const [showSearchResults, setShowSearchResults] = useState(false);

  const activeSymbol = useMemo(
    () => SYMBOLS.find((item) => item.symbol === symbol) ?? SYMBOLS[0],
    [symbol],
  );
  const latest = candles[candles.length - 1];
  const previous = candles[candles.length - 2];
  const change = latest && previous ? latest.close - previous.close : 0;
  const changePercent =
    latest && previous ? ((latest.close - previous.close) / previous.close) * 100 : 0;

  useEffect(() => {
    const root = document.body;
    if (darkMode) {
      root.classList.add("dark-mode");
      root.classList.remove("light-mode");
    } else {
      root.classList.add("light-mode");
      root.classList.remove("dark-mode");
    }
  }, [darkMode]);

  useEffect(() => {
    const controller = new AbortController();
    const handler = setTimeout(() => {
      setIsSearching(true);
      fetch(`/api/symbols?q=${encodeURIComponent(query)}`, {
        signal: controller.signal,
      })
        .then((res) => res.json())
        .then((data) => {
          setSearchResults(data.items ?? SYMBOLS);
        })
        .catch(() => setSearchResults(SYMBOLS))
        .finally(() => setIsSearching(false));
    }, 200);

    return () => {
      controller.abort();
      clearTimeout(handler);
    };
  }, [query]);

  const categorizedWatchlist = useMemo(() => {
    return SYMBOLS.reduce(
      (acc, item) => {
        acc[item.type].push(item);
        return acc;
      },
      {
        crypto: [] as SymbolInfo[],
        forex: [] as SymbolInfo[],
        stock: [] as SymbolInfo[],
        index: [] as SymbolInfo[],
      },
    );
  }, []);

  return (
    <div className="flex min-h-screen flex-col bg-[var(--background)] text-slate-200">
      <header className="border-b border-white/5 bg-gradient-to-r from-slate-900/80 via-slate-900/60 to-slate-900/30 px-8 py-4 backdrop-blur">
        <div className="flex items-center justify-between gap-6">
          <div className="flex items-center gap-3">
            <div className="flex h-10 w-10 items-center justify-center rounded-xl bg-sky-500/20 text-sky-300">
              <Layers size={20} />
            </div>
            <div>
              <span className="text-sm uppercase tracking-[0.4em] text-slate-400">
                AtlasView
              </span>
              <h1 className="text-xl font-semibold text-slate-100">
                Advanced Trading Workstation
              </h1>
            </div>
            <SymbolBadge info={activeSymbol} />
          </div>

          <div className="relative w-80">
            <div className="flex items-center gap-2 rounded-2xl border border-white/10 bg-white/5 px-4 py-2 shadow-inner shadow-black/30">
              <Search size={16} className="text-slate-400" />
              <input
                value={query}
                onChange={(event) => setQuery(event.target.value)}
                onFocus={() => setShowSearchResults(true)}
                onBlur={() => setTimeout(() => setShowSearchResults(false), 120)}
                placeholder="Search symbols, exchanges..."
                className="w-full bg-transparent text-sm text-slate-100 outline-none placeholder:text-slate-500"
              />
              {isSearching && <Loader2 size={16} className="animate-spin text-slate-500" />}
            </div>
            {showSearchResults && (
              <div className="absolute z-20 mt-2 max-h-72 w-full overflow-y-auto rounded-xl border border-white/10 bg-slate-900/95 p-2 shadow-2xl backdrop-blur-md scrollbar-thin">
                {searchResults.map((item) => (
                  <button
                    key={`${item.exchange}-${item.symbol}`}
                    onClick={() => {
                      setSymbol(item.symbol, item.exchange);
                      setShowSearchResults(false);
                    }}
                    className={`w-full rounded-lg px-4 py-2 text-left text-sm transition ${
                      item.symbol === symbol
                        ? "bg-sky-500/20 text-sky-200"
                        : "hover:bg-white/5"
                    }`}
                  >
                    <div className="flex items-center justify-between">
                      <div>
                        <p className="font-medium">{item.symbol}</p>
                        <p className="text-xs text-slate-400">
                          {item.description} · {item.exchange}
                        </p>
                      </div>
                      <SymbolBadge info={item} />
                    </div>
                  </button>
                ))}
              </div>
            )}
          </div>

          <div className="flex items-center gap-3">
            <button
              onClick={() => refresh()}
              className="group flex h-10 items-center gap-2 rounded-xl border border-white/10 bg-white/5 px-4 text-sm font-medium text-slate-200 transition hover:border-sky-400/50 hover:text-sky-200"
            >
              <RefreshCcw size={16} className="transition group-hover:rotate-180" />
              Sync
            </button>
            <button
              onClick={() => toggleDarkMode()}
              className="flex h-10 w-10 items-center justify-center rounded-xl border border-white/10 bg-white/5 text-slate-200 transition hover:border-sky-400/40 hover:text-sky-200"
            >
              {darkMode ? <Sun size={18} /> : <Moon size={18} />}
            </button>
            <button className="flex h-10 w-10 items-center justify-center rounded-xl border border-white/10 bg-white/5 text-slate-200 transition hover:border-sky-400/40 hover:text-sky-200">
              <Settings size={18} />
            </button>
          </div>
        </div>
      </header>

      <main className="flex flex-1 overflow-hidden">
        <aside className="hidden w-72 shrink-0 flex-col border-r border-white/5 bg-slate-950/30 p-4 backdrop-blur lg:flex">
          <div className="flex items-center justify-between">
            <h2 className="text-sm font-semibold uppercase tracking-wide text-slate-400">
              Watchlist
            </h2>
            <button className="rounded-lg bg-white/5 px-2 py-1 text-xs text-slate-400 transition hover:bg-white/10">
              <ChevronDown size={14} />
            </button>
          </div>
          <div className="mt-4 space-y-6 overflow-y-auto pr-2 scrollbar-thin">
            {(
              [
                ["crypto", "Crypto"],
                ["stock", "Equities"],
                ["forex", "FX"],
                ["index", "Indices"],
              ] as const
            ).map(([key, label]) => (
              <div key={key}>
                <h3 className="text-xs uppercase tracking-wide text-slate-500">
                  {label}
                </h3>
                <div className="mt-2 space-y-1">
                  {categorizedWatchlist[key].map((item) => (
                    <button
                      key={item.symbol}
                      onClick={() => setSymbol(item.symbol, item.exchange)}
                      className={`flex w-full items-center justify-between rounded-xl border border-transparent px-3 py-2 text-sm transition ${
                        item.symbol === symbol
                          ? "border-sky-400/60 bg-sky-500/10 text-sky-100"
                          : "hover:border-white/10 hover:bg-white/5"
                      }`}
                    >
                      <span className="font-medium">{item.symbol}</span>
                      <span className="text-xs text-slate-400">{item.exchange}</span>
                    </button>
                  ))}
                </div>
              </div>
            ))}
          </div>
        </aside>

        <section className="flex flex-1 flex-col gap-4 overflow-hidden bg-slate-950/20 p-4">
          <div className="flex flex-wrap items-center justify-between gap-3 rounded-2xl border border-white/5 bg-slate-950/30 px-4 py-3 backdrop-blur">
            <div className="flex items-center gap-4">
              <div>
                <div className="flex items-baseline gap-2">
                  <h2 className="text-2xl font-semibold tracking-tight text-slate-100">
                    {activeSymbol?.symbol ?? symbol}
                  </h2>
                  <span className="text-sm text-slate-400">{activeSymbol?.exchange}</span>
                </div>
                <p className="text-sm text-slate-400">{activeSymbol?.description}</p>
              </div>
              <div className="rounded-xl bg-white/5 px-3 py-2 text-sm text-slate-100">
                <div className="font-semibold text-emerald-300">
                  ${formatPrice(latest?.close)}
                </div>
                <div
                  className={`text-xs ${
                    change >= 0 ? "text-emerald-300" : "text-rose-300"
                  }`}
                >
                  {change >= 0 ? "+" : ""}
                  {formatPrice(change)} ({changePercent.toFixed(2)}%)
                </div>
              </div>
            </div>

            <div className="flex flex-wrap items-center gap-2">
              {TIMEFRAMES.map((item) => (
                <button
                  key={item.value}
                  onClick={() => setTimeframe(item.value)}
                  className={`rounded-xl px-3 py-1.5 text-xs font-medium transition ${
                    item.value === timeframe
                      ? "bg-sky-500/20 text-sky-200"
                      : "bg-white/5 text-slate-300 hover:bg-white/10"
                  }`}
                >
                  {item.label}
                </button>
              ))}
            </div>
            <div className="flex items-center gap-2">
              <button
                onClick={() => setChartType("candlestick")}
                className={`flex h-10 items-center gap-2 rounded-xl px-3 text-sm transition ${
                  chartType === "candlestick"
                    ? "bg-sky-500/20 text-sky-100"
                    : "bg-white/5 hover:bg-white/10"
                }`}
              >
                <CandlestickIcon />
                Candle
              </button>
              <button
                onClick={() => setChartType("area")}
                className={`flex h-10 items-center gap-2 rounded-xl px-3 text-sm transition ${
                  chartType === "area"
                    ? "bg-sky-500/20 text-sky-100"
                    : "bg-white/5 hover:bg-white/10"
                }`}
              >
                <AreaChart size={16} />
                Area
              </button>
              <button
                onClick={() => setChartType("line")}
                className={`flex h-10 items-center gap-2 rounded-xl px-3 text-sm transition ${
                  chartType === "line"
                    ? "bg-sky-500/20 text-sky-100"
                    : "bg-white/5 hover:bg-white/10"
                }`}
              >
                <LineChart size={16} />
                Line
              </button>
              <button
                onClick={() => setChartType("bar")}
                className={`flex h-10 items-center gap-2 rounded-xl px-3 text-sm transition ${
                  chartType === "bar"
                    ? "bg-sky-500/20 text-sky-100"
                    : "bg-white/5 hover:bg-white/10"
                }`}
              >
                <BarChart3 size={16} />
                Bar
              </button>
            </div>
          </div>

          <div className="relative flex min-h-[520px] flex-1 overflow-hidden rounded-3xl border border-white/5 bg-slate-950/40 p-4 backdrop-blur">
            <div className="absolute left-4 top-1/2 z-20 -translate-y-1/2">
              <DrawingToolbar />
            </div>
            <div className="flex w-full flex-col gap-4 pl-20">
              <div className="flex items-center gap-3 rounded-2xl border border-white/5 bg-white/5 px-4 py-2 text-xs uppercase tracking-wide text-slate-400">
                <CircleDot size={14} className="text-emerald-300" />
                Live Market Data
                <span className="ml-auto flex items-center gap-2 text-xs normal-case">
                  {error ? (
                    <span className="text-rose-300">Data unavailable</span>
                  ) : isLoading ? (
                    <>
                      <Loader2 size={14} className="animate-spin text-slate-300" />
                      Updating
                    </>
                  ) : (
                    <>
                      <Flame size={14} className="text-amber-300" />
                      {new Date().toLocaleTimeString()}
                    </>
                  )}
                </span>
              </div>
              <div className="relative flex-1">
                <TradingChart
                  candles={candles}
                  indicators={{
                    sma20: indicators.sma20 ? indicatorPayload.sma20 ?? [] : [],
                    ema50: indicators.ema50 ? indicatorPayload.ema50 ?? [] : [],
                    volume: indicators.volume ? indicatorPayload.volume ?? [] : [],
                  }}
                  chartType={chartType}
                  darkMode={darkMode}
                  isLoading={isLoading}
                />
                <div className="absolute right-4 top-4 flex gap-2">
                  <button className="flex items-center gap-2 rounded-xl bg-white/10 px-3 py-2 text-xs uppercase tracking-wide text-slate-200 transition hover:bg-white/15">
                    <Fullscreen size={14} />
                    Maximize
                  </button>
                  <button
                    onClick={() => toggleIndicator("sma20")}
                    className={`flex items-center gap-2 rounded-xl px-3 py-2 text-xs uppercase tracking-wide transition ${
                      indicators.sma20
                        ? "bg-amber-400/25 text-amber-200"
                        : "bg-white/10 text-slate-300 hover:bg-white/15"
                    }`}
                  >
                    <TrendingUp size={14} />
                    SMA
                  </button>
                  <button
                    onClick={() => toggleIndicator("ema50")}
                    className={`flex items-center gap-2 rounded-xl px-3 py-2 text-xs uppercase tracking-wide transition ${
                      indicators.ema50
                        ? "bg-orange-400/25 text-orange-200"
                        : "bg-white/10 text-slate-300 hover:bg-white/15"
                    }`}
                  >
                    <CalendarClock size={14} />
                    EMA
                  </button>
                  <button
                    onClick={() => toggleIndicator("volume")}
                    className={`flex items-center gap-2 rounded-xl px-3 py-2 text-xs uppercase tracking-wide transition ${
                      indicators.volume
                        ? "bg-sky-500/20 text-sky-200"
                        : "bg-white/10 text-slate-300 hover:bg-white/15"
                    }`}
                  >
                    <Cloud size={14} />
                    Volume
                  </button>
                </div>
              </div>
            </div>
          </div>

          <div className="grid gap-4 lg:grid-cols-3">
            <div className="rounded-2xl border border-white/5 bg-slate-950/30 p-4 backdrop-blur">
              <h3 className="text-xs uppercase tracking-wide text-slate-400">
                Session Metrics
              </h3>
              <div className="mt-3 grid grid-cols-2 gap-3 text-sm">
                <Metric label="Open" value={formatPrice(latest?.open)} />
                <Metric label="High" value={formatPrice(latest?.high)} />
                <Metric label="Low" value={formatPrice(latest?.low)} />
                <Metric label="Volume" value={latest?.volume?.toLocaleString()} />
              </div>
            </div>
            <div className="rounded-2xl border border-white/5 bg-slate-950/30 p-4 backdrop-blur">
              <h3 className="text-xs uppercase tracking-wide text-slate-400">
                Indicator Snapshot
              </h3>
              <div className="mt-3 space-y-3 text-sm">
                <IndicatorRow
                  active={indicators.sma20}
                  label="Simple Moving Average (20)"
                  value={indicatorPayload.sma20?.at(-1)?.value}
                  onToggle={() => toggleIndicator("sma20")}
                />
                <IndicatorRow
                  active={indicators.ema50}
                  label="Exponential Moving Average (50)"
                  value={indicatorPayload.ema50?.at(-1)?.value}
                  onToggle={() => toggleIndicator("ema50")}
                />
                <IndicatorRow
                  active={indicators.volume}
                  label="Volume"
                  value={indicatorPayload.volume?.at(-1)?.value}
                  onToggle={() => toggleIndicator("volume")}
                />
              </div>
            </div>
            <div className="rounded-2xl border border-white/5 bg-slate-950/30 p-4 backdrop-blur">
              <h3 className="text-xs uppercase tracking-wide text-slate-400">
                Market Pulse
              </h3>
              <div className="mt-3 space-y-3 text-sm">
                <PulseRow label="Volatility Index" value="Moderate" />
                <PulseRow label="Momentum" value="Bullish" accent="text-emerald-300" />
                <PulseRow label="Liquidity" value="Elevated" accent="text-sky-300" />
                <PulseRow label="Sentiment" value="Neutral" accent="text-amber-300" />
              </div>
            </div>
          </div>
        </section>

        <aside className="hidden w-80 shrink-0 border-l border-white/5 bg-slate-950/30 p-4 backdrop-blur xl:block">
          <h2 className="text-sm font-semibold uppercase tracking-wide text-slate-400">
            Multi-Asset Heatmap
          </h2>
          <div className="mt-4 grid grid-cols-2 gap-3">
            {SYMBOLS.slice(0, 8).map((item, index) => (
              <button
                key={`${item.symbol}-${index}`}
                onClick={() => setSymbol(item.symbol, item.exchange)}
                className={`flex flex-col gap-1 rounded-xl border border-white/5 px-3 py-2 text-left transition ${
                  symbol === item.symbol ? "bg-sky-500/15 text-sky-100" : "bg-white/5 hover:bg-white/10"
                }`}
              >
                <span className="text-sm font-semibold">{item.symbol}</span>
                <span className="text-xs text-slate-400">{item.exchange}</span>
                <span
                  className={`text-xs font-semibold ${
                    index % 2 === 0 ? "text-emerald-300" : "text-rose-300"
                  }`}
                >
                  {index % 2 === 0 ? "+1.45%" : "-0.73%"}
                </span>
              </button>
            ))}
          </div>
        </aside>
      </main>
    </div>
  );
}

function Metric({ label, value }: { label: string; value: string | number | undefined }) {
  return (
    <div>
      <p className="text-xs uppercase tracking-wide text-slate-500">{label}</p>
      <p className="mt-1 text-base font-semibold text-slate-100">
        {value ?? "--"}
      </p>
    </div>
  );
}

function IndicatorRow({
  label,
  value,
  active,
  onToggle,
}: {
  label: string;
  value: number | undefined;
  active: boolean;
  onToggle: () => void;
}) {
  return (
    <div className="flex items-center justify-between rounded-xl border border-white/5 bg-white/5 px-3 py-2">
      <div>
        <p className="text-xs uppercase tracking-wide text-slate-400">{label}</p>
        <p className="text-base font-medium text-slate-100">
          {value ? formatPrice(value) : "--"}
        </p>
      </div>
      <button
        onClick={onToggle}
        className={`rounded-full px-3 py-1 text-xs font-semibold uppercase tracking-wide transition ${
          active ? "bg-emerald-500/20 text-emerald-200" : "bg-white/10 text-slate-400 hover:bg-white/20"
        }`}
      >
        {active ? "On" : "Off"}
      </button>
    </div>
  );
}

function PulseRow({
  label,
  value,
  accent,
}: {
  label: string;
  value: string;
  accent?: string;
}) {
  return (
    <div className="flex items-center justify-between rounded-xl border border-white/5 bg-white/5 px-3 py-2">
      <p className="text-xs uppercase tracking-wide text-slate-400">{label}</p>
      <span className={`text-sm font-semibold ${accent ?? "text-slate-200"}`}>
        {value}
      </span>
    </div>
  );
}

function CandlestickIcon() {
  return (
    <svg width="16" height="16" viewBox="0 0 24 24" fill="none">
      <rect x="4" y="5" width="4" height="12" rx="1.5" className="fill-current opacity-80" />
      <path d="M6 3v18" stroke="currentColor" strokeWidth="1.5" strokeLinecap="round" />
      <rect x="10" y="8" width="4" height="9" rx="1.5" className="fill-current opacity-50" />
      <path d="M12 6v14" stroke="currentColor" strokeWidth="1.5" strokeLinecap="round" />
      <rect x="16" y="4" width="4" height="14" rx="1.5" className="fill-current opacity-80" />
      <path d="M18 2v20" stroke="currentColor" strokeWidth="1.5" strokeLinecap="round" />
    </svg>
  );
}

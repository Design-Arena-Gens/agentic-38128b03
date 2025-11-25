import { NextResponse } from "next/server";
import { binanceIntervalFromTimeframe } from "@/lib/timeframes";

interface BinanceCandle {
  0: number;
  1: string;
  2: string;
  3: string;
  4: string;
  5: string;
}

interface CandleDTO {
  time: number;
  open: number;
  high: number;
  low: number;
  close: number;
  volume: number;
}

function yahooRangeFromInterval(interval: string) {
  switch (interval) {
    case "1m":
    case "3m":
    case "5m":
      return "3d";
    case "15m":
    case "30m":
      return "1mo";
    case "1h":
    case "2h":
    case "4h":
      return "3mo";
    case "1d":
      return "1y";
    case "1w":
      return "5y";
    default:
      return "6mo";
  }
}

async function fetchCryptoCandles(
  symbol: string,
  interval: string,
  limit: number,
): Promise<CandleDTO[]> {
  const params = new URLSearchParams({
    symbol: symbol.toUpperCase(),
    interval,
    limit: String(limit),
  });
  const response = await fetch(
    `https://api.binance.com/api/v3/klines?${params.toString()}`,
    { next: { revalidate: 10 } },
  );
  if (!response.ok) {
    throw new Error(`Binance error: ${response.statusText}`);
  }
  const raw: BinanceCandle[] = await response.json();
  return raw.map((item) => ({
    time: Math.floor(item[0] / 1000),
    open: parseFloat(item[1]),
    high: parseFloat(item[2]),
    low: parseFloat(item[3]),
    close: parseFloat(item[4]),
    volume: parseFloat(item[5]),
  }));
}

async function fetchYahooCandles(symbol: string, interval: string): Promise<CandleDTO[]> {
  const params = new URLSearchParams({
    interval,
    range: yahooRangeFromInterval(interval),
  });
  const response = await fetch(
    `https://query1.finance.yahoo.com/v8/finance/chart/${encodeURIComponent(symbol)}?${params.toString()}`,
    {
      headers: {
        "User-Agent": "Mozilla/5.0",
      },
      next: { revalidate: 60 },
    },
  );
  if (!response.ok) {
    throw new Error(`Yahoo Finance error: ${response.statusText}`);
  }
  const json = await response.json();
  const result = json?.chart?.result?.[0];
  if (!result) {
    throw new Error("No data from Yahoo Finance");
  }
  const { timestamp, indicators } = result;
  const quote = indicators?.quote?.[0];
  if (!timestamp || !quote) {
    throw new Error("Malformed Yahoo response");
  }
  const volume = quote.volume ?? [];
  const open = quote.open ?? [];
  const high = quote.high ?? [];
  const low = quote.low ?? [];
  const close = quote.close ?? [];

  return timestamp
    .map((time: number, idx: number) => ({
      time,
      open: open[idx] ?? close[idx],
      high: high[idx] ?? close[idx],
      low: low[idx] ?? close[idx],
      close: close[idx],
      volume: volume[idx] ?? 0,
    }))
    .filter(
      (item: { close: number | null }): item is CandleDTO => item.close !== null,
    );
}

export async function GET(request: Request) {
  try {
    const { searchParams } = new URL(request.url);
    const symbol = searchParams.get("symbol")?.toUpperCase() ?? "BTCUSDT";
    const exchange = searchParams.get("exchange")?.toUpperCase() ?? "BINANCE";
    const timeframeParam = searchParams.get("timeframe") as
      | Parameters<typeof binanceIntervalFromTimeframe>[0]
      | undefined;
    const limit = Number(searchParams.get("limit") ?? 500);

    const timeframe = timeframeParam ?? "1h";
    const interval =
      searchParams.get("interval") ?? binanceIntervalFromTimeframe(timeframe);

    let candles: CandleDTO[];
    if (exchange === "BINANCE" || symbol.endsWith("USDT")) {
      candles = await fetchCryptoCandles(symbol, interval, limit);
    } else {
      candles = await fetchYahooCandles(symbol, interval);
    }

    const sorted = [...candles].sort((a, b) => a.time - b.time);

    return NextResponse.json({ candles: sorted });
  } catch (error) {
    console.error(error);
    return NextResponse.json(
      { error: (error as Error).message },
      { status: 500 },
    );
  }
}

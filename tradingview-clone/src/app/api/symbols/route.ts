import { NextResponse } from "next/server";
import { searchSymbols } from "@/lib/symbols";

export const dynamic = "force-dynamic";

export async function GET(request: Request) {
  const { searchParams } = new URL(request.url);
  const query = searchParams.get("q") ?? "";
  const results = searchSymbols(query).map((item) => ({
    ...item,
    label: `${item.symbol} · ${item.exchange}`,
  }));
  return NextResponse.json({ items: results });
}

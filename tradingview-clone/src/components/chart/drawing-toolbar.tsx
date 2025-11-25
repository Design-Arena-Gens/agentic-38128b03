"use client";

import {
  ArrowUpRight,
  Highlighter,
  LineChart,
  Minus,
  MousePointer2,
  Pencil,
  Ruler,
  Square,
  Trash,
} from "lucide-react";
import { useDrawingStore } from "@/store/drawing-store";

const COLOR_PRESETS = [
  "#38bdf8",
  "#f97316",
  "#facc15",
  "#22c55e",
  "#f472b6",
  "#c084fc",
];

export function DrawingToolbar() {
  const {
    activeTool,
    activeColor,
    lineWidth,
    opacity,
    setTool,
    setColor,
    setLineWidth,
    setOpacity,
    clear,
    shapes,
  } = useDrawingStore();

  return (
    <div className="glass pointer-events-auto flex flex-col gap-2 rounded-2xl p-2 text-xs text-slate-200 shadow-xl shadow-slate-900/30">
      <button
        onClick={() => setTool("cursor")}
        className={`flex h-9 w-9 items-center justify-center rounded-lg transition ${
          activeTool === "cursor"
            ? "bg-sky-500/20 text-sky-300"
            : "hover:bg-white/10"
        }`}
      >
        <MousePointer2 size={16} />
      </button>

      <div className="h-[1px] w-full bg-white/10" />

      <button
        onClick={() => setTool("trend-line")}
        className={`flex h-9 w-9 items-center justify-center rounded-lg transition ${
          activeTool === "trend-line"
            ? "bg-sky-500/20 text-sky-300"
            : "hover:bg-white/10"
        }`}
      >
        <Ruler size={16} />
      </button>
      <button
        onClick={() => setTool("horizontal-line")}
        className={`flex h-9 w-9 items-center justify-center rounded-lg transition ${
          activeTool === "horizontal-line"
            ? "bg-sky-500/20 text-sky-300"
            : "hover:bg-white/10"
        }`}
      >
        <Minus size={16} />
      </button>
      <button
        onClick={() => setTool("ray")}
        className={`flex h-9 w-9 items-center justify-center rounded-lg transition ${
          activeTool === "ray"
            ? "bg-sky-500/20 text-sky-300"
            : "hover:bg-white/10"
        }`}
      >
        <ArrowUpRight size={16} />
      </button>
      <button
        onClick={() => setTool("rectangle")}
        className={`flex h-9 w-9 items-center justify-center rounded-lg transition ${
          activeTool === "rectangle"
            ? "bg-sky-500/20 text-sky-300"
            : "hover:bg-white/10"
        }`}
      >
        <Square size={16} />
      </button>
      <button
        onClick={() => setTool("brush")}
        className={`flex h-9 w-9 items-center justify-center rounded-lg transition ${
          activeTool === "brush"
            ? "bg-sky-500/20 text-sky-300"
            : "hover:bg-white/10"
        }`}
      >
        <Pencil size={16} />
      </button>

      <div className="h-[1px] w-full bg-white/10" />

      <div className="flex flex-col gap-1">
        {COLOR_PRESETS.map((color) => (
          <button
            key={color}
            onClick={() => setColor(color)}
            className={`h-7 w-7 rounded-full border border-white/20 transition ${
              activeColor === color ? "ring-2 ring-sky-400 ring-offset-2 ring-offset-slate-900" : ""
            }`}
            style={{ backgroundColor: color }}
            aria-label={`Drawing color ${color}`}
          />
        ))}
      </div>

      <div className="flex flex-col gap-2 rounded-xl border border-white/5 bg-white/5 p-2">
        <label className="flex items-center gap-2 text-[0.7rem] uppercase tracking-wide text-slate-400">
          <Highlighter size={14} />
          Width
        </label>
        <input
          type="range"
          min={1}
          max={8}
          value={lineWidth}
          onChange={(event) => setLineWidth(Number(event.target.value))}
          className="accent-sky-400"
        />
        <label className="mt-2 flex items-center gap-2 text-[0.7rem] uppercase tracking-wide text-slate-400">
          <LineChart size={14} />
          Opacity
        </label>
        <input
          type="range"
          min={0.1}
          max={1}
          step={0.1}
          value={opacity}
          onChange={(event) => setOpacity(Number(event.target.value))}
          className="accent-sky-400"
        />
      </div>

      <button
        onClick={() => clear()}
        className="mt-2 flex h-9 w-full items-center justify-center gap-2 rounded-lg bg-red-500/20 text-red-300 transition hover:bg-red-500/30"
        disabled={!shapes.length}
      >
        <Trash size={14} />
      </button>
    </div>
  );
}

"use client";

import { useCallback, useEffect, useMemo, useRef } from "react";
import type { Coordinate, IChartApi, ISeriesApi } from "lightweight-charts";
import {
  type DrawingPoint,
  type DrawingShape,
  useDrawingStore,
} from "@/store/drawing-store";

type PrimarySeries =
  | ISeriesApi<"Candlestick">
  | ISeriesApi<"Area">
  | ISeriesApi<"Line">
  | ISeriesApi<"Bar">;

type CanvasPoint = {
  x: Coordinate;
  y: Coordinate;
};

interface DrawingCanvasProps {
  chart: IChartApi | null;
  series: PrimarySeries | null;
  interactive?: boolean;
}

function projectPoint(
  chart: IChartApi,
  series: PrimarySeries,
  point: DrawingPoint,
): CanvasPoint | null {
  const x = chart.timeScale().logicalToCoordinate(point.logical);
  const y = series.priceToCoordinate(point.price);
  if (x === null || y === null) return null;
  return { x, y };
}

function resolvePoint(
  event: PointerEvent,
  chart: IChartApi,
  series: PrimarySeries,
  canvas: HTMLCanvasElement,
) {
  const rect = canvas.getBoundingClientRect();
  const x = event.clientX - rect.left;
  const y = event.clientY - rect.top;
  const logical = chart.timeScale().coordinateToLogical(x);
  const price = series.coordinateToPrice(y);
  if (logical === null || price === undefined || price === null) return null;
  return { logical, price };
}

function drawShape(
  ctx: CanvasRenderingContext2D,
  chart: IChartApi,
  series: PrimarySeries,
  shape: DrawingShape,
  devicePixelRatio: number,
) {
  const projected = shape.points
    .map((point) => projectPoint(chart, series, point))
    .filter((point): point is CanvasPoint => point !== null);
  if (!projected.length) return;

  ctx.save();
  ctx.globalAlpha = shape.opacity ?? 1;
  ctx.lineWidth = (shape.lineWidth ?? 2) * devicePixelRatio;
  ctx.strokeStyle = shape.color;
  ctx.fillStyle = shape.color;

  switch (shape.type) {
    case "trend-line":
      if (projected.length < 2) break;
      ctx.beginPath();
      ctx.moveTo(
        Number(projected[0].x) * devicePixelRatio,
        Number(projected[0].y) * devicePixelRatio,
      );
      ctx.lineTo(
        Number(projected[1].x) * devicePixelRatio,
        Number(projected[1].y) * devicePixelRatio,
      );
      ctx.stroke();
      break;
    case "horizontal-line": {
      const y = Number(projected[0].y) * devicePixelRatio;
      ctx.beginPath();
      ctx.moveTo(0, y);
      ctx.lineTo(ctx.canvas.width, y);
      ctx.stroke();
      break;
    }
    case "ray":
      if (projected.length < 2) break;
      ctx.beginPath();
      ctx.moveTo(
        Number(projected[0].x) * devicePixelRatio,
        Number(projected[0].y) * devicePixelRatio,
      );
      // extend ray to far right
      const dx = Number(projected[1].x) - Number(projected[0].x);
      const dy = Number(projected[1].y) - Number(projected[0].y);
      const length = Math.hypot(dx, dy) || 1;
      const dirX = (dx / length) * 5000;
      const dirY = (dy / length) * 5000;
      ctx.lineTo(
        (Number(projected[0].x) + dirX) * devicePixelRatio,
        (Number(projected[0].y) + dirY) * devicePixelRatio,
      );
      ctx.stroke();
      break;
    case "rectangle":
      if (projected.length < 2) break;
      ctx.beginPath();
      const start = projected[0];
      const end = projected[1];
      const left = Math.min(Number(start.x), Number(end.x)) * devicePixelRatio;
      const top = Math.min(Number(start.y), Number(end.y)) * devicePixelRatio;
      const width =
        Math.abs(Number(end.x) - Number(start.x)) * devicePixelRatio;
      const height =
        Math.abs(Number(end.y) - Number(start.y)) * devicePixelRatio;
      ctx.globalAlpha = (shape.opacity ?? 0.35) * 0.65;
      ctx.fillRect(left, top, width, height);
      ctx.globalAlpha = shape.opacity ?? 1;
      ctx.strokeRect(left, top, width, height);
      break;
    case "brush":
      ctx.beginPath();
      projected.forEach((point, idx) => {
        const x = Number(point.x) * devicePixelRatio;
        const y = Number(point.y) * devicePixelRatio;
        if (idx === 0) ctx.moveTo(x, y);
        else ctx.lineTo(x, y);
      });
      ctx.stroke();
      break;
  }
  ctx.restore();
}

export function DrawingCanvas({
  chart,
  series,
  interactive = true,
}: DrawingCanvasProps) {
  const canvasRef = useRef<HTMLCanvasElement | null>(null);
  const devicePixelRatio = typeof window !== "undefined" ? window.devicePixelRatio : 1;
  const { shapes, activeTool, activeColor, lineWidth, opacity, addShape, setTool } =
    useDrawingStore();
  const draftRef = useRef<DrawingShape | null>(null);
  const isPointerDown = useRef(false);

  const canvasClassName = useMemo(
    () => "pointer-events-auto absolute inset-0 h-full w-full touch-none",
    [],
  );

  const render = useCallback(() => {
    const canvas = canvasRef.current;
    if (!canvas || !chart || !series) return;
    const ctx = canvas.getContext("2d");
    if (!ctx) return;
    ctx.clearRect(0, 0, canvas.width, canvas.height);
    shapes.forEach((shape) =>
      drawShape(ctx, chart, series, shape, devicePixelRatio),
    );
    if (draftRef.current) {
      drawShape(ctx, chart, series, draftRef.current, devicePixelRatio);
    }
  }, [chart, series, devicePixelRatio, shapes]);

  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas || !chart || !series) return;

    const resize = () => {
      const rect = canvas.parentElement?.getBoundingClientRect();
      if (!rect) return;
      canvas.width = rect.width * devicePixelRatio;
      canvas.height = rect.height * devicePixelRatio;
      canvas.style.width = `${rect.width}px`;
      canvas.style.height = `${rect.height}px`;
      render();
    };

    const observer = new ResizeObserver(resize);
    if (canvas.parentElement) {
      observer.observe(canvas.parentElement);
    }
    resize();

    return () => observer.disconnect();
  }, [chart, series, devicePixelRatio, render]);

  useEffect(() => {
    render();
  }, [render]);

  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas || !chart || !series) return;
    if (!interactive) return;

    const handlePointerDown = (event: PointerEvent) => {
      if (activeTool === "cursor") return;
      const resolved = resolvePoint(event, chart, series, canvas);
      if (!resolved) return;
      isPointerDown.current = true;
      canvas.setPointerCapture(event.pointerId);
      const base: DrawingShape = {
        id: "draft",
        type: activeTool,
        color: activeColor,
        lineWidth,
        opacity,
        points: [resolved],
      };
      draftRef.current = base;
      render();
    };

    const handlePointerMove = (event: PointerEvent) => {
      if (!isPointerDown.current || !draftRef.current) return;
      const resolved = resolvePoint(event, chart, series, canvas);
      if (!resolved) return;
      const current = draftRef.current;
      if (current.type === "brush") {
        current.points = [...current.points, resolved];
      } else if (current.type === "horizontal-line") {
        current.points = [
          current.points[0],
          { logical: resolved.logical, price: current.points[0].price },
        ];
      } else {
        current.points = [current.points[0], resolved];
      }
      draftRef.current = { ...current };
      render();
    };

    const handlePointerUp = (event: PointerEvent) => {
      if (!isPointerDown.current || !draftRef.current) return;
      const draft = draftRef.current;
      isPointerDown.current = false;
      canvas.releasePointerCapture(event.pointerId);
      if (draft.points.length < 2 && draft.type !== "horizontal-line") {
        draftRef.current = null;
        render();
        return;
      }
      const payload = {
        type: draft.type,
        color: draft.color,
        lineWidth: draft.lineWidth,
        opacity: draft.opacity,
        points: draft.points.map((point) => ({ ...point })),
      };
      addShape(payload);
      draftRef.current = null;
      setTimeout(render, 0);
    };

    canvas.addEventListener("pointerdown", handlePointerDown);
    canvas.addEventListener("pointermove", handlePointerMove);
    window.addEventListener("pointerup", handlePointerUp);

    return () => {
      canvas.removeEventListener("pointerdown", handlePointerDown);
      canvas.removeEventListener("pointermove", handlePointerMove);
      window.removeEventListener("pointerup", handlePointerUp);
    };
  }, [
    chart,
    series,
    interactive,
    activeTool,
    activeColor,
    lineWidth,
    opacity,
    addShape,
    devicePixelRatio,
    render,
  ]);

  useEffect(() => {
    if (!interactive) {
      setTool("cursor");
    }
  }, [interactive, setTool]);

  return (
    <canvas
      ref={canvasRef}
      className={canvasClassName}
      style={{ pointerEvents: activeTool === "cursor" ? "none" : "auto" }}
    />
  );
}

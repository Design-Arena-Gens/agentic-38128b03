import type { Logical } from "lightweight-charts";
import { nanoid } from "nanoid";
import { create } from "zustand";

export type DrawingTool =
  | "cursor"
  | "trend-line"
  | "horizontal-line"
  | "ray"
  | "rectangle"
  | "brush";

export interface DrawingPoint {
  logical: Logical;
  price: number;
}

export interface DrawingShape {
  id: string;
  type: Exclude<DrawingTool, "cursor">;
  color: string;
  points: DrawingPoint[];
  opacity?: number;
  lineWidth?: number;
}

interface DrawingStore {
  activeTool: DrawingTool;
  activeColor: string;
  lineWidth: number;
  opacity: number;
  shapes: DrawingShape[];
  setTool: (tool: DrawingTool) => void;
  setColor: (color: string) => void;
  setLineWidth: (width: number) => void;
  setOpacity: (value: number) => void;
  addShape: (shape: Omit<DrawingShape, "id">) => string;
  updateShape: (id: string, shape: Partial<DrawingShape>) => void;
  removeShape: (id: string) => void;
  clear: () => void;
}

export const useDrawingStore = create<DrawingStore>((set) => ({
  activeTool: "cursor",
  activeColor: "#38bdf8",
  lineWidth: 2,
  opacity: 1,
  shapes: [],
  setTool: (tool) => set(() => ({ activeTool: tool })),
  setColor: (color) => set(() => ({ activeColor: color })),
  setLineWidth: (lineWidth) => set(() => ({ lineWidth })),
  setOpacity: (opacity) => set(() => ({ opacity })),
  addShape: (shape) => {
    const id = nanoid();
    set((state) => ({
      shapes: [...state.shapes, { ...shape, id }],
    }));
    return id;
  },
  updateShape: (id, update) =>
    set((state) => ({
      shapes: state.shapes.map((shape) =>
        shape.id === id ? { ...shape, ...update } : shape,
      ),
    })),
  removeShape: (id) =>
    set((state) => ({
      shapes: state.shapes.filter((shape) => shape.id !== id),
    })),
  clear: () => set(() => ({ shapes: [], activeTool: "cursor" })),
}));

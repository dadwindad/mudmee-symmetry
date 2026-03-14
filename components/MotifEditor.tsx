'use client';

import React, { useRef, useState, useEffect } from 'react';
import { Path, Point, SymmetryGroup } from '../lib/types';
import { v4 as uuidv4 } from 'uuid';
import { drawSymmetryAxes } from '../lib/symmetry';

interface MotifEditorProps {
  paths: Path[];
  setPaths: React.Dispatch<React.SetStateAction<Path[]>>;
  symmetry: SymmetryGroup;
  cols: number;
  rows: number;
  activeColor: string;
  drawMode: 'freehand' | 'pixel';
  tracingImage?: string | null;
  showSymmetryAxes?: boolean;
  width?: number;
  height?: number;
}

export default function MotifEditor({
  paths,
  setPaths,
  symmetry,
  cols,
  rows,
  activeColor,
  drawMode,
  tracingImage,
  showSymmetryAxes = false,
  width = 300,
  height = 300,
}: MotifEditorProps) {
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const [isDrawing, setIsDrawing] = useState(false);
  const [currentPath, setCurrentPath] = useState<Path | null>(null);

  const cellWidth = width / cols;
  const cellHeight = height / rows;

  const redraw = () => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext('2d');
    if (!ctx) return;

    ctx.clearRect(0, 0, width, height);

    if (tracingImage) {
      const img = new Image();
      img.src = tracingImage;
      ctx.globalAlpha = 0.3;
      ctx.drawImage(img, 0, 0, width, height);
      ctx.globalAlpha = 1.0;
    }

    // Draw Grid
    ctx.strokeStyle = 'rgba(0,0,0,0.1)';
    ctx.lineWidth = 1;
    for (let i = 0; i <= cols; i++) {
      ctx.beginPath();
      ctx.moveTo(i * cellWidth, 0);
      ctx.lineTo(i * cellWidth, height);
      ctx.stroke();
    }
    for (let j = 0; j <= rows; j++) {
      ctx.beginPath();
      ctx.moveTo(0, j * cellHeight);
      ctx.lineTo(width, j * cellHeight);
      ctx.stroke();
    }

    if (showSymmetryAxes) {
      drawSymmetryAxes(ctx, symmetry, width, height, width, height, 0, 0);
    }

    const allPaths = currentPath ? [...paths, currentPath] : paths;

    allPaths.forEach((path) => {
      if (path.points.length === 0) return;

      if (path.type === 'pixel') {
        ctx.fillStyle = path.color;
        path.points.forEach((p) => {
          ctx.fillRect(p.x * cellWidth, p.y * cellHeight, cellWidth, cellHeight);
        });
      } else {
        ctx.beginPath();
        ctx.moveTo(path.points[0].x, path.points[0].y);
        for (let i = 1; i < path.points.length; i++) {
          ctx.lineTo(path.points[i].x, path.points[i].y);
        }
        ctx.strokeStyle = path.color;
        ctx.lineWidth = path.width || 4;
        ctx.lineCap = 'round';
        ctx.lineJoin = 'round';
        ctx.stroke();
      }
    });
  };

  useEffect(() => {
    redraw();
  }, [paths, currentPath, symmetry, cols, rows, tracingImage, showSymmetryAxes]);

  const getCoordinates = (e: React.PointerEvent<HTMLCanvasElement>): Point => {
    const canvas = canvasRef.current;
    if (!canvas) return { x: 0, y: 0 };
    const rect = canvas.getBoundingClientRect();
    return {
      x: e.clientX - rect.left,
      y: e.clientY - rect.top,
    };
  };

  const handlePointerDown = (e: React.PointerEvent<HTMLCanvasElement>) => {
    setIsDrawing(true);
    const point = getCoordinates(e);

    if (drawMode === 'pixel') {
      const col = Math.floor(point.x / cellWidth);
      const row = Math.floor(point.y / cellHeight);
      setCurrentPath({
        id: uuidv4(),
        color: activeColor,
        points: [{ x: col, y: row }],
        type: 'pixel',
      });
    } else {
      setCurrentPath({
        id: uuidv4(),
        color: activeColor,
        points: [point],
        type: 'freehand',
        width: 4,
      });
    }
  };

  const handlePointerMove = (e: React.PointerEvent<HTMLCanvasElement>) => {
    if (!isDrawing || !currentPath) return;
    const point = getCoordinates(e);

    if (drawMode === 'pixel') {
      const col = Math.floor(point.x / cellWidth);
      const row = Math.floor(point.y / cellHeight);
      
      // Only add if it's a new cell
      const lastPoint = currentPath.points[currentPath.points.length - 1];
      if (lastPoint.x !== col || lastPoint.y !== row) {
        setCurrentPath((prev) => {
          if (!prev) return null;
          return { ...prev, points: [...prev.points, { x: col, y: row }] };
        });
      }
    } else {
      setCurrentPath((prev) => {
        if (!prev) return null;
        return { ...prev, points: [...prev.points, point] };
      });
    }
  };

  const handlePointerUp = () => {
    if (isDrawing && currentPath) {
      setPaths((prev) => [...prev, currentPath]);
      setCurrentPath(null);
    }
    setIsDrawing(false);
  };

  return (
    <div className="flex flex-col items-center">
      <canvas
        ref={canvasRef}
        width={width}
        height={height}
        className="border-2 border-stone-300 bg-white shadow-sm cursor-crosshair touch-none"
        onPointerDown={handlePointerDown}
        onPointerMove={handlePointerMove}
        onPointerUp={handlePointerUp}
        onPointerCancel={handlePointerUp}
        onPointerLeave={handlePointerUp}
      />
    </div>
  );
}

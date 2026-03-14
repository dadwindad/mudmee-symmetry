'use client';

import React, { useRef, useEffect } from 'react';
import { Path, SymmetryGroup } from '../lib/types';
import { applySymmetry, drawGrid, drawSymmetryAxes } from '../lib/symmetry';

interface SymmetryPreviewProps {
  paths: Path[];
  symmetry: SymmetryGroup;
  cols: number;
  rows: number;
  offsetX: number;
  offsetY: number;
  showGrid: boolean;
  showSymmetryAxes?: boolean;
  width?: number;
  height?: number;
  motifWidth?: number;
  motifHeight?: number;
  scale?: number;
  rotation?: number;
}

export default function SymmetryPreview({
  paths,
  symmetry,
  cols,
  rows,
  offsetX,
  offsetY,
  showGrid,
  showSymmetryAxes = false,
  width = 600,
  height = 600,
  motifWidth = 300,
  motifHeight = 300,
  scale = 1,
  rotation = 0,
}: SymmetryPreviewProps) {
  const canvasRef = useRef<HTMLCanvasElement>(null);

  const cellWidth = motifWidth / cols;
  const cellHeight = motifHeight / rows;

  const redraw = () => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext('2d');
    if (!ctx) return;

    ctx.clearRect(0, 0, width, height);

    ctx.save();
    ctx.translate(width / 2, height / 2);
    ctx.rotate((rotation * Math.PI) / 180);
    ctx.scale(scale, scale);
    ctx.translate(-width / 2, -height / 2);

    if (showGrid) {
      drawGrid(ctx, motifWidth, width, height, offsetX, offsetY);
    }

    applySymmetry(
      ctx,
      symmetry,
      motifWidth,
      motifHeight,
      width,
      height,
      offsetX,
      offsetY,
      () => {
        // Draw the motif
        paths.forEach((path) => {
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
      }
    );

    if (showSymmetryAxes) {
      drawSymmetryAxes(
        ctx,
        symmetry,
        motifWidth,
        motifHeight,
        width,
        height,
        offsetX,
        offsetY
      );
    }

    ctx.restore();
  };

  useEffect(() => {
    redraw();
  }, [paths, symmetry, cols, rows, offsetX, offsetY, showGrid, showSymmetryAxes, scale, rotation]);

  return (
    <div className="relative overflow-hidden w-full h-full">
      <canvas id="symmetry-preview-canvas" ref={canvasRef} width={width} height={height} className="block" />
    </div>
  );
}

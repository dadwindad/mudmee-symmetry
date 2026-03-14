'use client';

import React, { useEffect, useRef, useState, useMemo } from 'react';
import { Canvas } from '@react-three/fiber';
import { OrbitControls } from '@react-three/drei';
import * as THREE from 'three';
import { Path, SymmetryGroup } from '../lib/types';
import { applySymmetry } from '../lib/symmetry';

interface ThreePreviewProps {
  bodyPaths: Path[];
  borderPaths: Path[];
  bodySymmetry: SymmetryGroup;
  borderSymmetry: SymmetryGroup;
  bodyCols: number;
  bodyRows: number;
  borderCols: number;
  borderRows: number;
}

export default function ThreePreview({
  bodyPaths,
  borderPaths,
  bodySymmetry,
  borderSymmetry,
  bodyCols,
  bodyRows,
  borderCols,
  borderRows,
}: ThreePreviewProps) {
  const [texture, setTexture] = useState<THREE.CanvasTexture | null>(null);

  const motifWidth = 300;
  const motifHeight = 300;

  useEffect(() => {
    // Generate combined texture
    const canvas = document.createElement('canvas');
    const width = 1024;
    const bodyHeight = 768;
    const borderHeight = 256;
    canvas.width = width;
    canvas.height = bodyHeight + borderHeight;
    const ctx = canvas.getContext('2d');

    if (ctx) {
      // Draw Body
      ctx.fillStyle = '#ffffff';
      ctx.fillRect(0, 0, width, bodyHeight + borderHeight);

      const bodyCellWidth = motifWidth / bodyCols;
      const bodyCellHeight = motifHeight / bodyRows;

      applySymmetry(ctx, bodySymmetry, motifWidth, motifHeight, width, bodyHeight, 0, 0, () => {
        bodyPaths.forEach((path) => {
          if (path.points.length === 0) return;
          if (path.type === 'pixel') {
            ctx.fillStyle = path.color;
            path.points.forEach((p) => {
              ctx.fillRect(p.x * bodyCellWidth, p.y * bodyCellHeight, bodyCellWidth, bodyCellHeight);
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
      });

      // Draw Border
      ctx.save();
      ctx.translate(0, bodyHeight);
      
      const borderCellWidth = motifWidth / borderCols;
      const borderCellHeight = motifHeight / borderRows;

      applySymmetry(ctx, borderSymmetry, motifWidth, motifHeight, width, borderHeight, 0, 0, () => {
        borderPaths.forEach((path) => {
          if (path.points.length === 0) return;
          if (path.type === 'pixel') {
            ctx.fillStyle = path.color;
            path.points.forEach((p) => {
              ctx.fillRect(p.x * borderCellWidth, p.y * borderCellHeight, borderCellWidth, borderCellHeight);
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
      });
      ctx.restore();

      const tex = new THREE.CanvasTexture(canvas);
      tex.wrapS = THREE.RepeatWrapping;
      tex.wrapT = THREE.RepeatWrapping;
      tex.repeat.set(2, 1); // Wrap around the cylinder twice
      setTexture(tex);
    }
  }, [bodyPaths, borderPaths, bodySymmetry, borderSymmetry, bodyCols, bodyRows, borderCols, borderRows]);

  // Create a female lower body shape using LatheGeometry
  const lathePoints = useMemo(() => {
    const points = [];
    // Points defining the profile of a female lower body (waist to ankles)
    // x is radius, y is height
    points.push(new THREE.Vector2(1.2, 2.5));   // Waist
    points.push(new THREE.Vector2(1.4, 2.0));   // High hip
    points.push(new THREE.Vector2(1.6, 1.0));   // Hips
    points.push(new THREE.Vector2(1.5, 0.0));   // Thighs
    points.push(new THREE.Vector2(1.3, -1.0));  // Knees
    points.push(new THREE.Vector2(1.2, -2.0));  // Calves
    points.push(new THREE.Vector2(1.3, -2.5));  // Ankles
    return points;
  }, []);

  return (
    <div className="w-full h-[600px] bg-stone-200 rounded-xl overflow-hidden shadow-inner">
      <Canvas camera={{ position: [0, 0, 8], fov: 45 }}>
        <ambientLight intensity={0.5} />
        <directionalLight position={[10, 10, 5]} intensity={1} />
        <directionalLight position={[-10, -10, -5]} intensity={0.5} />
        
        {texture && (
          <mesh position={[0, 0, 0]}>
            <latheGeometry args={[lathePoints, 64]} />
            <meshStandardMaterial map={texture} side={THREE.DoubleSide} />
          </mesh>
        )}
        
        <OrbitControls
          enablePan={false}
          minDistance={4}
          maxDistance={12}
          maxPolarAngle={Math.PI / 2 + 0.2} // Don't allow looking from completely underneath
          minPolarAngle={Math.PI / 4}
        />
      </Canvas>
    </div>
  );
}


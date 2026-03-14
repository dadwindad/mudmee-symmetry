'use client';

import React, { useState, useEffect } from 'react';
import { Download, Upload, Image as ImageIcon, Box, Layers, Palette, Settings, Info, Grid, PenTool, Save, Trash2, Image as ImageIcon2, Hand, ZoomIn, ZoomOut, RotateCcw, RotateCw, RefreshCw, Search, Download as DownloadIcon, Crosshair, Undo, Redo } from 'lucide-react';
import MotifEditor from '../components/MotifEditor';
import SymmetryPreview from '../components/SymmetryPreview';
import AssembleView from '../components/AssembleView';
import ThreePreview from '../components/ThreePreview';
import { Path, SymmetryGroup, Metadata, Project, GalleryItem } from '../lib/types';
import { v4 as uuidv4 } from 'uuid';
import { applySymmetry } from '../lib/symmetry';

export default function App() {
  const [mode, setMode] = useState<'design' | 'assemble' | 'preview' | 'gallery'>('design');
  const [part, setPart] = useState<'body' | 'border'>('body');
  
  const [bodyHistory, setBodyHistory] = useState<Path[][]>([[]]);
  const [bodyHistoryStep, setBodyHistoryStep] = useState(0);
  const [borderHistory, setBorderHistory] = useState<Path[][]>([[]]);
  const [borderHistoryStep, setBorderHistoryStep] = useState(0);

  const bodyPaths = bodyHistory[bodyHistoryStep];
  const borderPaths = borderHistory[borderHistoryStep];

  const handleSetBodyPaths = (newPathsOrUpdater: React.SetStateAction<Path[]>) => {
    const currentPaths = bodyHistory[bodyHistoryStep];
    const newPaths = typeof newPathsOrUpdater === 'function' ? newPathsOrUpdater(currentPaths) : newPathsOrUpdater;
    const newHistory = bodyHistory.slice(0, bodyHistoryStep + 1);
    newHistory.push(newPaths);
    setBodyHistory(newHistory);
    setBodyHistoryStep(newHistory.length - 1);
  };

  const handleSetBorderPaths = (newPathsOrUpdater: React.SetStateAction<Path[]>) => {
    const currentPaths = borderHistory[borderHistoryStep];
    const newPaths = typeof newPathsOrUpdater === 'function' ? newPathsOrUpdater(currentPaths) : newPathsOrUpdater;
    const newHistory = borderHistory.slice(0, borderHistoryStep + 1);
    newHistory.push(newPaths);
    setBorderHistory(newHistory);
    setBorderHistoryStep(newHistory.length - 1);
  };

  const handleUndo = () => {
    if (part === 'body' && bodyHistoryStep > 0) {
      setBodyHistoryStep(s => s - 1);
    } else if (part === 'border' && borderHistoryStep > 0) {
      setBorderHistoryStep(s => s - 1);
    }
  };

  const handleRedo = () => {
    if (part === 'body' && bodyHistoryStep < bodyHistory.length - 1) {
      setBodyHistoryStep(s => s + 1);
    } else if (part === 'border' && borderHistoryStep < borderHistory.length - 1) {
      setBorderHistoryStep(s => s + 1);
    }
  };
  
  const [bodySymmetry, setBodySymmetry] = useState<SymmetryGroup>('p3');
  const [borderSymmetry, setBorderSymmetry] = useState<SymmetryGroup>('p111');
  
  const [bodyCols, setBodyCols] = useState(15);
  const [bodyRows, setBodyRows] = useState(15);
  const [borderCols, setBorderCols] = useState(15);
  const [borderRows, setBorderRows] = useState(15);

  const [drawMode, setDrawMode] = useState<'freehand' | 'pixel'>('freehand');
  
  const [offsetX, setOffsetX] = useState(0);
  const [offsetY, setOffsetY] = useState(0);
  const [showGrid, setShowGrid] = useState(true);
  const [showSymmetryAxes, setShowSymmetryAxes] = useState(false);
  
  const [colors, setColors] = useState<string[]>(['#141414', '#e11d48', '#facc15']); // Black, Rose, Yellow
  const [activeColor, setActiveColor] = useState<string>(colors[0]);
  
  const [tracingImage, setTracingImage] = useState<string | null>(null);
  
  const [zoom, setZoom] = useState(1);
  const [rotation, setRotation] = useState(0);
  const [isPanMode, setIsPanMode] = useState(false);
  const [isDraggingPreview, setIsDraggingPreview] = useState(false);
  const [lastPanPos, setLastPanPos] = useState({ x: 0, y: 0 });

  const [showExportMenu, setShowExportMenu] = useState(false);

  const exportPreview = (exportMode: 'freehand' | 'grid') => {
    const exportWidth = 1920;
    const exportHeight = 1080;
    
    const exportCanvas = document.createElement('canvas');
    exportCanvas.width = exportWidth;
    exportCanvas.height = exportHeight;
    const ctx = exportCanvas.getContext('2d');
    if (!ctx) return;

    // White background
    ctx.fillStyle = '#ffffff';
    ctx.fillRect(0, 0, exportWidth, exportHeight);

    const motifWidth = 300;
    const motifHeight = 300;
    const currentPaths = part === 'body' ? bodyPaths : borderPaths;
    const currentSymmetry = part === 'body' ? bodySymmetry : borderSymmetry;
    const cellWidth = motifWidth / currentCols;
    const cellHeight = motifHeight / currentRows;

    const drawMotif = (context: CanvasRenderingContext2D) => {
      currentPaths.forEach((path) => {
        if (path.points.length === 0) return;

        if (path.type === 'pixel') {
          context.fillStyle = path.color;
          path.points.forEach((p) => {
            context.fillRect(p.x * cellWidth, p.y * cellHeight, cellWidth, cellHeight);
          });
        } else {
          context.beginPath();
          context.moveTo(path.points[0].x, path.points[0].y);
          for (let i = 1; i < path.points.length; i++) {
            context.lineTo(path.points[i].x, path.points[i].y);
          }
          context.strokeStyle = path.color;
          context.lineWidth = path.width || 4;
          context.lineCap = 'round';
          context.lineJoin = 'round';
          context.stroke();
        }
      });
    };

    const scaledCellWidth = cellWidth * zoom;
    const scaledCellHeight = cellHeight * zoom;
    const unscaledWidth = exportWidth / zoom;
    const unscaledHeight = exportHeight / zoom;

    if (exportMode === 'grid') {
      const tempCanvas = document.createElement('canvas');
      tempCanvas.width = exportWidth;
      tempCanvas.height = exportHeight;
      const tempCtx = tempCanvas.getContext('2d');
      if (!tempCtx) return;
      
      tempCtx.fillStyle = '#ffffff';
      tempCtx.fillRect(0, 0, exportWidth, exportHeight);

      tempCtx.translate(exportWidth / 2, exportHeight / 2);
      tempCtx.rotate((rotation * Math.PI) / 180);
      tempCtx.scale(zoom, zoom);
      tempCtx.translate(-exportWidth / 2, -exportHeight / 2);
      
      applySymmetry(tempCtx, currentSymmetry, motifWidth, motifHeight, unscaledWidth, unscaledHeight, offsetX, offsetY, () => drawMotif(tempCtx));
      
      const smallWidth = Math.ceil(exportWidth / scaledCellWidth);
      const smallHeight = Math.ceil(exportHeight / scaledCellHeight);
      
      const smallCanvas = document.createElement('canvas');
      smallCanvas.width = smallWidth;
      smallCanvas.height = smallHeight;
      const smallCtx = smallCanvas.getContext('2d');
      if (!smallCtx) return;
      
      smallCtx.drawImage(tempCanvas, 0, 0, exportWidth, exportHeight, 0, 0, exportWidth / scaledCellWidth, exportHeight / scaledCellHeight);
      
      ctx.imageSmoothingEnabled = false;
      ctx.drawImage(smallCanvas, 0, 0, smallWidth, smallHeight, 0, 0, smallWidth * scaledCellWidth, smallHeight * scaledCellHeight);
    } else {
      ctx.save();
      ctx.translate(exportWidth / 2, exportHeight / 2);
      ctx.rotate((rotation * Math.PI) / 180);
      ctx.scale(zoom, zoom);
      ctx.translate(-exportWidth / 2, -exportHeight / 2);
      
      applySymmetry(ctx, currentSymmetry, motifWidth, motifHeight, unscaledWidth, unscaledHeight, offsetX, offsetY, () => drawMotif(ctx));
      ctx.restore();
    }

    // Draw grid lines
    ctx.strokeStyle = 'rgba(0,0,0,0.2)';
    ctx.lineWidth = 1;
    
    for (let x = 0; x <= exportWidth; x += scaledCellWidth) {
      ctx.beginPath();
      ctx.moveTo(x, 0);
      ctx.lineTo(x, exportHeight);
      ctx.stroke();
    }
    for (let y = 0; y <= exportHeight; y += scaledCellHeight) {
      ctx.beginPath();
      ctx.moveTo(0, y);
      ctx.lineTo(exportWidth, y);
      ctx.stroke();
    }

    const url = exportCanvas.toDataURL('image/png');
    const a = document.createElement('a');
    a.href = url;
    a.download = `${metadata.name || 'mudmee'}-${exportMode}.png`;
    a.click();
    setShowExportMenu(false);
  };

  const handlePreviewPointerDown = (e: React.PointerEvent<HTMLDivElement>) => {
    if (!isPanMode) return;
    setIsDraggingPreview(true);
    setLastPanPos({ x: e.clientX, y: e.clientY });
    e.currentTarget.setPointerCapture(e.pointerId);
  };

  const handlePreviewPointerMove = (e: React.PointerEvent<HTMLDivElement>) => {
    if (!isDraggingPreview) return;
    const dx = e.clientX - lastPanPos.x;
    const dy = e.clientY - lastPanPos.y;
    
    const rad = (-rotation * Math.PI) / 180;
    const cos = Math.cos(rad);
    const sin = Math.sin(rad);
    
    const dOffsetX = (dx / zoom) * cos - (dy / zoom) * sin;
    const dOffsetY = (dx / zoom) * sin + (dy / zoom) * cos;

    setOffsetX(prev => prev + dOffsetX);
    setOffsetY(prev => prev + dOffsetY);
    setLastPanPos({ x: e.clientX, y: e.clientY });
  };

  const handlePreviewPointerUp = (e: React.PointerEvent<HTMLDivElement>) => {
    setIsDraggingPreview(false);
    e.currentTarget.releasePointerCapture(e.pointerId);
  };
  
  const [metadata, setMetadata] = useState<Metadata>({
    name: 'Untitled Mudmee',
    creator: '',
    description: '',
    geography: '',
  });

  const [gallery, setGallery] = useState<GalleryItem[]>([]);
  const [galleryTab, setGalleryTab] = useState<'all' | 'body' | 'border' | 'assemble'>('all');
  const [searchQuery, setSearchQuery] = useState('');

  useEffect(() => {
    fetch('/api/gallery')
      .then(res => res.json())
      .then(data => {
        if (Array.isArray(data)) {
          setGallery(data);
        }
      })
      .catch(e => console.error('Failed to load gallery', e));
  }, []);

  const saveToGallery = async (type: 'body' | 'border' | 'assemble') => {
    // Capture the preview canvas
    const canvases = document.querySelectorAll('canvas');
    // The second canvas is usually the SymmetryPreview in design mode, or AssembleView in assemble mode
    const previewCanvas = mode === 'assemble' ? canvases[0] : canvases[1]; 
    if (!previewCanvas) return;

    const image = previewCanvas.toDataURL('image/png');
    
    const projectData: Project = {
      version: '2.1',
      metadata,
      colors,
      gridSize: 80,
      body: { symmetry: bodySymmetry, paths: bodyPaths, cols: bodyCols, rows: bodyRows },
      border: { symmetry: borderSymmetry, paths: borderPaths, cols: borderCols, rows: borderRows },
    };

    const newItem: GalleryItem = {
      id: uuidv4(),
      type,
      metadata: { ...metadata },
      image,
      date: new Date().toISOString(),
      projectData,
    };

    try {
      const res = await fetch('/api/gallery', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(newItem),
      });
      if (res.ok) {
        setGallery([newItem, ...gallery]);
        alert('Saved to Server Gallery!');
      } else {
        alert('Failed to save to gallery');
      }
    } catch (e) {
      console.error('Error saving to gallery', e);
      alert('Failed to save to gallery');
    }
  };

  const deleteFromGallery = async (id: string) => {
    try {
      const res = await fetch(`/api/gallery/${id}`, { method: 'DELETE' });
      if (res.ok) {
        setGallery(gallery.filter(g => g.id !== id));
      }
    } catch (e) {
      console.error('Error deleting from gallery', e);
    }
  };

  const loadFromGallery = (item: GalleryItem) => {
    const { projectData } = item;
    if (!projectData) return;

    setMetadata(projectData.metadata);
    setColors(projectData.colors);
    
    if (item.type === 'body' || item.type === 'assemble') {
      setBodySymmetry(projectData.body.symmetry);
      setBodyHistory([projectData.body.paths]);
      setBodyHistoryStep(0);
      setBodyCols(projectData.body.cols || 15);
      setBodyRows(projectData.body.rows || 15);
    }
    
    if (item.type === 'border' || item.type === 'assemble') {
      setBorderSymmetry(projectData.border.symmetry);
      setBorderHistory([projectData.border.paths]);
      setBorderHistoryStep(0);
      setBorderCols(projectData.border.cols || 15);
      setBorderRows(projectData.border.rows || 15);
    }

    setActiveColor(projectData.colors[0]);
    alert(`Loaded ${item.type} from gallery!`);
  };

  const handleExportJSON = () => {
    const project: Project = {
      version: '2.1',
      metadata,
      colors,
      gridSize: 80, // Legacy support
      body: { symmetry: bodySymmetry, paths: bodyPaths, cols: bodyCols, rows: bodyRows },
      border: { symmetry: borderSymmetry, paths: borderPaths, cols: borderCols, rows: borderRows },
    };
    const blob = new Blob([JSON.stringify(project, null, 2)], { type: 'application/json' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `${metadata.name || 'mudmee-project'}.json`;
    a.click();
    URL.revokeObjectURL(url);
  };

  const handleImportJSON = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    const reader = new FileReader();
    reader.onload = (event) => {
      try {
        const project: Project = JSON.parse(event.target?.result as string);
        setMetadata(project.metadata);
        setColors(project.colors);
        setBodySymmetry(project.body.symmetry);
        setBodyHistory([project.body.paths]);
        setBodyHistoryStep(0);
        setBodyCols(project.body.cols || 15);
        setBodyRows(project.body.rows || 15);
        setBorderSymmetry(project.border.symmetry);
        setBorderHistory([project.border.paths]);
        setBorderHistoryStep(0);
        setBorderCols(project.border.cols || 15);
        setBorderRows(project.border.rows || 15);
        setActiveColor(project.colors[0]);
      } catch (err) {
        alert('Invalid project file');
      }
    };
    reader.readAsText(file);
  };

  const handleTracingImageUpload = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    const reader = new FileReader();
    reader.onload = (event) => {
      setTracingImage(event.target?.result as string);
    };
    reader.readAsDataURL(file);
  };

  const handleClear = () => {
    if (part === 'body') handleSetBodyPaths([]);
    else handleSetBorderPaths([]);
  };

  const currentCols = part === 'body' ? bodyCols : borderCols;
  const currentRows = part === 'body' ? bodyRows : borderRows;
  const setCols = part === 'body' ? setBodyCols : setBorderCols;
  const setRows = part === 'body' ? setBodyRows : setBorderRows;

  return (
    <div className="min-h-screen bg-stone-50 text-stone-900 font-sans flex flex-col md:flex-row">
      {/* Sidebar Configuration Panel */}
      <aside className="w-full md:w-80 bg-white border-r border-stone-200 shadow-sm flex flex-col h-screen overflow-y-auto shrink-0">
        <div className="p-6 border-b border-stone-100">
          <h1 className="text-xl font-bold text-rose-700 flex items-center gap-2">
            <Layers className="w-6 h-6" />
            Mudmee Studio
          </h1>
          <p className="text-xs text-stone-500 mt-1">Symmetry & 3D (File-based)</p>
        </div>

        <div className="p-6 space-y-8 flex-1">
          {/* Modes */}
          <div className="space-y-3">
            <h2 className="text-xs font-semibold uppercase tracking-wider text-stone-400 flex items-center gap-2">
              <Settings className="w-4 h-4" /> Workspace
            </h2>
            <div className="grid grid-cols-2 gap-2 bg-stone-100 p-1 rounded-lg">
              {(['design', 'assemble', 'preview', 'gallery'] as const).map((m) => (
                <button
                  key={m}
                  onClick={() => setMode(m)}
                  className={`py-2 text-sm font-medium rounded-md capitalize transition-colors ${
                    mode === m ? 'bg-white text-rose-600 shadow-sm' : 'text-stone-600 hover:text-stone-900'
                  }`}
                >
                  {m}
                </button>
              ))}
            </div>
          </div>

          {mode === 'design' && (
            <>
              {/* Part Selection */}
              <div className="space-y-3">
                <h2 className="text-xs font-semibold uppercase tracking-wider text-stone-400">Design Part</h2>
                <div className="flex gap-2">
                  {(['body', 'border'] as const).map((p) => (
                    <button
                      key={p}
                      onClick={() => setPart(p)}
                      className={`flex-1 py-2 px-4 text-sm rounded-lg border transition-colors capitalize ${
                        part === p
                          ? 'border-rose-500 bg-rose-50 text-rose-700 font-medium'
                          : 'border-stone-200 bg-white text-stone-600 hover:bg-stone-50'
                      }`}
                    >
                      {p}
                    </button>
                  ))}
                </div>
              </div>

              {/* Drawing Mode */}
              <div className="space-y-3">
                <h2 className="text-xs font-semibold uppercase tracking-wider text-stone-400">Drawing Mode</h2>
                <div className="flex gap-2">
                  <button
                    onClick={() => setDrawMode('freehand')}
                    className={`flex-1 py-2 px-4 text-sm rounded-lg border transition-colors flex items-center justify-center gap-2 ${
                      drawMode === 'freehand' ? 'border-rose-500 bg-rose-50 text-rose-700 font-medium' : 'border-stone-200 bg-white text-stone-600'
                    }`}
                  >
                    <PenTool className="w-4 h-4" /> Freehand
                  </button>
                  <button
                    onClick={() => setDrawMode('pixel')}
                    className={`flex-1 py-2 px-4 text-sm rounded-lg border transition-colors flex items-center justify-center gap-2 ${
                      drawMode === 'pixel' ? 'border-rose-500 bg-rose-50 text-rose-700 font-medium' : 'border-stone-200 bg-white text-stone-600'
                    }`}
                  >
                    <Grid className="w-4 h-4" /> Grid/Pixel
                  </button>
                </div>
              </div>

              {/* Symmetry Settings */}
              <div className="space-y-3">
                <h2 className="text-xs font-semibold uppercase tracking-wider text-stone-400">Symmetry Group</h2>
                <select
                  value={part === 'body' ? bodySymmetry : borderSymmetry}
                  onChange={(e) => {
                    const val = e.target.value as SymmetryGroup;
                    if (part === 'body') setBodySymmetry(val);
                    else setBorderSymmetry(val);
                  }}
                  className="w-full p-2 border border-stone-200 rounded-lg bg-white text-sm focus:ring-2 focus:ring-rose-500 outline-none"
                >
                  {part === 'body' ? (
                    <>
                      <option value="p3">p3 (120° Rotation)</option>
                      <option value="p31m">p31m (120° + Refl off-axis)</option>
                      <option value="p3m1">p3m1 (120° + Refl on-axis)</option>
                    </>
                  ) : (
                    <>
                      <option value="p111">p111 (Translation)</option>
                      <option value="p112">p112 (Half-turn)</option>
                      <option value="pm11">pm11 (Vertical Reflection)</option>
                      <option value="p1m1">p1m1 (Horizontal Reflection)</option>
                      <option value="p11g">p11g (Glide Reflection)</option>
                      <option value="pmm2">pmm2 (Double Reflection)</option>
                      <option value="pmg2">pmg2 (Refl + Glide)</option>
                    </>
                  )}
                </select>
              </div>
            </>
          )}

          {/* Metadata */}
          <div className="space-y-3 pt-6 border-t border-stone-100">
            <h2 className="text-xs font-semibold uppercase tracking-wider text-stone-400 flex items-center gap-2">
              <Info className="w-4 h-4" /> Metadata
            </h2>
            <input
              type="text"
              placeholder="Pattern Name"
              value={metadata.name}
              onChange={(e) => setMetadata({ ...metadata, name: e.target.value })}
              className="w-full p-2 border border-stone-200 rounded-lg text-sm outline-none focus:ring-2 focus:ring-rose-500"
            />
            <input
              type="text"
              placeholder="Creator"
              value={metadata.creator}
              onChange={(e) => setMetadata({ ...metadata, creator: e.target.value })}
              className="w-full p-2 border border-stone-200 rounded-lg text-sm outline-none focus:ring-2 focus:ring-rose-500"
            />
            <input
              type="text"
              placeholder="Geography / Region"
              value={metadata.geography}
              onChange={(e) => setMetadata({ ...metadata, geography: e.target.value })}
              className="w-full p-2 border border-stone-200 rounded-lg text-sm outline-none focus:ring-2 focus:ring-rose-500"
            />
            <textarea
              placeholder="Description"
              value={metadata.description}
              onChange={(e) => setMetadata({ ...metadata, description: e.target.value })}
              className="w-full p-2 border border-stone-200 rounded-lg text-sm outline-none focus:ring-2 focus:ring-rose-500 resize-none h-20"
            />
          </div>
        </div>

        {/* Export / Import */}
        <div className="p-6 border-t border-stone-200 bg-stone-50 space-y-3">
          <button
            onClick={handleExportJSON}
            className="w-full py-2.5 bg-rose-600 text-white text-sm font-medium rounded-lg hover:bg-rose-700 transition-colors flex items-center justify-center gap-2 shadow-sm"
          >
            <Download className="w-4 h-4" /> Export Project
          </button>
          <label className="w-full py-2.5 bg-white text-stone-700 border border-stone-200 text-sm font-medium rounded-lg hover:bg-stone-50 transition-colors flex items-center justify-center gap-2 cursor-pointer shadow-sm">
            <Upload className="w-4 h-4" /> Import Project
            <input type="file" accept=".json" className="hidden" onChange={handleImportJSON} />
          </label>
        </div>
      </aside>

      {/* Main Workspace */}
      <main className="flex-1 p-4 md:p-8 overflow-y-auto flex flex-col items-center bg-stone-100">
        <div className="w-full max-w-6xl">
          {mode === 'design' && (
            <div className="flex flex-col xl:flex-row gap-8 items-start justify-center w-full">
              {/* Motif Editor */}
              <div className="flex flex-col items-center w-full xl:w-80 shrink-0 order-1">
                <div className="flex justify-between items-center w-full mb-4">
                  <h2 className="text-xl font-serif text-stone-800">
                    Motif Editor <span className="capitalize text-rose-600 italic">({part})</span>
                  </h2>
                  <div className="flex items-center gap-2 bg-white px-3 py-1.5 rounded-lg shadow-sm border border-stone-200">
                    <button 
                      onClick={handleUndo} 
                      disabled={part === 'body' ? bodyHistoryStep === 0 : borderHistoryStep === 0}
                      className="p-1.5 text-stone-500 hover:bg-stone-100 rounded transition-colors disabled:opacity-50 disabled:cursor-not-allowed" 
                      title="Undo"
                    >
                      <Undo className="w-4 h-4" />
                    </button>
                    <button 
                      onClick={handleRedo} 
                      disabled={part === 'body' ? bodyHistoryStep === bodyHistory.length - 1 : borderHistoryStep === borderHistory.length - 1}
                      className="p-1.5 text-stone-500 hover:bg-stone-100 rounded transition-colors disabled:opacity-50 disabled:cursor-not-allowed" 
                      title="Redo"
                    >
                      <Redo className="w-4 h-4" />
                    </button>
                  </div>
                </div>

                <div className="w-full bg-white p-4 rounded-xl border border-stone-200 shadow-sm flex flex-col items-center">
                  <MotifEditor
                    paths={part === 'body' ? bodyPaths : borderPaths}
                    setPaths={part === 'body' ? handleSetBodyPaths : handleSetBorderPaths}
                    symmetry={part === 'body' ? bodySymmetry : borderSymmetry}
                    cols={currentCols}
                    rows={currentRows}
                    activeColor={activeColor}
                    drawMode={drawMode}
                    tracingImage={tracingImage}
                    showSymmetryAxes={showSymmetryAxes}
                    width={300}
                    height={300}
                  />
                  
                  {/* Controls */}
                  <div className="mt-4 w-full flex flex-col gap-4">
                    <button
                      onClick={handleClear}
                      className="w-full px-4 py-2 text-sm text-rose-600 border border-rose-200 rounded-lg hover:bg-rose-50 transition-colors flex items-center justify-center gap-2"
                    >
                      <Trash2 className="w-4 h-4" /> Clear Motif
                    </button>

                    <hr className="border-stone-100" />

                    {/* Color Palette */}
                    <div className="space-y-3">
                      <h3 className="text-xs font-semibold uppercase tracking-wider text-stone-400 flex items-center gap-2">
                        <Palette className="w-4 h-4" /> Color Palette
                      </h3>
                      <div className="flex items-center justify-center gap-4">
                        {/* Active Color (Read-only) */}
                        <div className="flex flex-col items-center gap-1">
                          <div 
                            className="w-10 h-10 rounded-full border-4 border-stone-200 shadow-sm"
                            style={{ backgroundColor: activeColor }}
                            title="Active Color"
                          />
                          <span className="text-[10px] text-stone-400 uppercase font-bold">Active</span>
                        </div>
                        
                        <div className="w-px h-10 bg-stone-200" />
                        
                        {/* 3 Available Colors */}
                        <div className="flex gap-3">
                          {colors.map((color, idx) => (
                            <div key={idx} className="relative group">
                              <button
                                onClick={() => setActiveColor(color)}
                                className={`w-10 h-10 rounded-full border-2 transition-all ${
                                  activeColor === color ? 'border-rose-500 scale-110 shadow-md' : 'border-stone-200 hover:scale-105'
                                }`}
                                style={{ backgroundColor: color }}
                                title="Click to use this color"
                              />
                              <label className="absolute -bottom-2 -right-2 w-5 h-5 bg-white rounded-full shadow border border-stone-200 flex items-center justify-center cursor-pointer hover:bg-stone-50" title="Change color">
                                <PenTool className="w-3 h-3 text-stone-500" />
                                <input
                                  type="color"
                                  value={color}
                                  onChange={(e) => {
                                    const newColors = [...colors];
                                    newColors[idx] = e.target.value;
                                    setColors(newColors);
                                    if (activeColor === color) setActiveColor(e.target.value);
                                  }}
                                  className="opacity-0 absolute inset-0 w-full h-full cursor-pointer"
                                />
                              </label>
                            </div>
                          ))}
                        </div>
                      </div>
                    </div>

                    <hr className="border-stone-100" />

                    {/* Grid Size */}
                    <div className="space-y-3">
                      <h3 className="text-xs font-semibold uppercase tracking-wider text-stone-400">Motif Grid Size</h3>
                      <div className="flex gap-4">
                        <div className="flex-1">
                          <label className="text-xs text-stone-500">Columns</label>
                          <input
                            type="number"
                            min="1"
                            max="50"
                            value={currentCols}
                            onChange={(e) => setCols(Number(e.target.value))}
                            className="w-full p-2 border border-stone-200 rounded-lg text-sm outline-none focus:ring-2 focus:ring-rose-500"
                          />
                        </div>
                        <div className="flex-1">
                          <label className="text-xs text-stone-500">Rows</label>
                          <input
                            type="number"
                            min="1"
                            max="50"
                            value={currentRows}
                            onChange={(e) => setRows(Number(e.target.value))}
                            className="w-full p-2 border border-stone-200 rounded-lg text-sm outline-none focus:ring-2 focus:ring-rose-500"
                          />
                        </div>
                      </div>
                    </div>
                  </div>
                </div>
              </div>

              {/* Symmetry Preview */}
              <div className="flex flex-col items-center w-full xl:w-auto flex-1 order-2">
                <div className="flex justify-center items-center w-full mb-4">
                  {/* Top Menu for Preview */}
                  <div className="flex items-center gap-2 bg-white px-3 py-1.5 rounded-lg shadow-sm border border-stone-200">
                    <button onClick={() => setIsPanMode(!isPanMode)} className={`p-1.5 rounded transition-colors ${isPanMode ? 'bg-rose-100 text-rose-700' : 'text-stone-500 hover:bg-stone-100'}`} title="Pan Tool">
                      <Hand className="w-4 h-4" />
                    </button>
                    <div className="w-px h-4 bg-stone-200 mx-1" />
                    <button onClick={() => setZoom(z => Math.min(z + 0.25, 3))} className="p-1.5 text-stone-500 hover:bg-stone-100 rounded transition-colors" title="Zoom In">
                      <ZoomIn className="w-4 h-4" />
                    </button>
                    <button onClick={() => setZoom(z => Math.max(z - 0.25, 0.25))} className="p-1.5 text-stone-500 hover:bg-stone-100 rounded transition-colors" title="Zoom Out">
                      <ZoomOut className="w-4 h-4" />
                    </button>
                    <div className="w-px h-4 bg-stone-200 mx-1" />
                    <button onClick={() => setRotation(r => r - 15)} className="p-1.5 text-stone-500 hover:bg-stone-100 rounded transition-colors" title="Rotate Left">
                      <RotateCcw className="w-4 h-4" />
                    </button>
                    <button onClick={() => setRotation(r => r + 15)} className="p-1.5 text-stone-500 hover:bg-stone-100 rounded transition-colors" title="Rotate Right">
                      <RotateCw className="w-4 h-4" />
                    </button>
                    <div className="w-px h-4 bg-stone-200 mx-1" />
                    <button 
                      onClick={() => {
                        setZoom(1);
                        setRotation(0);
                        setOffsetX(0);
                        setOffsetY(0);
                      }} 
                      className="p-1.5 text-stone-500 hover:bg-stone-100 rounded transition-colors" 
                      title="Reset View"
                    >
                      <RefreshCw className="w-4 h-4" />
                    </button>
                    <div className="w-px h-4 bg-stone-200 mx-1" />
                    <button 
                      onClick={() => setShowGrid(!showGrid)} 
                      className={`p-1.5 rounded transition-colors ${showGrid ? 'bg-rose-100 text-rose-700' : 'text-stone-500 hover:bg-stone-100'}`} 
                      title="Toggle Grid"
                    >
                      <Grid className="w-4 h-4" />
                    </button>
                    <button 
                      onClick={() => setShowSymmetryAxes(!showSymmetryAxes)} 
                      className={`p-1.5 rounded transition-colors ${showSymmetryAxes ? 'bg-rose-100 text-rose-700' : 'text-stone-500 hover:bg-stone-100'}`} 
                      title="Toggle Symmetry Axes"
                    >
                      <Crosshair className="w-4 h-4" />
                    </button>
                    <button 
                      onClick={() => saveToGallery(part)} 
                      className="p-1.5 text-rose-600 hover:bg-rose-50 rounded transition-colors" 
                      title="Save to Gallery"
                    >
                      <Save className="w-4 h-4" />
                    </button>
                    <div className="w-px h-4 bg-stone-200 mx-1" />
                    <div className="relative">
                      <button 
                        onClick={() => setShowExportMenu(!showExportMenu)} 
                        className="p-1.5 text-stone-500 hover:bg-stone-100 rounded transition-colors flex items-center gap-1" 
                        title="Export Preview"
                      >
                        <DownloadIcon className="w-4 h-4" />
                      </button>
                      {showExportMenu && (
                        <div className="absolute right-0 mt-2 w-48 bg-white border border-stone-200 rounded-lg shadow-lg z-10 overflow-hidden">
                          <button 
                            onClick={() => exportPreview('freehand')}
                            className="w-full text-left px-4 py-2 text-sm text-stone-700 hover:bg-stone-50 border-b border-stone-100"
                          >
                            Export as Freehand
                          </button>
                          <button 
                            onClick={() => exportPreview('grid')}
                            className="w-full text-left px-4 py-2 text-sm text-stone-700 hover:bg-stone-50"
                          >
                            Export as Grid (8-bit)
                          </button>
                        </div>
                      )}
                    </div>
                    <div className="w-px h-4 bg-stone-200 mx-1" />
                    <label className="p-1.5 text-stone-500 hover:bg-stone-100 rounded transition-colors cursor-pointer" title="Upload Tracing Overlay">
                      <ImageIcon className="w-4 h-4" />
                      <input type="file" accept="image/*" className="hidden" onChange={handleTracingImageUpload} />
                    </label>
                    {tracingImage && (
                      <button onClick={() => setTracingImage(null)} className="p-1.5 text-rose-600 hover:bg-rose-50 rounded transition-colors" title="Remove Overlay">
                        <Trash2 className="w-4 h-4" />
                      </button>
                    )}
                  </div>
                </div>

                <div 
                  className={`relative rounded-lg overflow-hidden border-4 border-white shadow-xl bg-white ${isPanMode ? (isDraggingPreview ? 'cursor-grabbing' : 'cursor-grab') : ''}`}
                  onPointerDown={handlePreviewPointerDown}
                  onPointerMove={handlePreviewPointerMove}
                  onPointerUp={handlePreviewPointerUp}
                  onPointerCancel={handlePreviewPointerUp}
                  onPointerLeave={handlePreviewPointerUp}
                >
                  <SymmetryPreview
                    paths={part === 'body' ? bodyPaths : borderPaths}
                    symmetry={part === 'body' ? bodySymmetry : borderSymmetry}
                    cols={currentCols}
                    rows={currentRows}
                    offsetX={offsetX}
                    offsetY={offsetY}
                    showGrid={showGrid}
                    showSymmetryAxes={showSymmetryAxes}
                    width={600}
                    height={600}
                    motifWidth={300}
                    motifHeight={300}
                    scale={zoom}
                    rotation={rotation}
                  />
                </div>
              </div>
            </div>
          )}

          {mode === 'assemble' && (
            <div className="flex flex-col items-center w-full">
              <div className="flex justify-between items-center w-full mb-6">
                <h2 className="text-2xl font-serif text-stone-800">Fabric Assembly</h2>
                <button onClick={() => saveToGallery('assemble')} className="text-sm bg-rose-600 text-white px-4 py-2 rounded-lg hover:bg-rose-700 flex items-center gap-2 font-medium shadow-sm">
                  <Save className="w-4 h-4" /> Save Assembly to Gallery
                </button>
              </div>
              <AssembleView
                bodyPaths={bodyPaths}
                borderPaths={borderPaths}
                bodySymmetry={bodySymmetry}
                borderSymmetry={borderSymmetry}
                bodyCols={bodyCols}
                bodyRows={bodyRows}
                borderCols={borderCols}
                borderRows={borderRows}
              />
            </div>
          )}

          {mode === 'preview' && (
            <div className="flex flex-col items-center w-full">
              <h2 className="text-2xl font-serif text-stone-800 mb-6 flex items-center gap-2">
                <Box className="w-6 h-6 text-rose-600" /> 3D Pha Thung Preview
              </h2>
              <ThreePreview
                bodyPaths={bodyPaths}
                borderPaths={borderPaths}
                bodySymmetry={bodySymmetry}
                borderSymmetry={borderSymmetry}
                bodyCols={bodyCols}
                bodyRows={bodyRows}
                borderCols={borderCols}
                borderRows={borderRows}
              />
              <p className="mt-4 text-stone-500 text-sm">
                Drag to rotate. Scroll to zoom.
              </p>
            </div>
          )}

          {mode === 'gallery' && (
            <div className="flex flex-col items-center w-full">
              <div className="flex flex-col md:flex-row justify-between items-center w-full mb-6 gap-4">
                <h2 className="text-2xl font-serif text-stone-800 flex items-center gap-2">
                  <ImageIcon2 className="w-6 h-6 text-rose-600" /> Local Server Gallery
                </h2>
                
                <div className="flex items-center gap-4 w-full md:w-auto">
                  <div className="relative flex-1 md:w-64">
                    <Search className="w-4 h-4 absolute left-3 top-1/2 -translate-y-1/2 text-stone-400" />
                    <input 
                      type="text" 
                      placeholder="Search metadata..." 
                      value={searchQuery}
                      onChange={(e) => setSearchQuery(e.target.value)}
                      className="w-full pl-9 pr-4 py-2 border border-stone-200 rounded-lg text-sm outline-none focus:ring-2 focus:ring-rose-500"
                    />
                  </div>
                  
                  <div className="flex bg-white rounded-lg border border-stone-200 p-1 shadow-sm">
                    {(['all', 'body', 'border', 'assemble'] as const).map(tab => (
                      <button
                        key={tab}
                        onClick={() => setGalleryTab(tab)}
                        className={`px-3 py-1.5 text-xs font-medium rounded capitalize transition-colors ${
                          galleryTab === tab ? 'bg-stone-100 text-stone-900' : 'text-stone-500 hover:text-stone-700'
                        }`}
                      >
                        {tab}
                      </button>
                    ))}
                  </div>
                </div>
              </div>

              {gallery.length === 0 ? (
                <p className="text-stone-500">No motifs saved yet. Go to Design mode and click "Save to Gallery".</p>
              ) : (
                <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6 w-full">
                  {gallery
                    .filter(item => galleryTab === 'all' || item.type === galleryTab)
                    .filter(item => {
                      if (!searchQuery) return true;
                      const q = searchQuery.toLowerCase();
                      const m = item.metadata;
                      return (m.name?.toLowerCase().includes(q) || 
                              m.creator?.toLowerCase().includes(q) || 
                              m.description?.toLowerCase().includes(q) || 
                              m.geography?.toLowerCase().includes(q));
                    })
                    .map((item) => (
                    <div key={item.id} className="bg-white rounded-xl shadow-sm border border-stone-200 overflow-hidden flex flex-col">
                      <div className="relative">
                        <img src={item.image} alt={item.metadata.name} className="w-full h-48 object-cover border-b border-stone-100" />
                        <span className="absolute top-2 right-2 bg-white/90 backdrop-blur text-stone-800 text-[10px] font-bold px-2 py-1 rounded uppercase tracking-wider shadow-sm">
                          {item.type || 'unknown'}
                        </span>
                      </div>
                      <div className="p-4 flex-1 flex flex-col">
                        <h3 className="font-bold text-stone-800">{item.metadata.name || 'Untitled'}</h3>
                        <p className="text-xs text-stone-500 mt-1">By {item.metadata.creator || 'Unknown'}</p>
                        <p className="text-xs text-stone-500">{item.metadata.geography}</p>
                        <p className="text-sm text-stone-600 mt-2 line-clamp-2 flex-1">{item.metadata.description}</p>
                        <div className="mt-4 flex justify-between items-center pt-3 border-t border-stone-100">
                          <span className="text-[10px] text-stone-400">{new Date(item.date).toLocaleDateString()}</span>
                          <div className="flex gap-2">
                            <button onClick={() => loadFromGallery(item)} className="text-xs bg-stone-100 text-stone-700 px-3 py-1.5 rounded hover:bg-stone-200 font-medium flex items-center gap-1">
                              <DownloadIcon className="w-3 h-3" /> Load
                            </button>
                            <button onClick={() => deleteFromGallery(item.id)} className="text-rose-500 hover:text-rose-700 p-1.5 rounded hover:bg-rose-50">
                              <Trash2 className="w-4 h-4" />
                            </button>
                          </div>
                        </div>
                      </div>
                    </div>
                  ))}
                </div>
              )}
            </div>
          )}
        </div>
      </main>
    </div>
  );
}


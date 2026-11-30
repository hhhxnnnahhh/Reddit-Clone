import { useState } from 'react';
import WebDevelopmentQuiz from './WebDevelopmentQuiz';

const PALETTE = ['#ff4500', '#ffa800', '#ffd635', '#00a368', '#3690ea', '#b44ac0', '#1c1c1c', '#ffffff'];
const GRID_SIZE = 16;

export default function GamesPage() {
  const [selectedColor, setSelectedColor] = useState('#ff4500');
  const [pixels, setPixels] = useState(() => Array(GRID_SIZE * GRID_SIZE).fill('#ffffff'));
  const [placedCount, setPlacedCount] = useState(0);

  function handlePaint(index) {
    setPixels((prev) => {
      const next = [...prev];
      next[index] = selectedColor;
      return next;
    });
    setPlacedCount((c) => c + 1);
  }

  function handleClear() {
    setPixels(Array(GRID_SIZE * GRID_SIZE).fill('#ffffff'));
    setPlacedCount(0);
  }

  return (
    <section className="mx-auto max-w-2xl space-y-5 p-6">
      <header className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <h1 className="text-2xl font-bold">Reddit Games — Mini r/place</h1>
          <p className="text-sm text-muted">Pick a color and click tiles on the community canvas. Pixels placed: {placedCount}</p>
        </div>
        <button
          type="button"
          onClick={handleClear}
          className="rounded-lg border border-border px-3 py-1.5 text-sm font-semibold hover:bg-surface-hover"
        >
          Reset Canvas
        </button>
      </header>

      <div className="flex flex-wrap items-center gap-2">
        {PALETTE.map((color) => (
          <button
            key={color}
            type="button"
            aria-label={`Select color ${color}`}
            onClick={() => setSelectedColor(color)}
            style={{ backgroundColor: color }}
            className={`size-8 rounded-full border-2 transition-transform ${
              selectedColor === color ? 'scale-110 border-black dark:border-white' : 'border-border'
            }`}
          />
        ))}
      </div>

      <div
        className="grid w-full max-w-[27rem] gap-0.5 rounded-xl border border-border bg-border p-2 shadow-sm"
        style={{ gridTemplateColumns: `repeat(${GRID_SIZE}, minmax(0, 1fr))` }}
      >
        {pixels.map((color, idx) => (
          <button
            key={idx}
            type="button"
            aria-label={`Tile ${idx + 1}`}
            onClick={() => handlePaint(idx)}
            style={{ backgroundColor: color }}
            className="aspect-square min-w-0 transition-opacity hover:opacity-80"
          />
        ))}
      </div>
      <WebDevelopmentQuiz />
    </section>
  );
}

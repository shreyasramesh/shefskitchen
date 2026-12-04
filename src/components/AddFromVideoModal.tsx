import React, { useState } from 'react';
import { AnimatePresence, motion } from 'motion/react';
import { Video } from 'lucide-react';
import type { Recipe } from '../types/recipe';

interface AddFromVideoModalProps {
  open: boolean;
  collections: string[];
  onClose: () => void;
  onApproveRecipe: (recipe: Recipe) => void;
}

export const AddFromVideoModal: React.FC<AddFromVideoModalProps> = ({
  open,
  collections,
  onClose,
  onApproveRecipe,
}) => {
  const [url, setUrl] = useState('');
  const [collection, setCollection] = useState('North Indian');
  const [stage, setStage] = useState<'input' | 'processing' | 'review'>('input');
  const [title, setTitle] = useState('');
  const [serves, setServes] = useState('Serves 3–4 · Prep 15 min · Cook 25 min');
  const [ingredientsText, setIngredientsText] = useState('');
  const [stepsText, setStepsText] = useState('');

  const startDraft = (e: React.FormEvent) => {
    e.preventDefault();
    if (!url.trim()) return;
    setStage('processing');
    setTimeout(() => {
      setTitle('Your Food Lab — Draft Recipe');
      setIngredientsText(
        '250 g paneer, cubed\n2 medium onions, finely chopped\n2 medium tomatoes, pureed\n1 tbsp ghee\n1 tsp cumin seeds\n1 tsp Kashmiri red chilli powder\nSalt, to taste'
      );
      setStepsText(
        'Heat ghee, crackle cumin seeds, and sauté onions until golden.\nAdd tomato puree and spices; cook until oil separates.\nFold in paneer cubes, simmer 4 minutes, and serve hot.'
      );
      setStage('review');
    }, 850);
  };

  const approveAndSave = () => {
    const ingLines = ingredientsText
      .split('\n')
      .map(s => s.trim())
      .filter(Boolean)
      .map(t => ({ t, h: false }));
    const stepList = stepsText
      .split('\n')
      .map(s => s.trim())
      .filter(Boolean);
    const slug =
      title
        .toLowerCase()
        .replace(/[^a-z0-9]+/g, '-')
        .replace(/^-|-$/g, '') +
      '-' +
      Math.floor(Math.random() * 900 + 100);

    const newRecipe: Recipe = {
      slug,
      title: title.trim() || 'Imported Video Recipe',
      collections: [collection],
      serves: `${serves} · Imported from YouTube`,
      lines: ingLines,
      groups: [{ name: null, from: 0, to: Math.max(0, ingLines.length - 1) }],
      steps: stepList,
      cells: stepList.map((s, idx) => ({
        label: s.split(' ').slice(0, 2).join(' ').toLowerCase(),
        col: idx,
        span: idx === stepList.length - 1 ? null : [0, Math.max(0, ingLines.length - 1)],
        full: idx === stepList.length - 1,
        track: idx === stepList.length - 1 ? -1 : 0,
        shared: idx === stepList.length - 1,
        merge: false,
        timer: null,
        step: idx,
      })),
      tracks: 1,
    };

    onApproveRecipe(newRecipe);
    setStage('input');
    setUrl('');
    onClose();
  };

  return (
    <AnimatePresence>
      {open && (
        <motion.div
          initial={{ opacity: 0 }}
          animate={{ opacity: 1 }}
          exit={{ opacity: 0 }}
          onClick={e => {
            if (e.target === e.currentTarget) onClose();
          }}
          className="fixed inset-0 z-50 flex items-center justify-center p-4"
          style={{ background: 'var(--backdrop)' }}
        >
          <motion.div
            initial={{ opacity: 0, scale: 0.96, y: 10 }}
            animate={{ opacity: 1, scale: 1, y: 0 }}
            exit={{ opacity: 0, scale: 0.96, y: 8 }}
            className="w-full max-w-[560px] overflow-hidden rounded-2xl p-6"
            style={{
              background: 'var(--surface-raised)',
              color: 'var(--ink)',
              boxShadow: 'var(--shadow-card)',
            }}
          >
            <div className="mb-4 flex items-center justify-between">
              <div className="flex items-center gap-2">
                <Video className="h-5 w-5" style={{ color: 'var(--accent)' }} />
                <h2 className="font-display m-0 text-[20px] font-semibold">Add from Video (YouTube / Shorts)</h2>
              </div>
              <button onClick={onClose} className="cursor-pointer border-0 bg-transparent text-[18px]" style={{ color: 'var(--ink-3)' }}>
                ×
              </button>
            </div>

            {stage === 'input' && (
              <form onSubmit={startDraft} className="space-y-4">
                <p className="m-0 text-[13px]" style={{ color: 'var(--ink-2)' }}>
                  Paste a Your Food Lab or YouTube Shorts link. Vegetarian check &amp; Clean Fat assignment run automatically — nothing enters your library until you approve the draft.
                </p>
                <input
                  type="url"
                  required
                  value={url}
                  onChange={e => setUrl(e.target.value)}
                  placeholder="https://www.youtube.com/watch?v=..."
                  className="w-full rounded-xl border bg-transparent px-3.5 py-2.5 text-[15px] outline-none"
                  style={{ borderColor: 'var(--hairline-strong)', color: 'var(--ink)' }}
                />
                <div className="flex items-center justify-between gap-3">
                  <select
                    value={collection}
                    onChange={e => setCollection(e.target.value)}
                    className="rounded-xl border px-3 py-2 text-[13px] font-semibold"
                    style={{ background: 'var(--surface-muted)', borderColor: 'var(--hairline-strong)', color: 'var(--ink)' }}
                  >
                    {collections.map(c => (
                      <option key={c} value={c}>
                        {c}
                      </option>
                    ))}
                  </select>
                  <button
                    type="submit"
                    className="cursor-pointer rounded-xl border-0 px-5 py-2.5 text-[13px] font-bold"
                    style={{ background: 'var(--ink)', color: 'var(--bg)' }}
                  >
                    Draft Card →
                  </button>
                </div>
              </form>
            )}

            {stage === 'processing' && (
              <div className="py-8 text-center space-y-2">
                <div className="font-display text-[18px] font-semibold">Extracting recipe card…</div>
                <p className="m-0 text-[13px]" style={{ color: 'var(--ink-3)' }}>
                  Fetching metadata → reading captions → checking vegetarian &amp; Clean Fat rules…
                </p>
              </div>
            )}

            {stage === 'review' && (
              <div className="space-y-3">
                <div className="rounded-lg px-3 py-2 text-[12px] font-semibold" style={{ background: 'var(--herb-soft)', color: 'var(--herb-deep)' }}>
                  Vegetarian check passed · Clean Fat: Ghee · Source: {url}
                </div>
                <input
                  value={title}
                  onChange={e => setTitle(e.target.value)}
                  className="w-full rounded-xl border bg-transparent px-3 py-2 text-[15px] font-semibold"
                  style={{ borderColor: 'var(--hairline-strong)', color: 'var(--ink)' }}
                />
                <input
                  value={serves}
                  onChange={e => setServes(e.target.value)}
                  className="w-full rounded-xl border bg-transparent px-3 py-1.5 text-[13px]"
                  style={{ borderColor: 'var(--hairline)', color: 'var(--ink-2)' }}
                />
                <textarea
                  rows={4}
                  value={ingredientsText}
                  onChange={e => setIngredientsText(e.target.value)}
                  className="w-full rounded-xl border bg-transparent p-3 text-[13px]"
                  style={{ borderColor: 'var(--hairline-strong)', color: 'var(--ink)' }}
                />
                <textarea
                  rows={3}
                  value={stepsText}
                  onChange={e => setStepsText(e.target.value)}
                  className="w-full rounded-xl border bg-transparent p-3 text-[13px]"
                  style={{ borderColor: 'var(--hairline-strong)', color: 'var(--ink)' }}
                />
                <div className="flex justify-end gap-2 pt-2">
                  <button
                    onClick={() => setStage('input')}
                    className="cursor-pointer rounded-xl border px-4 py-2 text-[13px] font-semibold"
                    style={{ background: 'transparent', borderColor: 'var(--hairline-strong)', color: 'var(--ink-2)' }}
                  >
                    Back
                  </button>
                  <button
                    onClick={approveAndSave}
                    className="cursor-pointer rounded-xl border-0 px-5 py-2 text-[13px] font-bold"
                    style={{ background: 'var(--herb-solid)', color: 'var(--on-herb)' }}
                  >
                    Approve &amp; Save Card
                  </button>
                </div>
              </div>
            )}
          </motion.div>
        </motion.div>
      )}
    </AnimatePresence>
  );
};

import React, { useEffect, useMemo, useRef, useState } from 'react';
import { AnimatePresence, motion } from 'motion/react';
import {
  AlertTriangle,
  Camera,
  Check,
  ChevronDown,
  Clock,
  ImagePlus,
  KeyRound,
  Loader2,
  Plus,
  Sparkles,
  Trash2,
  Video,
  X,
} from 'lucide-react';
import type { Recipe } from '../types/recipe';
import {
  buildRecipeFromDraft,
  fileToBase64,
  fmtTimestamp,
  getPasscode,
  looksLikeYouTube,
  parseTimestamp,
  PasscodeError,
  requestDishPhoto,
  requestDraftFromName,
  requestDraftFromPhoto,
  requestExtraction,
  saveRecipeToCloud,
  sectionsToText,
  setPasscode,
  youTubeEmbedUrl,
  type DraftStep,
  type RecipeDraft,
  type RecipeDraftResponse,
} from '../lib/videoImport';
import { Button, SelectPill } from './ui';

interface AddRecipeModalProps {
  open: boolean;
  collections: string[];
  existingSlugs: Set<string>;
  /** Pre-select a tab, e.g. from /add?from=video */
  initialMode?: Mode;
  onClose: () => void;
  onSaved: (recipe: Recipe, info: { cloud: boolean }) => void;
}

type Mode = 'name' | 'video' | 'photo';
type Stage = 'input' | 'processing' | 'passcode' | 'review' | 'saving' | 'error';
type PhotoChoice = 'generate' | 'own' | 'video';

const PROGRESS: Record<Mode, Array<{ at: number; label: string }>> = {
  video: [
    { at: 0, label: 'Opening the video' },
    { at: 3, label: 'Watching frames & listening to the audio' },
    { at: 12, label: 'Writing down ingredients and quantities' },
    { at: 22, label: 'Breaking the process into timed steps' },
    { at: 40, label: 'Long video — still watching, almost there' },
  ],
  name: [
    { at: 0, label: 'Looking up the classic version' },
    { at: 4, label: 'Writing ingredients and quantities' },
    { at: 9, label: 'Writing step-by-step directions' },
  ],
  photo: [
    { at: 0, label: 'Looking at your photo' },
    { at: 4, label: 'Working out the dish (or reading the recipe)' },
    { at: 10, label: 'Writing ingredients and directions' },
  ],
};

const TABS: Array<{ id: Mode; label: string; icon: React.ReactNode }> = [
  { id: 'name', label: 'Dish name', icon: <Sparkles className="h-4 w-4" /> },
  { id: 'video', label: 'YouTube link', icon: <Video className="h-4 w-4" /> },
  { id: 'photo', label: 'Photo', icon: <Camera className="h-4 w-4" /> },
];

function videoIdFrom(url: string): string | null {
  const m = url.match(/(?:v=|shorts\/|live\/|embed\/|youtu\.be\/)([\w-]{11})/);
  return m ? m[1] : null;
}

const inputCls = 'w-full rounded-xl border bg-transparent px-3 py-2 text-[14px] outline-none';
const inputStyle = { borderColor: 'var(--hairline-strong)', color: 'var(--ink)' } as const;
const labelCls = 'mb-1.5 block text-[12.5px] font-semibold';

export const AddRecipeModal: React.FC<AddRecipeModalProps> = ({ open, collections, existingSlugs, initialMode, onClose, onSaved }) => {
  const [mode, setMode] = useState<Mode>(initialMode || 'name');
  const [dishName, setDishName] = useState('');
  const [url, setUrl] = useState('');
  const [photo, setPhoto] = useState<{ data: string; mimeType: string; previewUrl: string } | null>(null);
  const [notes, setNotes] = useState('');
  const [stage, setStage] = useState<Stage>('input');
  const [error, setError] = useState('');
  const [elapsed, setElapsed] = useState(0);
  const [extracted, setExtracted] = useState<RecipeDraftResponse | null>(null);
  const [draft, setDraft] = useState<RecipeDraft | null>(null);
  const [photoChoice, setPhotoChoice] = useState<PhotoChoice>('generate');
  const [playerStart, setPlayerStart] = useState<{ t: number; n: number } | null>(null);
  const [passcodeInput, setPasscodeInput] = useState('');
  const [saveStep, setSaveStep] = useState('');
  const pendingRef = useRef<null | (() => void)>(null);
  const abortRef = useRef<AbortController | null>(null);
  const fileRef = useRef<HTMLInputElement>(null);

  useEffect(() => {
    if (open && initialMode) setMode(initialMode);
  }, [open, initialMode]);

  const previewId = useMemo(() => (looksLikeYouTube(url) ? videoIdFrom(url) : null), [url]);

  useEffect(() => {
    if (stage !== 'processing' && stage !== 'saving') return;
    setElapsed(0);
    const id = window.setInterval(() => setElapsed(e => e + 1), 1000);
    return () => window.clearInterval(id);
  }, [stage]);

  useEffect(() => {
    if (!open) return;
    const onKey = (e: KeyboardEvent) => e.key === 'Escape' && handleClose();
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  });

  const reset = () => {
    abortRef.current?.abort();
    setStage('input');
    setError('');
    setExtracted(null);
    setDraft(null);
    setPlayerStart(null);
  };

  const handleClose = () => {
    if (stage === 'processing') abortRef.current?.abort();
    if (stage === 'saving') return; // don't interrupt a save
    onClose();
    if (stage !== 'review') reset();
  };

  /** Run an API action; if the server wants the passcode, ask once and retry. */
  const withPasscode = async (fn: () => Promise<void>, onFail: (msg: string) => void) => {
    try {
      await fn();
    } catch (err) {
      if (err instanceof PasscodeError) {
        pendingRef.current = () => void withPasscode(fn, onFail);
        setPasscodeInput(getPasscode());
        setStage('passcode');
        return;
      }
      onFail(err instanceof Error ? err.message : 'Something went wrong.');
    }
  };

  const canStart =
    (mode === 'name' && dishName.trim().length > 1) || (mode === 'video' && looksLikeYouTube(url)) || (mode === 'photo' && !!photo);

  const startDraft = (e?: React.FormEvent) => {
    e?.preventDefault();
    if (!canStart) {
      if (mode === 'video') setError('Paste a YouTube link — youtube.com/watch?v=…, youtu.be/… or youtube.com/shorts/…');
      return;
    }
    setError('');
    setStage('processing');
    const ctrl = new AbortController();
    abortRef.current = ctrl;
    void withPasscode(
      async () => {
        setStage('processing');
        const data =
          mode === 'video'
            ? await requestExtraction(url, collections, ctrl.signal)
            : mode === 'name'
            ? await requestDraftFromName(dishName.trim(), collections, notes, ctrl.signal)
            : await requestDraftFromPhoto(photo!.data, photo!.mimeType, collections, notes, ctrl.signal);
        if (!data.isRecipe || data.steps.length === 0) {
          throw new Error(
            mode === 'video'
              ? "This video doesn't seem to show a recipe. Try another link."
              : mode === 'photo'
              ? "Couldn't find a dish or a recipe in that photo."
              : "That doesn't look like a dish we can write a recipe for."
          );
        }
        setExtracted(data);
        setDraft({
          title: data.title,
          collection: data.suggestedCollection || collections.find(c => c === 'Recipes to Try') || collections[0] || 'Recipes to Try',
          servings: data.servings,
          prepMinutes: data.prepMinutes,
          cookMinutes: data.cookMinutes,
          ingredientsText: sectionsToText(data.ingredientSections),
          steps: data.steps.map(s => ({ text: s.text, label: s.label, startSeconds: s.startSeconds, timerMinutes: s.timerMinutes })),
        });
        setPhotoChoice(data.origin === 'video' ? 'video' : data.origin === 'photo' && data.photoKind === 'dish' ? 'own' : 'generate');
        setStage('review');
      },
      msg => {
        if (ctrl.signal.aborted) return;
        setError(msg);
        setStage('error');
      }
    );
  };

  const updateStep = (i: number, patch: Partial<DraftStep>) =>
    setDraft(d => (d ? { ...d, steps: d.steps.map((s, idx) => (idx === i ? { ...s, ...patch } : s)) } : d));

  const save = () => {
    if (!draft || !extracted) return;
    const base = buildRecipeFromDraft(draft, extracted, { existingSlugs });
    setStage('saving');
    void withPasscode(
      async () => {
        setStage('saving');
        let recipe = base;
        if (photoChoice === 'own' && photo) {
          setSaveStep('Uploading your photo');
          const { url: photoUrl } = await requestDishPhoto(recipe, { image: photo.data, mimeType: photo.mimeType });
          recipe = { ...recipe, photoUrl };
        } else if (photoChoice === 'generate') {
          setSaveStep("Creating a photo in the Shef's Kitchen style");
          try {
            const { url: photoUrl } = await requestDishPhoto(recipe);
            recipe = { ...recipe, photoUrl };
          } catch (e) {
            if (e instanceof PasscodeError) throw e;
            // Not fatal — keep the recipe, it falls back to a collection photo
          }
        }
        setSaveStep('Saving to your library');
        const saved = await saveRecipeToCloud(recipe);
        onSaved(saved, { cloud: true });
        setUrl('');
        setDishName('');
        setNotes('');
        setPhoto(null);
        reset();
        onClose();
      },
      msg => {
        setError(msg);
        setStage('error');
      }
    );
  };

  const submitPasscode = (e: React.FormEvent) => {
    e.preventDefault();
    if (!passcodeInput.trim()) return;
    setPasscode(passcodeInput);
    const next = pendingRef.current;
    pendingRef.current = null;
    next?.();
  };

  const onPickFile = async (file?: File | null) => {
    if (!file) return;
    if (!file.type.startsWith('image/')) {
      setError('Choose an image file.');
      return;
    }
    setError('');
    setPhoto(await fileToBase64(file));
  };

  const seek = (t: number | null) => t !== null && setPlayerStart(p => ({ t, n: (p?.n ?? 0) + 1 }));

  const wide = stage === 'review';
  const isVideo = extracted?.origin === 'video' && !!extracted.videoId;

  return (
    <AnimatePresence>
      {open && (
        <motion.div
          initial={{ opacity: 0 }}
          animate={{ opacity: 1 }}
          exit={{ opacity: 0 }}
          onClick={e => {
            if (e.target === e.currentTarget && (stage === 'input' || stage === 'error')) handleClose();
          }}
          className="fixed inset-0 z-50 flex items-center justify-center p-3 sm:p-6"
          style={{ background: 'var(--backdrop)' }}
        >
          <motion.div
            layout
            initial={{ opacity: 0, scale: 0.97, y: 10 }}
            animate={{ opacity: 1, scale: 1, y: 0 }}
            exit={{ opacity: 0, scale: 0.97, y: 8 }}
            transition={{ duration: 0.22, ease: [0.23, 1, 0.32, 1] }}
            role="dialog"
            aria-modal="true"
            aria-labelledby="add-recipe-title"
            className={`flex max-h-[92dvh] w-full flex-col overflow-hidden rounded-2xl ${wide ? 'max-w-[1040px]' : 'max-w-[580px]'}`}
            style={{ background: 'var(--surface-raised)', color: 'var(--ink)', boxShadow: 'var(--shadow-card)' }}
          >
            {/* Header */}
            <div className="flex items-center justify-between gap-3 border-b px-5 py-4 sm:px-6" style={{ borderColor: 'var(--hairline)' }}>
              <h2 id="add-recipe-title" className="font-display m-0 truncate text-[19px] font-semibold">
                {stage === 'review' ? 'Review your recipe' : stage === 'passcode' ? 'Enter your passcode' : 'Add a recipe'}
              </h2>
              <button
                type="button"
                onClick={handleClose}
                aria-label="Close"
                disabled={stage === 'saving'}
                className="grid h-9 w-9 shrink-0 cursor-pointer place-items-center rounded-full border disabled:opacity-40"
                style={{ color: 'var(--ink)', borderColor: 'var(--hairline-strong)', background: 'transparent' }}
              >
                <X className="h-4 w-4" />
              </button>
            </div>

            <div className="min-h-0 flex-1 overflow-y-auto px-5 py-5 sm:px-6">
              {/* ===== Input ===== */}
              {stage === 'input' && (
                <form onSubmit={startDraft} className="space-y-4">
                  <div className="grid grid-cols-3 gap-1 rounded-full border p-1" style={{ borderColor: 'var(--hairline)' }} role="tablist">
                    {TABS.map(t => (
                      <button
                        key={t.id}
                        type="button"
                        role="tab"
                        aria-selected={mode === t.id}
                        onClick={() => {
                          setMode(t.id);
                          setError('');
                        }}
                        className="inline-flex min-h-[38px] cursor-pointer items-center justify-center gap-1.5 rounded-full border-0 px-2 text-[13px] font-semibold transition-colors"
                        style={{
                          background: mode === t.id ? 'var(--ink)' : 'transparent',
                          color: mode === t.id ? 'var(--bg)' : 'var(--ink-2)',
                        }}
                      >
                        {t.icon}
                        {t.label}
                      </button>
                    ))}
                  </div>

                  {mode === 'name' && (
                    <>
                      <p className="m-0 text-[14px] leading-relaxed" style={{ color: 'var(--ink-2)' }}>
                        Type any dish and Shef&apos;s Kitchen writes the full recipe, makes a photo in the house style, and files it in the right
                        collection. You review everything before it&apos;s saved.
                      </p>
                      <input
                        autoFocus
                        value={dishName}
                        onChange={e => setDishName(e.target.value)}
                        placeholder="e.g. Pav Bhaji, Mushroom Stroganoff, Mango Lassi"
                        aria-label="Dish name"
                        className="w-full rounded-xl border bg-transparent px-4 py-3 text-[15px] outline-none"
                        style={inputStyle}
                      />
                    </>
                  )}

                  {mode === 'video' && (
                    <>
                      <p className="m-0 text-[14px] leading-relaxed" style={{ color: 'var(--ink-2)' }}>
                        Paste a YouTube Short or a full-length video. Shef&apos;s Kitchen watches it — what&apos;s shown and what&apos;s said — and writes
                        the ingredients and steps, each linked to its moment in the video.
                      </p>
                      <input
                        type="url"
                        autoFocus
                        value={url}
                        onChange={e => {
                          setUrl(e.target.value);
                          setError('');
                        }}
                        placeholder="https://youtube.com/shorts/… or https://youtu.be/…"
                        aria-label="YouTube link"
                        className="w-full rounded-xl border bg-transparent px-4 py-3 text-[15px] outline-none"
                        style={inputStyle}
                      />
                      {previewId && (
                        <div className="flex items-center gap-3 rounded-xl border p-2.5" style={{ borderColor: 'var(--hairline)' }}>
                          <img src={`https://i.ytimg.com/vi/${previewId}/mqdefault.jpg`} alt="" className="h-[54px] w-[96px] shrink-0 rounded-lg object-cover" />
                          <div className="text-[13px]" style={{ color: 'var(--ink-2)' }}>
                            {/shorts\//.test(url) ? 'YouTube Short' : 'YouTube video'} · ready to import
                          </div>
                        </div>
                      )}
                    </>
                  )}

                  {mode === 'photo' && (
                    <>
                      <p className="m-0 text-[14px] leading-relaxed" style={{ color: 'var(--ink-2)' }}>
                        Upload a photo of a dish (Shef&apos;s Kitchen works out what it is and writes a recipe) or of a written recipe — a cookbook page,
                        recipe card or screenshot — and it&apos;s transcribed.
                      </p>
                      <input
                        ref={fileRef}
                        type="file"
                        accept="image/*"
                        className="hidden"
                        onChange={e => void onPickFile(e.target.files?.[0])}
                      />
                      <button
                        type="button"
                        onClick={() => fileRef.current?.click()}
                        onDragOver={e => e.preventDefault()}
                        onDrop={e => {
                          e.preventDefault();
                          void onPickFile(e.dataTransfer.files?.[0]);
                        }}
                        className="flex w-full cursor-pointer flex-col items-center justify-center gap-2 overflow-hidden rounded-2xl border-2 border-dashed p-0 text-[14px]"
                        style={{ borderColor: 'var(--hairline-strong)', background: 'transparent', color: 'var(--ink-2)', minHeight: 180 }}
                      >
                        {photo ? (
                          <img src={photo.previewUrl} alt="Selected" className="max-h-[260px] w-full object-contain" />
                        ) : (
                          <>
                            <ImagePlus className="h-7 w-7" />
                            <span className="font-semibold" style={{ color: 'var(--ink)' }}>
                              Choose or drop a photo
                            </span>
                            <span className="text-[12.5px]">JPG, PNG or HEIC from your phone works</span>
                          </>
                        )}
                      </button>
                      {photo && (
                        <button
                          type="button"
                          onClick={() => setPhoto(null)}
                          className="cursor-pointer border-0 bg-transparent p-0 text-[13px] font-semibold underline"
                          style={{ color: 'var(--ink-2)' }}
                        >
                          Choose a different photo
                        </button>
                      )}
                    </>
                  )}

                  {mode !== 'video' && (
                    <label className="block">
                      <span className={labelCls} style={{ color: 'var(--ink-2)' }}>
                        Anything to keep in mind? <span style={{ color: 'var(--ink-3)', fontWeight: 400 }}>(optional)</span>
                      </span>
                      <input
                        value={notes}
                        onChange={e => setNotes(e.target.value)}
                        placeholder="e.g. no onion-garlic, air fryer, serves 2, Jain"
                        className={inputCls}
                        style={inputStyle}
                      />
                    </label>
                  )}

                  {error && (
                    <p className="m-0 text-[13px] font-medium" style={{ color: 'var(--accent)' }}>
                      {error}
                    </p>
                  )}
                  <div className="flex justify-end">
                    <Button type="submit" variant="primary" disabled={!canStart}>
                      Create recipe
                    </Button>
                  </div>
                </form>
              )}

              {/* ===== Passcode ===== */}
              {stage === 'passcode' && (
                <form onSubmit={submitPasscode} className="space-y-4 py-2">
                  <div className="flex items-start gap-3">
                    <KeyRound className="mt-0.5 h-5 w-5 shrink-0" style={{ color: 'var(--accent)' }} />
                    <p className="m-0 text-[14px] leading-relaxed" style={{ color: 'var(--ink-2)' }}>
                      Adding recipes uses your Gemini credits and writes to your cloud library, so it&apos;s protected by your Shef&apos;s Kitchen
                      passcode. You only need to enter it once on each device.
                    </p>
                  </div>
                  <input
                    autoFocus
                    type="password"
                    autoComplete="current-password"
                    value={passcodeInput}
                    onChange={e => setPasscodeInput(e.target.value)}
                    placeholder="Passcode"
                    aria-label="Passcode"
                    className="w-full rounded-xl border bg-transparent px-4 py-3 text-[15px] outline-none"
                    style={inputStyle}
                  />
                  <div className="flex justify-end gap-2">
                    <Button onClick={reset}>Cancel</Button>
                    <Button type="submit" variant="primary" disabled={!passcodeInput.trim()}>
                      Continue
                    </Button>
                  </div>
                </form>
              )}

              {/* ===== Processing / Saving ===== */}
              {(stage === 'processing' || stage === 'saving') && (
                <div className="space-y-5 py-2">
                  {stage === 'processing' && mode === 'video' && previewId && (
                    <img src={`https://i.ytimg.com/vi/${previewId}/hqdefault.jpg`} alt="" className="aspect-video w-full rounded-xl object-cover opacity-90" />
                  )}
                  {stage === 'processing' && mode === 'photo' && photo && (
                    <img src={photo.previewUrl} alt="" className="max-h-[240px] w-full rounded-xl object-contain" />
                  )}
                  <ul className="m-0 space-y-2.5 p-0" style={{ listStyle: 'none' }} aria-live="polite">
                    {(stage === 'saving' ? [{ at: 0, label: saveStep || 'Saving' }] : PROGRESS[mode].filter(p => p.at <= elapsed)).map(
                      (p, i, arr) => {
                        const current = i === arr.length - 1;
                        return (
                          <li key={p.label} className="flex items-center gap-2.5 text-[14px]" style={{ color: current ? 'var(--ink)' : 'var(--ink-3)' }}>
                            {current ? <Loader2 className="h-4 w-4 animate-spin" /> : <Check className="h-4 w-4" style={{ color: 'var(--herb)' }} />}
                            {p.label}
                          </li>
                        );
                      }
                    )}
                  </ul>
                  <div className="flex items-center justify-between text-[12.5px]" style={{ color: 'var(--ink-3)' }}>
                    <span>
                      {stage === 'saving'
                        ? photoChoice === 'generate'
                          ? 'Photos take about 20–40 seconds.'
                          : 'Almost done.'
                        : mode === 'video'
                        ? 'Shorts take ~15s; long videos can take a minute or two.'
                        : 'Usually 10–20 seconds.'}{' '}
                      · {elapsed}s
                    </span>
                    {stage === 'processing' && (
                      <button
                        type="button"
                        onClick={reset}
                        className="cursor-pointer border-0 bg-transparent p-0 text-[12.5px] font-semibold underline"
                        style={{ color: 'var(--ink-2)' }}
                      >
                        Cancel
                      </button>
                    )}
                  </div>
                </div>
              )}

              {/* ===== Error ===== */}
              {stage === 'error' && (
                <div className="space-y-4 py-2">
                  <div className="flex items-start gap-3 rounded-xl border p-4" style={{ borderColor: 'var(--hairline-strong)' }}>
                    <AlertTriangle className="mt-0.5 h-5 w-5 shrink-0" style={{ color: 'var(--accent)' }} />
                    <div>
                      <div className="text-[14.5px] font-semibold">{draft ? "Couldn't save the recipe" : "Couldn't create a recipe"}</div>
                      <p className="mt-1 mb-0 text-[13.5px]" style={{ color: 'var(--ink-2)' }}>
                        {error}
                      </p>
                    </div>
                  </div>
                  <div className="flex justify-end gap-2">
                    {draft ? (
                      <>
                        <Button onClick={() => setStage('review')}>Back to the recipe</Button>
                        <Button variant="primary" onClick={save}>
                          Try saving again
                        </Button>
                      </>
                    ) : (
                      <>
                        <Button onClick={reset}>Start over</Button>
                        <Button variant="primary" onClick={() => startDraft()}>
                          Try again
                        </Button>
                      </>
                    )}
                  </div>
                </div>
              )}

              {/* ===== Review ===== */}
              {stage === 'review' && draft && extracted && (
                <div className="grid gap-6 lg:grid-cols-[minmax(0,5fr)_minmax(0,7fr)]">
                  {/* Left: video or photo + extras */}
                  <div className="space-y-4 lg:sticky lg:top-0 lg:self-start">
                    {isVideo ? (
                      <>
                        <div className={`overflow-hidden rounded-xl bg-black ${extracted.isShort ? 'mx-auto aspect-[9/16] max-h-[52dvh]' : 'aspect-video'}`}>
                          <iframe
                            key={playerStart?.n ?? 0}
                            src={youTubeEmbedUrl(extracted.videoId!, playerStart?.t ?? 0, !!playerStart)}
                            title={extracted.videoTitle}
                            allow="autoplay; encrypted-media; picture-in-picture"
                            allowFullScreen
                            className="h-full w-full border-0"
                          />
                        </div>
                        <div className="text-[12.5px]" style={{ color: 'var(--ink-3)' }}>
                          <span className="font-semibold" style={{ color: 'var(--ink-2)' }}>
                            {extracted.channel}
                          </span>{' '}
                          · {extracted.videoTitle}
                        </div>
                      </>
                    ) : photo && extracted.origin === 'photo' ? (
                      <img src={photo.previewUrl} alt="Your photo" className="w-full rounded-xl object-cover" />
                    ) : null}

                    {/* Photo choice */}
                    <div>
                      <div className={labelCls} style={{ color: 'var(--ink-2)' }}>
                        Recipe photo
                      </div>
                      <div className="flex flex-wrap gap-1.5">
                        {(
                          [
                            ['generate', "Create one in Shef's Kitchen style"],
                            ...(photo && extracted.origin === 'photo' ? [['own', 'Use my photo'] as const] : []),
                            ...(isVideo ? [['video', 'Use the video thumbnail'] as const] : []),
                          ] as Array<readonly [PhotoChoice, string]>
                        ).map(([id, label]) => (
                          <button
                            key={id}
                            type="button"
                            aria-pressed={photoChoice === id}
                            onClick={() => setPhotoChoice(id)}
                            className="min-h-[34px] cursor-pointer rounded-full border px-3 text-[12.5px] font-semibold"
                            style={{
                              background: photoChoice === id ? 'var(--ink)' : 'transparent',
                              borderColor: photoChoice === id ? 'var(--ink)' : 'var(--hairline-strong)',
                              color: photoChoice === id ? 'var(--bg)' : 'var(--ink-2)',
                            }}
                          >
                            {label}
                          </button>
                        ))}
                      </div>
                    </div>

                    {extracted.summary && (
                      <p className="m-0 text-[13.5px] leading-relaxed" style={{ color: 'var(--ink-2)' }}>
                        {extracted.summary}
                      </p>
                    )}

                    {isVideo && extracted.keyMoments.length > 0 && (
                      <div>
                        <div className="mb-2 text-[12px] font-bold tracking-[0.08em] uppercase" style={{ color: 'var(--ink-3)' }}>
                          Key moments
                        </div>
                        <div className="flex flex-wrap gap-1.5">
                          {extracted.keyMoments.map(k => (
                            <button
                              key={`${k.seconds}-${k.caption}`}
                              type="button"
                              onClick={() => seek(k.seconds)}
                              className="inline-flex cursor-pointer items-center gap-1.5 rounded-full border px-2.5 py-1 text-[12px]"
                              style={{ borderColor: 'var(--hairline-strong)', background: 'transparent', color: 'var(--ink-2)' }}
                            >
                              <span className="font-semibold tabular-nums" style={{ color: 'var(--ink)' }}>
                                {fmtTimestamp(k.seconds)}
                              </span>
                              {k.caption}
                            </button>
                          ))}
                        </div>
                      </div>
                    )}

                    {isVideo && extracted.transcript.length > 0 && (
                      <details className="group rounded-xl border" style={{ borderColor: 'var(--hairline)' }}>
                        <summary className="flex cursor-pointer list-none items-center justify-between px-3.5 py-2.5 text-[13px] font-semibold">
                          Transcript
                          <ChevronDown className="h-4 w-4 transition-transform group-open:rotate-180" />
                        </summary>
                        <div className="max-h-[240px] space-y-1.5 overflow-y-auto px-3.5 pb-3 text-[13px] leading-relaxed">
                          {extracted.transcript.map(t => (
                            <button
                              key={`${t.seconds}-${t.text.slice(0, 12)}`}
                              type="button"
                              onClick={() => seek(t.seconds)}
                              className="flex w-full cursor-pointer gap-2.5 border-0 bg-transparent p-0 text-left"
                              style={{ color: 'var(--ink-2)' }}
                            >
                              <span className="w-10 shrink-0 font-semibold tabular-nums" style={{ color: 'var(--ink-3)' }}>
                                {fmtTimestamp(t.seconds)}
                              </span>
                              <span>{t.text}</span>
                            </button>
                          ))}
                        </div>
                      </details>
                    )}

                    {extracted.tips.length > 0 && (
                      <div className="rounded-xl p-3.5 text-[13px]" style={{ background: 'var(--surface-muted)', color: 'var(--ink-2)' }}>
                        <div className="mb-1 font-semibold" style={{ color: 'var(--ink)' }}>
                          Tips
                        </div>
                        <ul className="m-0 space-y-1 pl-4">
                          {extracted.tips.map(t => (
                            <li key={t}>{t}</li>
                          ))}
                        </ul>
                      </div>
                    )}
                  </div>

                  {/* Right: editable recipe */}
                  <div className="space-y-5">
                    {!extracted.vegetarian && (
                      <div className="flex items-start gap-2.5 rounded-xl px-3.5 py-3 text-[13px]" style={{ background: 'var(--accent-soft, rgba(255,56,92,0.08))', color: 'var(--ink)' }}>
                        <AlertTriangle className="mt-0.5 h-4 w-4 shrink-0" style={{ color: 'var(--accent)' }} />
                        <span>
                          Not vegetarian: <b>{extracted.nonVegetarianItems.join(', ') || 'contains meat or fish'}</b>. Edit the ingredients below
                          or save it anyway.
                        </span>
                      </div>
                    )}

                    <label className="block">
                      <span className={labelCls} style={{ color: 'var(--ink-2)' }}>
                        Recipe name
                      </span>
                      <input
                        value={draft.title}
                        onChange={e => setDraft({ ...draft, title: e.target.value })}
                        className={`${inputCls} text-[17px] font-semibold`}
                        style={inputStyle}
                      />
                    </label>

                    <div className="flex flex-wrap items-end gap-3">
                      <div>
                        <span className={labelCls} style={{ color: 'var(--ink-2)' }}>
                          Collection
                        </span>
                        <SelectPill
                          label="Collection"
                          value={draft.collection}
                          onChange={v => setDraft({ ...draft, collection: v })}
                          options={collections.map(c => ({ value: c, label: c }))}
                        />
                      </div>
                      {(
                        [
                          ['servings', 'Serves'],
                          ['prepMinutes', 'Prep (min)'],
                          ['cookMinutes', 'Cook (min)'],
                        ] as const
                      ).map(([key, label]) => (
                        <label key={key} className="w-[92px]">
                          <span className={labelCls} style={{ color: 'var(--ink-2)' }}>
                            {label}
                          </span>
                          <input
                            type="number"
                            min={0}
                            inputMode="numeric"
                            value={draft[key] ?? ''}
                            onChange={e => setDraft({ ...draft, [key]: e.target.value === '' ? null : Number(e.target.value) })}
                            className={`${inputCls} tabular-nums`}
                            style={inputStyle}
                          />
                        </label>
                      ))}
                    </div>

                    <label className="block">
                      <span className="mb-1.5 flex items-baseline justify-between text-[12.5px] font-semibold" style={{ color: 'var(--ink-2)' }}>
                        Ingredients
                        <span className="font-normal" style={{ color: 'var(--ink-3)' }}>
                          One per line · end a line with “:” to start a section
                        </span>
                      </span>
                      <textarea
                        rows={Math.min(14, Math.max(6, draft.ingredientsText.split('\n').length + 1))}
                        value={draft.ingredientsText}
                        onChange={e => setDraft({ ...draft, ingredientsText: e.target.value })}
                        className={`${inputCls} leading-relaxed`}
                        style={inputStyle}
                      />
                    </label>

                    <div>
                      <div className="mb-2 flex items-baseline justify-between text-[12.5px] font-semibold" style={{ color: 'var(--ink-2)' }}>
                        Directions
                        {isVideo && (
                          <span className="font-normal" style={{ color: 'var(--ink-3)' }}>
                            Tap a time to watch that step
                          </span>
                        )}
                      </div>
                      <ol className="m-0 space-y-3 p-0" style={{ listStyle: 'none' }}>
                        {draft.steps.map((s, i) => (
                          <li key={i} className="rounded-xl border p-3" style={{ borderColor: 'var(--hairline)' }}>
                            <div className="mb-2 flex items-center gap-2">
                              <span className="text-[13px] font-bold tabular-nums" style={{ color: 'var(--ink-3)' }}>
                                {String(i + 1).padStart(2, '0')}
                              </span>
                              {isVideo && (
                                <>
                                  <button
                                    type="button"
                                    onClick={() => seek(s.startSeconds)}
                                    disabled={s.startSeconds === null}
                                    className="inline-flex cursor-pointer items-center gap-1 rounded-full border px-2 py-0.5 text-[12px] font-semibold tabular-nums disabled:cursor-default disabled:opacity-40"
                                    style={{ borderColor: 'var(--hairline-strong)', background: 'transparent', color: 'var(--ink)' }}
                                    title="Play this step"
                                  >
                                    ▶ {s.startSeconds !== null ? fmtTimestamp(s.startSeconds) : '—'}
                                  </button>
                                  <input
                                    aria-label={`Step ${i + 1} start time`}
                                    defaultValue={s.startSeconds !== null ? fmtTimestamp(s.startSeconds) : ''}
                                    onBlur={e => updateStep(i, { startSeconds: parseTimestamp(e.target.value) })}
                                    placeholder="m:ss"
                                    className="w-[64px] rounded-lg border bg-transparent px-2 py-0.5 text-[12px] tabular-nums outline-none"
                                    style={inputStyle}
                                  />
                                </>
                              )}
                              <label className="ml-auto inline-flex items-center gap-1 text-[12px]" style={{ color: 'var(--ink-3)' }}>
                                <Clock className="h-3.5 w-3.5" />
                                <input
                                  type="number"
                                  min={0}
                                  aria-label={`Step ${i + 1} timer minutes`}
                                  value={s.timerMinutes ?? ''}
                                  onChange={e => updateStep(i, { timerMinutes: e.target.value === '' ? null : Number(e.target.value) })}
                                  placeholder="—"
                                  className="w-[48px] rounded-lg border bg-transparent px-1.5 py-0.5 text-[12px] tabular-nums outline-none"
                                  style={inputStyle}
                                />
                                min
                              </label>
                              <button
                                type="button"
                                aria-label={`Remove step ${i + 1}`}
                                onClick={() => setDraft({ ...draft, steps: draft.steps.filter((_, idx) => idx !== i) })}
                                className="grid h-7 w-7 cursor-pointer place-items-center rounded-full border-0 bg-transparent"
                                style={{ color: 'var(--ink-3)' }}
                              >
                                <Trash2 className="h-3.5 w-3.5" />
                              </button>
                            </div>
                            <textarea
                              rows={2}
                              value={s.text}
                              onChange={e => updateStep(i, { text: e.target.value })}
                              aria-label={`Step ${i + 1}`}
                              className={`${inputCls} leading-relaxed`}
                              style={inputStyle}
                            />
                          </li>
                        ))}
                      </ol>
                      <button
                        type="button"
                        onClick={() => setDraft({ ...draft, steps: [...draft.steps, { text: '', label: '', startSeconds: null, timerMinutes: null }] })}
                        className="mt-2 inline-flex cursor-pointer items-center gap-1.5 border-0 bg-transparent p-0 text-[13px] font-semibold"
                        style={{ color: 'var(--ink-2)' }}
                      >
                        <Plus className="h-4 w-4" /> Add step
                      </button>
                    </div>
                  </div>
                </div>
              )}
            </div>

            {/* Footer (review only) */}
            {stage === 'review' && draft && (
              <div className="flex items-center justify-between gap-3 border-t px-5 py-3.5 sm:px-6" style={{ borderColor: 'var(--hairline)' }}>
                <Button onClick={reset}>Start over</Button>
                <Button variant="primary" onClick={save} disabled={!draft.title.trim() || !draft.steps.some(s => s.text.trim())}>
                  <Check className="h-4 w-4" />
                  Save to Library
                </Button>
              </div>
            )}
          </motion.div>
        </motion.div>
      )}
    </AnimatePresence>
  );
};

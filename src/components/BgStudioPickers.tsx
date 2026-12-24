import React, { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { createPortal } from 'react-dom';
import { Check, ChevronDown, FolderKanban, Search, Shapes, Sparkles, X } from 'lucide-react';
import {
  BG_TAXONOMY,
  CATEGORY_OPTIONS,
  COLOR_STYLES,
  COLOR_STYLE_SWATCHES,
  ColorStyleOption,
  findStyleById,
} from '../services/techBgTypes';
import { cn } from '../lib/utils';

interface PortalCoords {
  top?: number;
  bottom?: number;
  left: number;
  width: number;
  maxBodyHeight: number;
}

function usePortalMenuPosition(
  open: boolean,
  triggerRef: React.RefObject<HTMLDivElement | null>,
  preferredWidth: number
): PortalCoords | null {
  const [coords, setCoords] = useState<PortalCoords | null>(null);

  const update = useCallback(() => {
    const el = triggerRef.current;
    if (!el || typeof window === 'undefined') return;
    const rect = el.getBoundingClientRect();
    const vw = window.innerWidth;
    const vh = window.innerHeight;
    const width = Math.min(preferredWidth, Math.max(240, vw - 16));
    const left = Math.max(8, Math.min(rect.right - width, vw - width - 8));
    const spaceBelow = vh - rect.bottom - 12;
    const spaceAbove = rect.top - 12;

    if (spaceBelow < 240 && spaceAbove > spaceBelow) {
      setCoords({
        bottom: vh - rect.top + 6,
        left,
        width,
        maxBodyHeight: Math.max(160, Math.min(320, spaceAbove - 54)),
      });
    } else {
      setCoords({
        top: rect.bottom + 6,
        left,
        width,
        maxBodyHeight: Math.max(160, Math.min(320, spaceBelow - 54)),
      });
    }
  }, [triggerRef, preferredWidth]);

  useEffect(() => {
    if (!open) {
      setCoords(null);
      return;
    }
    update();
    window.addEventListener('resize', update);
    window.addEventListener('scroll', update, true);
    return () => {
      window.removeEventListener('resize', update);
      window.removeEventListener('scroll', update, true);
    };
  }, [open, update]);

  return coords;
}

function useDismissOnOutside(
  open: boolean,
  containerRef: React.RefObject<HTMLDivElement | null>,
  menuRef: React.RefObject<HTMLDivElement | null>,
  onClose: () => void
) {
  useEffect(() => {
    if (!open) return;
    const handleMouseDown = (e: MouseEvent) => {
      const target = e.target as Node;
      const inTrigger = containerRef.current?.contains(target);
      const inMenu = menuRef.current?.contains(target);
      if (!inTrigger && !inMenu) {
        onClose();
      }
    };
    const handleKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') onClose();
    };
    document.addEventListener('mousedown', handleMouseDown);
    document.addEventListener('keydown', handleKeyDown);
    return () => {
      document.removeEventListener('mousedown', handleMouseDown);
      document.removeEventListener('keydown', handleKeyDown);
    };
  }, [open, containerRef, menuRef, onClose]);
}

interface CategoryPickerProps {
  value: string;
  onChange: (value: string) => void;
  theme?: 'dark' | 'light';
}

export function SearchableCategoryPicker({ value, onChange, theme = 'dark' }: CategoryPickerProps) {
  const [open, setOpen] = useState(false);
  const [query, setQuery] = useState('');
  const rootRef = useRef<HTMLDivElement | null>(null);
  const menuRef = useRef<HTMLDivElement | null>(null);
  const inputRef = useRef<HTMLInputElement | null>(null);

  useDismissOnOutside(open, rootRef, menuRef, () => setOpen(false));
  const coords = usePortalMenuPosition(open, rootRef, 360);

  useEffect(() => {
    if (open) {
      setQuery('');
      setTimeout(() => inputRef.current?.focus(), 20);
    }
  }, [open]);

  const filtered = useMemo(() => {
    const q = query.trim().toLowerCase();
    const list = CATEGORY_OPTIONS.map((name) => {
      if (name.startsWith('Auto')) {
        return {
          name,
          count: BG_TAXONOMY.reduce((acc, c) => acc + c.styles.length, 0),
          focus: 'Smart procedural mix across all categories',
          isAuto: true,
        };
      }
      const cat = BG_TAXONOMY.find((c) => c.name === name);
      return {
        name,
        count: cat?.styles.length ?? 0,
        focus: cat?.marketFocus ?? '',
        isAuto: false,
      };
    });
    if (!q) return list;
    return list.filter(
      (item) =>
        item.name.toLowerCase().includes(q) || item.focus.toLowerCase().includes(q)
    );
  }, [query]);

  return (
    <div ref={rootRef} className="relative min-w-0">
      <button
        type="button"
        onClick={() => setOpen((v) => !v)}
        aria-expanded={open}
        className="hg-bevel-well w-full h-9 px-2.5 border rounded-lg text-[11px] font-medium flex items-center justify-between gap-2 transition-all cursor-pointer text-left hover:brightness-110"
        style={{
          borderColor: open ? 'var(--hg-accent)' : 'var(--hg-line)',
          color: 'var(--hg-fg)',
          backgroundColor: 'var(--hg-surface-2)',
        }}
        title={value}
      >
        <span className="flex items-center gap-2 min-w-0">
          <FolderKanban className="w-3.5 h-3.5 shrink-0" style={{ color: 'var(--hg-muted-fg)' }} />
          <span className="truncate">{value}</span>
        </span>
        <ChevronDown
          className={cn('w-3.5 h-3.5 shrink-0 transition-transform', open && 'rotate-180')}
          style={{ color: 'var(--hg-muted-fg)' }}
        />
      </button>

      {open &&
        coords &&
        typeof document !== 'undefined' &&
        createPortal(
          <div
            ref={menuRef}
            data-hazeglow-theme={theme}
            style={{
              position: 'fixed',
              top: coords.top,
              bottom: coords.bottom,
              left: coords.left,
              width: coords.width,
              zIndex: 90,
              color: 'var(--hg-fg)',
            }}
            className="hg-panel rounded-xl overflow-hidden"
          >
            <div
              className="p-2 border-b flex items-center gap-1.5"
              style={{ borderColor: 'var(--hg-line)', backgroundColor: 'var(--hg-surface-2)' }}
            >
              <Search className="w-3.5 h-3.5 shrink-0" style={{ color: 'var(--hg-muted-fg)' }} />
              <input
                ref={inputRef}
                type="text"
                value={query}
                onChange={(e) => setQuery(e.target.value)}
                placeholder={`Search ${BG_TAXONOMY.length} categories...`}
                className="flex-1 min-w-0 bg-transparent text-xs focus:outline-none"
                style={{ color: 'var(--hg-fg)' }}
              />
              {query && (
                <button
                  type="button"
                  onClick={() => setQuery('')}
                  className="cursor-pointer hover:opacity-80"
                  style={{ color: 'var(--hg-muted-fg)' }}
                >
                  <X className="w-3.5 h-3.5" />
                </button>
              )}
            </div>

            <div
              className="hg-scrollbar overflow-y-auto p-1.5 space-y-0.5"
              style={{ maxHeight: coords.maxBodyHeight }}
            >
              {filtered.length === 0 ? (
                <div className="px-3 py-6 text-center text-xs" style={{ color: 'var(--hg-muted-fg)' }}>
                  No matching categories
                </div>
              ) : (
                filtered.map((item) => {
                  const active = item.name === value;
                  return (
                    <button
                      key={item.name}
                      type="button"
                      onClick={() => {
                        onChange(item.name);
                        setOpen(false);
                      }}
                      className={cn(
                        'w-full px-2.5 py-2 rounded-lg text-left transition-colors cursor-pointer flex items-start justify-between gap-2',
                        active ? 'hg-bevel-raised' : 'hover:bg-white/5'
                      )}
                      style={{
                        backgroundColor: active ? 'var(--hg-surface-2)' : 'transparent',
                        color: 'var(--hg-fg)',
                      }}
                    >
                      <div className="min-w-0">
                        <div className="flex items-center gap-1.5">
                          {item.isAuto && (
                            <Sparkles className="w-3 h-3 shrink-0" style={{ color: 'var(--hg-accent)' }} />
                          )}
                          <span className="text-xs font-semibold truncate">{item.name}</span>
                        </div>
                        <p className="text-[10px] truncate mt-0.5" style={{ color: 'var(--hg-muted-fg)' }}>
                          {item.focus}
                        </p>
                      </div>
                      <div className="flex items-center gap-1.5 shrink-0 pt-0.5">
                        <span className="text-[10px] font-mono tabular-nums" style={{ color: 'var(--hg-muted-fg)' }}>
                          {item.count}
                        </span>
                        {active && (
                          <Check className="w-3.5 h-3.5" style={{ color: 'var(--hg-accent)' }} />
                        )}
                      </div>
                    </button>
                  );
                })
              )}
            </div>
          </div>,
          document.body
        )}
    </div>
  );
}

interface StylePickerProps {
  category: string;
  value: string;
  onChange: (styleId: string) => void;
  theme?: 'dark' | 'light';
}

export function SearchableStylePicker({ category, value, onChange, theme = 'dark' }: StylePickerProps) {
  const [open, setOpen] = useState(false);
  const [query, setQuery] = useState('');
  const rootRef = useRef<HTMLDivElement | null>(null);
  const menuRef = useRef<HTMLDivElement | null>(null);
  const inputRef = useRef<HTMLInputElement | null>(null);

  useDismissOnOutside(open, rootRef, menuRef, () => setOpen(false));
  const coords = usePortalMenuPosition(open, rootRef, 385);

  useEffect(() => {
    if (open) {
      setQuery('');
      setTimeout(() => inputRef.current?.focus(), 20);
    }
  }, [open]);

  const activeLabel = useMemo(() => {
    if (!value || value === 'procedural-auto') return 'Procedural Auto (Unique)';
    return findStyleById(value)?.style.name || value;
  }, [value]);

  const groups = useMemo(() => {
    const q = query.trim().toLowerCase();
    const isAutoCat = !category || category.startsWith('Auto');
    const sourceCats = isAutoCat
      ? BG_TAXONOMY
      : BG_TAXONOMY.filter((c) => c.name === category);

    return sourceCats
      .map((cat) => {
        const styles = !q
          ? cat.styles
          : cat.styles.filter(
              (s) =>
                s.name.toLowerCase().includes(q) ||
                s.description.toLowerCase().includes(q) ||
                cat.name.toLowerCase().includes(q)
            );
        return { ...cat, styles };
      })
      .filter((c) => c.styles.length > 0);
  }, [category, query]);

  const totalCount = useMemo(
    () => groups.reduce((acc, g) => acc + g.styles.length, 0),
    [groups]
  );

  return (
    <div ref={rootRef} className="relative min-w-0">
      <button
        type="button"
        onClick={() => setOpen((v) => !v)}
        aria-expanded={open}
        className="hg-bevel-well w-full h-9 px-2.5 border rounded-lg text-[11px] font-medium flex items-center justify-between gap-2 transition-all cursor-pointer text-left hover:brightness-110"
        style={{
          borderColor: open ? 'var(--hg-accent)' : 'var(--hg-line)',
          color: 'var(--hg-fg)',
          backgroundColor: 'var(--hg-surface-2)',
        }}
        title={activeLabel}
      >
        <span className="flex items-center gap-2 min-w-0">
          <Shapes className="w-3.5 h-3.5 shrink-0" style={{ color: 'var(--hg-muted-fg)' }} />
          <span className="truncate">{activeLabel}</span>
        </span>
        <ChevronDown
          className={cn('w-3.5 h-3.5 shrink-0 transition-transform', open && 'rotate-180')}
          style={{ color: 'var(--hg-muted-fg)' }}
        />
      </button>

      {open &&
        coords &&
        typeof document !== 'undefined' &&
        createPortal(
          <div
            ref={menuRef}
            data-hazeglow-theme={theme}
            style={{
              position: 'fixed',
              top: coords.top,
              bottom: coords.bottom,
              left: coords.left,
              width: coords.width,
              zIndex: 90,
              color: 'var(--hg-fg)',
            }}
            className="hg-panel rounded-xl overflow-hidden"
          >
            <div
              className="p-2 border-b flex items-center gap-1.5"
              style={{ borderColor: 'var(--hg-line)', backgroundColor: 'var(--hg-surface-2)' }}
            >
              <Search className="w-3.5 h-3.5 shrink-0" style={{ color: 'var(--hg-muted-fg)' }} />
              <input
                ref={inputRef}
                type="text"
                value={query}
                onChange={(e) => setQuery(e.target.value)}
                placeholder={`Search ${totalCount} pattern & style engines...`}
                className="flex-1 min-w-0 bg-transparent text-xs focus:outline-none"
                style={{ color: 'var(--hg-fg)' }}
              />
              {query && (
                <button
                  type="button"
                  onClick={() => setQuery('')}
                  className="cursor-pointer hover:opacity-80"
                  style={{ color: 'var(--hg-muted-fg)' }}
                >
                  <X className="w-3.5 h-3.5" />
                </button>
              )}
            </div>

            <div
              className="hg-scrollbar overflow-y-auto p-1.5 space-y-2"
              style={{ maxHeight: coords.maxBodyHeight }}
            >
              {!query.trim() && (
                <button
                  type="button"
                  onClick={() => {
                    onChange('procedural-auto');
                    setOpen(false);
                  }}
                  className={cn(
                    'w-full px-2.5 py-2 rounded-lg text-left transition-colors cursor-pointer flex items-center justify-between gap-2',
                    value === 'procedural-auto' ? 'hg-bevel-raised' : 'hover:bg-white/5'
                  )}
                  style={{
                    backgroundColor:
                      value === 'procedural-auto' ? 'var(--hg-surface-2)' : 'transparent',
                    color: 'var(--hg-fg)',
                  }}
                >
                  <div className="min-w-0">
                    <div className="flex items-center gap-1.5 text-xs font-semibold">
                      <Sparkles className="w-3.5 h-3.5 shrink-0" style={{ color: 'var(--hg-accent)' }} />
                      Procedural Auto (Unique)
                    </div>
                    <p className="text-[10px] mt-0.5" style={{ color: 'var(--hg-muted-fg)' }}>
                      Selects distinct geometry &amp; shaders per seed
                    </p>
                  </div>
                  {value === 'procedural-auto' && (
                    <Check className="w-3.5 h-3.5 shrink-0" style={{ color: 'var(--hg-accent)' }} />
                  )}
                </button>
              )}

              {groups.length === 0 ? (
                <div className="px-3 py-6 text-center text-xs" style={{ color: 'var(--hg-muted-fg)' }}>
                  No matching patterns or styles
                </div>
              ) : (
                groups.map((group) => (
                  <div key={group.id} className="space-y-0.5">
                    <div
                      className="px-2.5 pt-1.5 pb-0.5 text-[10px] font-semibold flex items-center justify-between"
                      style={{ color: 'var(--hg-muted-fg)' }}
                    >
                      <span className="truncate">{group.name}</span>
                      <span className="font-mono tabular-nums">{group.styles.length}</span>
                    </div>
                    {group.styles.map((st) => {
                      const active = value === st.id;
                      return (
                        <button
                          key={st.id}
                          type="button"
                          onClick={() => {
                            onChange(st.id);
                            setOpen(false);
                          }}
                          className={cn(
                            'w-full px-2.5 py-1.5 rounded-lg text-left transition-colors cursor-pointer flex items-start justify-between gap-2',
                            active ? 'hg-bevel-raised' : 'hover:bg-white/5'
                          )}
                          style={{
                            backgroundColor: active ? 'var(--hg-surface-2)' : 'transparent',
                            color: 'var(--hg-fg)',
                          }}
                        >
                          <div className="min-w-0">
                            <div className="text-xs font-semibold truncate">{st.name}</div>
                            <p
                              className="text-[10px] line-clamp-1 mt-0.5"
                              style={{ color: 'var(--hg-muted-fg)' }}
                            >
                              {st.description}
                            </p>
                          </div>
                          <div className="flex items-center gap-1.5 shrink-0 pt-0.5">
                            <span
                              className="text-[9px] font-mono"
                              style={{ color: 'var(--hg-muted-fg)' }}
                            >
                              {st.supportsTransparency ? 'α' : ''}
                            </span>
                            {active && (
                              <Check className="w-3.5 h-3.5" style={{ color: 'var(--hg-accent)' }} />
                            )}
                          </div>
                        </button>
                      );
                    })}
                  </div>
                ))
              )}
            </div>
          </div>,
          document.body
        )}
    </div>
  );
}

interface ColorDirectionPickerProps {
  value: ColorStyleOption;
  onChange: (value: ColorStyleOption) => void;
  theme?: 'dark' | 'light';
}

export function SearchableColorPicker({ value, onChange, theme = 'dark' }: ColorDirectionPickerProps) {
  const [open, setOpen] = useState(false);
  const [query, setQuery] = useState('');
  const rootRef = useRef<HTMLDivElement | null>(null);
  const menuRef = useRef<HTMLDivElement | null>(null);
  const inputRef = useRef<HTMLInputElement | null>(null);

  useDismissOnOutside(open, rootRef, menuRef, () => setOpen(false));
  const coords = usePortalMenuPosition(open, rootRef, 340);

  useEffect(() => {
    if (open) {
      setQuery('');
      setTimeout(() => inputRef.current?.focus(), 20);
    }
  }, [open]);

  const filtered = useMemo(() => {
    const q = query.trim().toLowerCase();
    if (!q) return COLOR_STYLES;
    return COLOR_STYLES.filter((c) => c.toLowerCase().includes(q));
  }, [query]);

  const activeSwatches = COLOR_STYLE_SWATCHES[value] || COLOR_STYLE_SWATCHES['Random / Procedural'];

  return (
    <div ref={rootRef} className="relative min-w-0">
      <button
        type="button"
        onClick={() => setOpen((v) => !v)}
        aria-expanded={open}
        className="hg-bevel-well w-full h-9 px-2.5 border rounded-lg text-[11px] font-medium flex items-center justify-between gap-1.5 transition-all cursor-pointer text-left hover:brightness-110"
        style={{
          borderColor: open ? 'var(--hg-accent)' : 'var(--hg-line)',
          color: 'var(--hg-fg)',
          backgroundColor: 'var(--hg-surface-2)',
        }}
        title={value}
      >
        <div className="flex items-center gap-1.5 min-w-0">
          <span className="flex items-center -space-x-1 shrink-0">
            {activeSwatches.map((hex, idx) => (
              <span
                key={idx}
                className="w-2.5 h-2.5 rounded-full border shadow-xs"
                style={{ backgroundColor: hex, borderColor: 'var(--hg-surface)' }}
              />
            ))}
          </span>
          <span className="truncate">{value}</span>
        </div>
        <ChevronDown
          className={cn('w-3.5 h-3.5 shrink-0 transition-transform', open && 'rotate-180')}
          style={{ color: 'var(--hg-muted-fg)' }}
        />
      </button>

      {open &&
        coords &&
        typeof document !== 'undefined' &&
        createPortal(
          <div
            ref={menuRef}
            data-hazeglow-theme={theme}
            style={{
              position: 'fixed',
              top: coords.top,
              bottom: coords.bottom,
              left: coords.left,
              width: coords.width,
              zIndex: 90,
              color: 'var(--hg-fg)',
            }}
            className="hg-panel rounded-xl overflow-hidden"
          >
            <div
              className="p-2 border-b flex items-center gap-1.5"
              style={{ borderColor: 'var(--hg-line)', backgroundColor: 'var(--hg-surface-2)' }}
            >
              <Search className="w-3.5 h-3.5 shrink-0" style={{ color: 'var(--hg-muted-fg)' }} />
              <input
                ref={inputRef}
                type="text"
                value={query}
                onChange={(e) => setQuery(e.target.value)}
                placeholder="Search 25 color palettes..."
                className="flex-1 min-w-0 bg-transparent text-xs focus:outline-none"
                style={{ color: 'var(--hg-fg)' }}
              />
              {query && (
                <button
                  type="button"
                  onClick={() => setQuery('')}
                  className="cursor-pointer hover:opacity-80"
                  style={{ color: 'var(--hg-muted-fg)' }}
                >
                  <X className="w-3.5 h-3.5" />
                </button>
              )}
            </div>

            <div
              className="hg-scrollbar overflow-y-auto p-1.5 space-y-0.5"
              style={{ maxHeight: coords.maxBodyHeight }}
            >
              {filtered.length === 0 ? (
                <div className="px-3 py-6 text-center text-xs" style={{ color: 'var(--hg-muted-fg)' }}>
                  No matching palettes
                </div>
              ) : (
                filtered.map((cs) => {
                  const swatches = COLOR_STYLE_SWATCHES[cs];
                  const active = cs === value;
                  return (
                    <button
                      key={cs}
                      type="button"
                      onClick={() => {
                        onChange(cs);
                        setOpen(false);
                      }}
                      className={cn(
                        'w-full px-2.5 py-1.5 rounded-lg text-left transition-colors cursor-pointer flex items-center justify-between gap-2',
                        active ? 'hg-bevel-raised' : 'hover:bg-white/5'
                      )}
                      style={{
                        backgroundColor: active ? 'var(--hg-surface-2)' : 'transparent',
                        color: 'var(--hg-fg)',
                      }}
                    >
                      <div className="flex items-center gap-2 min-w-0">
                        <span className="flex items-center -space-x-1 shrink-0">
                          {swatches.map((hex, i) => (
                            <span
                              key={i}
                              className="w-3 h-3 rounded-full border shadow-xs"
                              style={{ backgroundColor: hex, borderColor: 'var(--hg-surface)' }}
                            />
                          ))}
                        </span>
                        <span className="text-xs font-medium truncate">{cs}</span>
                      </div>
                      {active && (
                        <Check className="w-3.5 h-3.5 shrink-0" style={{ color: 'var(--hg-accent)' }} />
                      )}
                    </button>
                  );
                })
              )}
            </div>
          </div>,
          document.body
        )}
    </div>
  );
}

import React, { useEffect, useMemo, useRef, useState } from 'react';
import { Palette, Search, Sparkles } from 'lucide-react';
import type { ThemeDefinition } from '../../shared/types';

export interface CommandItem {
  id: string;
  label: string;
  group: string;
  hint?: string;
  onRun: () => void;
}

interface CommandPaletteProps {
  open: boolean;
  onClose: () => void;
  themes: ThemeDefinition[];
  commands: CommandItem[];
  onPickTheme: (theme: ThemeDefinition) => void;
}

export const CommandPalette: React.FC<CommandPaletteProps> = ({
  open,
  onClose,
  themes,
  commands,
  onPickTheme
}) => {
  const [query, setQuery] = useState('');
  const inputRef = useRef<HTMLInputElement>(null);

  useEffect(() => {
    if (open) {
      setQuery('');
      setTimeout(() => inputRef.current?.focus(), 20);
    }
  }, [open]);

  const items = useMemo<CommandItem[]>(() => {
    const themeItems: CommandItem[] = themes.map((t) => ({
      id: `theme-${t.id}`,
      label: t.name,
      group: 'Themes',
      hint: t.supportedApps.join(', '),
      onRun: () => onPickTheme(t)
    }));
    const all = [...commands, ...themeItems];
    const q = query.trim().toLowerCase();
    if (!q) return all.slice(0, 18);
    return all
      .filter(
        (item) =>
          item.label.toLowerCase().includes(q) ||
          item.group.toLowerCase().includes(q) ||
          (item.hint || '').toLowerCase().includes(q)
      )
      .slice(0, 24);
  }, [themes, commands, query, onPickTheme]);

  if (!open) return null;

  return (
    <div className="modal-backdrop" onClick={onClose}>
      <div
        className="modal"
        style={{ maxWidth: 580, padding: 14 }}
        onClick={(e) => e.stopPropagation()}
      >
        <div className="row" style={{ padding: '4px 6px 12px', borderBottom: '1px solid var(--ats-border)' }}>
          <Search size={16} color="var(--ats-accent)" />
          <input
            ref={inputRef}
            className="input"
            style={{ border: 'none', background: 'transparent', padding: '4px 2px', fontSize: 13.5 }}
            placeholder="Search themes, pages, or quick actions..."
            value={query}
            onChange={(e) => setQuery(e.target.value)}
            onKeyDown={(e) => {
              if (e.key === 'Escape') onClose();
              if (e.key === 'Enter' && items[0]) {
                items[0].onRun();
                onClose();
              }
            }}
          />
          <span className="kbd-chip">ESC</span>
        </div>

        <div style={{ maxHeight: 360, overflowY: 'auto', marginTop: 8 }} className="stack">
          {items.length === 0 ? (
            <div style={{ padding: 18, textAlign: 'center', color: 'var(--ats-text-muted)' }}>
              No matches found.
            </div>
          ) : (
            items.map((item) => (
              <button
                key={item.id}
                className="cmd-item"
                onClick={() => {
                  item.onRun();
                  onClose();
                }}
              >
                <div className="row">
                  {item.group === 'Themes' ? (
                    <Palette size={14} color="var(--ats-accent)" />
                  ) : (
                    <Sparkles size={14} color="var(--ats-text-muted)" />
                  )}
                  <span>{item.label}</span>
                </div>
                <span style={{ fontSize: 11, color: 'var(--ats-text-dim)' }}>{item.hint || item.group}</span>
              </button>
            ))
          )}
        </div>
      </div>
    </div>
  );
};

import React, { useState } from 'react';
import { hexToHsl, hexToRgb, hslToHex, isValidHex, normalizeHex, rgbToHex } from '../../shared/colors';
import type { PropertyScope } from '../../shared/types';

interface ColorInputProps {
  label: string;
  description: string;
  value: string;
  scope: PropertyScope;
  onChange: (hex: string) => void;
}

const SCOPE_META: Record<PropertyScope, { label: string; cls: string }> = {
  native: { label: 'Native', cls: 'status-pill ok' },
  uxp: { label: 'UXP Panel', cls: 'status-pill info' },
  experimental: { label: 'Experimental', cls: 'status-pill warn' },
  preview: { label: 'Preview Only', cls: 'status-pill purple' }
};

export const ColorInput: React.FC<ColorInputProps> = ({
  label,
  description,
  value,
  scope,
  onChange
}) => {
  const [mode, setMode] = useState<'hex' | 'rgb' | 'hsl'>('hex');
  const [draftHex, setDraftHex] = useState(value);
  const rgb = hexToRgb(value);
  const hsl = hexToHsl(value);
  const badge = SCOPE_META[scope];

  const handleHexBlur = () => {
    if (isValidHex(draftHex)) {
      onChange(normalizeHex(draftHex));
    } else {
      setDraftHex(value);
    }
  };

  return (
    <div className="color-editor-item">
      <div className="row between">
        <div>
          <strong style={{ fontSize: 12 }}>{label}</strong>
          <div style={{ fontSize: 10.5, color: 'var(--text-dim)' }}>{description}</div>
        </div>
        <span className={badge.cls} style={{ fontSize: 10, padding: '2px 7px' }}>
          {badge.label}
        </span>
      </div>

      <div className="row">
        <input
          type="color"
          value={normalizeHex(value)}
          onChange={(e) => {
            const next = e.target.value.toUpperCase();
            setDraftHex(next);
            onChange(next);
          }}
          style={{
            width: 38,
            height: 28,
            border: '1px solid var(--border-strong)',
            borderRadius: 5,
            background: 'transparent',
            padding: 0,
            cursor: 'pointer'
          }}
          title={`Pick ${label}`}
        />

        <div className="row" style={{ gap: 4 }}>
          {(['hex', 'rgb', 'hsl'] as const).map((m) => (
            <button
              key={m}
              className={`btn btn-sm ${mode === m ? 'btn-primary' : ''}`}
              style={{ padding: '3px 7px', fontSize: 10 }}
              onClick={() => {
                setDraftHex(value);
                setMode(m);
              }}
            >
              {m.toUpperCase()}
            </button>
          ))}
        </div>
      </div>

      {mode === 'hex' && (
        <input
          className="input mono"
          value={draftHex}
          onChange={(e) => {
            setDraftHex(e.target.value);
            if (isValidHex(e.target.value)) {
              onChange(normalizeHex(e.target.value));
            }
          }}
          onBlur={handleHexBlur}
          placeholder="#1A1C22"
        />
      )}

      {mode === 'rgb' && (
        <div className="grid grid-3" style={{ gap: 6 }}>
          {(['r', 'g', 'b'] as const).map((ch) => (
            <input
              key={ch}
              type="number"
              min={0}
              max={255}
              className="input mono"
              value={rgb[ch]}
              aria-label={ch.toUpperCase()}
              onChange={(e) => {
                const next = { ...rgb, [ch]: Number(e.target.value) };
                const hex = rgbToHex(next);
                setDraftHex(hex);
                onChange(hex);
              }}
            />
          ))}
        </div>
      )}

      {mode === 'hsl' && (
        <div className="grid grid-3" style={{ gap: 6 }}>
          <input
            type="number"
            min={0}
            max={360}
            className="input mono"
            value={hsl.h}
            aria-label="H"
            onChange={(e) => {
              const hex = hslToHex({ ...hsl, h: Number(e.target.value) });
              setDraftHex(hex);
              onChange(hex);
            }}
          />
          <input
            type="number"
            min={0}
            max={100}
            className="input mono"
            value={hsl.s}
            aria-label="S"
            onChange={(e) => {
              const hex = hslToHex({ ...hsl, s: Number(e.target.value) });
              setDraftHex(hex);
              onChange(hex);
            }}
          />
          <input
            type="number"
            min={0}
            max={100}
            className="input mono"
            value={hsl.l}
            aria-label="L"
            onChange={(e) => {
              const hex = hslToHex({ ...hsl, l: Number(e.target.value) });
              setDraftHex(hex);
              onChange(hex);
            }}
          />
        </div>
      )}
    </div>
  );
};

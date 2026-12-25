import React from 'react';
import { getContrastRatio } from '../../shared/colors';
import type { AdobeAppId, ThemePalette } from '../../shared/types';

interface LivePreviewProps {
  appId: AdobeAppId;
  palette: ThemePalette;
  title: string;
  compareLabel?: string;
}

export const LivePreview: React.FC<LivePreviewProps> = ({
  appId,
  palette,
  title,
  compareLabel
}) => {
  const contrast = getContrastRatio(palette.textColor, palette.panelBackground);
  const contrastOk = contrast >= 4.5;

  const appLabel =
    appId === 'photoshop'
      ? 'Adobe Photoshop'
      : appId === 'premiere'
      ? 'Adobe Premiere Pro'
      : 'Adobe After Effects';

  const noteText =
    appId === 'photoshop'
      ? 'Mockup shows UXP panel colors (official) + UIColors.txt host surfaces (opt-in experimental).'
      : appId === 'premiere'
      ? 'UXP companion panel updates live. Host timeline/toolbar colors are preview-only mockups.'
      : 'AE 26.0 host colors are preview-only mockups. Third-party UXP requires AE Beta 27.1+.';

  return (
    <div
      style={{
        borderRadius: 8,
        overflow: 'hidden',
        border: `1px solid ${palette.borderColor}`,
        background: palette.mainBackground,
        color: palette.textColor
      }}
    >
      {/* Top Toolbar */}
      <div
        style={{
          height: 36,
          padding: '0 12px',
          background: palette.toolbarBackground,
          borderBottom: `1px solid ${palette.borderColor}`,
          display: 'flex',
          alignItems: 'center',
          justifyContent: 'space-between',
          fontSize: 11
        }}
      >
        <div className="row">
          <span
            style={{
              display: 'inline-block',
              width: 8,
              height: 8,
              borderRadius: 999,
              background: palette.accentColor
            }}
          />
          <strong>{appLabel}</strong>
          <span style={{ color: palette.secondaryTextColor }}>— {title}</span>
        </div>
        <div className="row">
          {compareLabel && (
            <span
              style={{
                padding: '2px 6px',
                borderRadius: 4,
                background: palette.selectionColor,
                color: palette.highlightColor,
                fontSize: 10,
                fontWeight: 600
              }}
            >
              {compareLabel}
            </span>
          )}
          <span
            style={{
              fontSize: 10,
              color: contrastOk ? '#34d399' : '#fbbf24'
            }}
          >
            Contrast {contrast}:1
          </span>
        </div>
      </div>

      {/* Body Layout */}
      <div
        style={{
          display: 'grid',
          gridTemplateColumns: '48px 1fr 220px',
          minHeight: 280
        }}
      >
        {/* Sidebar Tool Rail */}
        <div
          style={{
            background: palette.sidebarBackground,
            borderRight: `1px solid ${palette.borderColor}`,
            padding: 8,
            display: 'flex',
            flexDirection: 'column',
            gap: 6,
            alignItems: 'center'
          }}
        >
          {[0, 1, 2, 3, 4].map((i) => (
            <div
              key={i}
              style={{
                width: 28,
                height: 28,
                borderRadius: 5,
                background: i === 1 ? palette.selectionColor : palette.secondaryBackground,
                border: `1px solid ${i === 1 ? palette.accentColor : palette.borderColor}`
              }}
            />
          ))}
        </div>

        {/* Center Workspace */}
        <div
          style={{
            padding: 14,
            display: 'flex',
            flexDirection: 'column',
            gap: 10,
            background: palette.mainBackground
          }}
        >
          <div
            style={{
              flex: 1,
              borderRadius: 6,
              background: palette.secondaryBackground,
              border: `1px solid ${palette.borderColor}`,
              padding: 14,
              display: 'flex',
              flexDirection: 'column',
              justifyContent: 'space-between'
            }}
          >
            <div>
              <div style={{ fontSize: 12, fontWeight: 600 }}>Workspace Preview</div>
              <div style={{ fontSize: 10.5, color: palette.secondaryTextColor, marginTop: 3 }}>
                {noteText}
              </div>
            </div>

            <div style={{ display: 'flex', gap: 6, alignItems: 'center' }}>
              <span
                style={{
                  padding: '4px 10px',
                  borderRadius: 5,
                  background: palette.accentColor,
                  color: '#FFFFFF',
                  fontSize: 11,
                  fontWeight: 600
                }}
              >
                Active Accent
              </span>
              <span
                style={{
                  padding: '4px 10px',
                  borderRadius: 5,
                  background: palette.selectionColor,
                  color: palette.highlightColor,
                  border: `1px solid ${palette.borderColor}`,
                  fontSize: 11
                }}
              >
                Selection
              </span>
              <span
                style={{
                  padding: '4px 10px',
                  borderRadius: 5,
                  background: palette.hoverColor,
                  color: palette.textColor,
                  fontSize: 11
                }}
              >
                Hover State
              </span>
            </div>
          </div>

          {/* Mini Timeline / Layer Strip */}
          <div
            style={{
              height: 48,
              borderRadius: 6,
              background: palette.panelBackground,
              border: `1px solid ${palette.borderColor}`,
              padding: 8,
              display: 'flex',
              alignItems: 'center',
              gap: 8
            }}
          >
            <div style={{ width: '38%', height: 18, borderRadius: 4, background: palette.accentColor }} />
            <div style={{ width: '26%', height: 18, borderRadius: 4, background: palette.selectionColor, border: `1px solid ${palette.highlightColor}` }} />
            <div style={{ width: '22%', height: 18, borderRadius: 4, background: palette.scrollbarColor }} />
          </div>
        </div>

        {/* Right UXP Companion Panel */}
        <div
          style={{
            background: palette.panelBackground,
            borderLeft: `1px solid ${palette.borderColor}`,
            padding: 12,
            display: 'flex',
            flexDirection: 'column',
            gap: 10
          }}
        >
          <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
            <strong style={{ fontSize: 11.5 }}>UXP Panel</strong>
            <span
              style={{
                fontSize: 9.5,
                padding: '2px 5px',
                borderRadius: 4,
                background: palette.activeColor,
                color: '#fff'
              }}
            >
              LIVE
            </span>
          </div>

          <input
            readOnly
            value="Preset Name"
            style={{
              background: palette.inputBackground,
              color: palette.textColor,
              border: `1px solid ${palette.borderColor}`,
              borderRadius: 4,
              padding: '5px 8px',
              fontSize: 11
            }}
          />

          <div
            style={{
              borderRadius: 4,
              border: `1px solid ${palette.borderColor}`,
              background: palette.secondaryBackground,
              padding: 8,
              fontSize: 10.5,
              color: palette.secondaryTextColor
            }}
          >
            Companion panel inherits background, text, border, button, input, and accent tokens.
          </div>

          <button
            style={{
              background: palette.buttonBackground,
              color: palette.buttonText,
              border: `1px solid ${palette.borderColor}`,
              borderRadius: 5,
              padding: '6px 10px',
              fontSize: 11,
              cursor: 'default'
            }}
          >
            Secondary Button
          </button>

          <button
            style={{
              background: palette.accentColor,
              color: '#ffffff',
              border: `1px solid ${palette.accentColor}`,
              borderRadius: 5,
              padding: '6px 10px',
              fontSize: 11,
              fontWeight: 600,
              cursor: 'default'
            }}
          >
            Sync Theme
          </button>
        </div>
      </div>
    </div>
  );
};

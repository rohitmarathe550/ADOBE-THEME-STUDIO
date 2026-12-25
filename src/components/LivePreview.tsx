import React from 'react';
import { getContrastRatio } from '../../shared/colors';
import type { AdobeAppId, ThemePalette } from '../../shared/types';

interface LivePreviewProps {
  appId: AdobeAppId;
  palette: ThemePalette;
  title: string;
  compareLabel?: string;
}

const PREVIEW_IMAGE_BY_APP: Record<AdobeAppId, string> = {
  photoshop: './previews/photoshop.jpg',
  premiere: './previews/premiere.jpg',
  'after-effects': './previews/after-effects.jpg'
};

const APP_LABEL: Record<AdobeAppId, string> = {
  photoshop: 'Adobe Photoshop',
  premiere: 'Adobe Premiere Pro',
  'after-effects': 'Adobe After Effects'
};

export const LivePreview: React.FC<LivePreviewProps> = ({
  appId,
  palette,
  title,
  compareLabel
}) => {
  const contrast = getContrastRatio(palette.textColor, palette.panelBackground);
  const contrastOk = contrast >= 4.5;

  return (
    <div
      style={{
        borderRadius: 10,
        overflow: 'hidden',
        border: `1px solid ${palette.borderColor}`,
        background: palette.mainBackground,
        color: palette.textColor,
        boxShadow: '0 12px 32px rgba(0, 0, 0, 0.45)'
      }}
    >
      {/* Clean Header Bar */}
      <div
        style={{
          height: 32,
          padding: '0 12px',
          background: palette.panelBackground,
          borderBottom: `1px solid ${palette.borderColor}`,
          display: 'flex',
          alignItems: 'center',
          justifyContent: 'space-between',
          fontSize: 11.5
        }}
      >
        <div className="row" style={{ gap: 8 }}>
          <span
            style={{
              width: 9,
              height: 9,
              borderRadius: 999,
              background: palette.accentColor,
              display: 'inline-block'
            }}
          />
          <strong>{APP_LABEL[appId]}</strong>
          <span style={{ color: palette.secondaryTextColor }}>— {title}</span>
        </div>
        <div className="row" style={{ gap: 6 }}>
          {compareLabel && (
            <span
              style={{
                padding: '1px 7px',
                borderRadius: 4,
                background: palette.selectionColor,
                color: palette.highlightColor,
                fontSize: 9.5,
                fontWeight: 700
              }}
            >
              {compareLabel}
            </span>
          )}
          <span style={{ fontSize: 10, color: contrastOk ? '#34d399' : '#fbbf24' }}>
            Contrast {contrast}:1
          </span>
        </div>
      </div>

      {/* Actual Adobe App Screenshot with Live Theme Accent & Background Tint */}
      <div style={{ position: 'relative', background: palette.mainBackground }}>
        <img
          src={PREVIEW_IMAGE_BY_APP[appId]}
          alt={`${APP_LABEL[appId]} preview`}
          style={{
            width: '100%',
            display: 'block',
            maxHeight: 330,
            objectFit: 'cover',
            objectPosition: 'center'
          }}
        />
        {/* Live accent tint strip matching chosen theme */}
        <div
          style={{
            position: 'absolute',
            inset: 0,
            pointerEvents: 'none',
            background: `linear-gradient(135deg, ${palette.mainBackground}66 0%, transparent 45%, ${palette.accentColor}38 100%)`,
            borderBottom: `3px solid ${palette.accentColor}`
          }}
        />
        {/* Accent scrollbar preview indicator */}
        <div
          style={{
            position: 'absolute',
            right: 4,
            top: 28,
            width: 5,
            height: 82,
            borderRadius: 999,
            background: palette.scrollbarColor,
            boxShadow: `0 0 8px ${palette.accentColor}88`
          }}
        />
      </div>

      {/* Compact Live Token Strip */}
      <div
        style={{
          padding: '9px 12px',
          background: palette.panelBackground,
          borderTop: `1px solid ${palette.borderColor}`,
          display: 'flex',
          alignItems: 'center',
          justifyContent: 'space-between',
          gap: 10,
          fontSize: 10.5
        }}
      >
        <div className="row" style={{ gap: 6 }}>
          <span style={{ color: palette.secondaryTextColor }}>BG</span>
          <span style={{ width: 16, height: 16, borderRadius: 4, background: palette.mainBackground, border: `1px solid ${palette.borderColor}`, display: 'inline-block' }} />
          <span style={{ color: palette.secondaryTextColor }}>Panel</span>
          <span style={{ width: 16, height: 16, borderRadius: 4, background: palette.panelBackground, border: `1px solid ${palette.borderColor}`, display: 'inline-block' }} />
          <span style={{ color: palette.secondaryTextColor }}>Accent</span>
          <span style={{ width: 16, height: 16, borderRadius: 4, background: palette.accentColor, display: 'inline-block' }} />
          <span style={{ color: palette.secondaryTextColor }}>Selection</span>
          <span style={{ width: 16, height: 16, borderRadius: 4, background: palette.selectionColor, display: 'inline-block' }} />
        </div>
        <span
          style={{
            padding: '3px 10px',
            borderRadius: 4,
            background: palette.accentColor,
            color: '#FFFFFF',
            fontWeight: 700,
            fontSize: 10
          }}
        >
          ACTIVE ACCENT
        </span>
      </div>
    </div>
  );
};

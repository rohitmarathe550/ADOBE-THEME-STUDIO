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
  const subtleDivider = palette.borderColor;

  return (
    <div
      style={{
        borderRadius: 10,
        overflow: 'hidden',
        border: `1px solid ${subtleDivider}`,
        background: palette.mainBackground,
        color: palette.textColor,
        fontSize: 10.5,
        boxShadow: '0 10px 30px rgba(0,0,0,0.35)'
      }}
    >
      {/* Authentic Adobe Menu Bar */}
      <div
        style={{
          height: 26,
          padding: '0 10px',
          background: palette.toolbarBackground,
          borderBottom: `1px solid ${subtleDivider}`,
          display: 'flex',
          alignItems: 'center',
          justifyContent: 'space-between',
          fontSize: 10
        }}
      >
        <div className="row" style={{ gap: 10 }}>
          <span
            style={{
              padding: '1px 5px',
              borderRadius: 3,
              background: appId === 'photoshop' ? '#001E36' : appId === 'premiere' ? '#00005B' : '#00005B',
              color: appId === 'photoshop' ? '#31A8FF' : appId === 'premiere' ? '#9999FF' : '#9999FF',
              fontWeight: 700,
              fontSize: 9.5
            }}
          >
            {appId === 'photoshop' ? 'Ps' : appId === 'premiere' ? 'Pr' : 'Ae'}
          </span>
          <span style={{ color: palette.secondaryTextColor }}>
            {appId === 'photoshop'
              ? 'File  Edit  Image  Layer  Type  Select  Filter  View  Window'
              : appId === 'premiere'
              ? 'File  Edit  Clip  Sequence  Markers  Graphics  View  Window'
              : 'File  Edit  Composition  Layer  Effect  Animation  View  Window'}
          </span>
        </div>
        <div className="row" style={{ gap: 6 }}>
          {compareLabel && (
            <span
              style={{
                padding: '1px 5px',
                borderRadius: 3,
                background: palette.selectionColor,
                color: palette.highlightColor,
                fontSize: 9,
                fontWeight: 700
              }}
            >
              {compareLabel}
            </span>
          )}
          <span style={{ fontSize: 9.5, color: contrastOk ? '#34d399' : '#fbbf24' }}>
            {contrast}:1
          </span>
        </div>
      </div>

      {/* PHOTOSHOP ACTUAL UI PREVIEW */}
      {appId === 'photoshop' && (
        <div>
          {/* Options Bar */}
          <div
            style={{
              height: 26,
              padding: '0 10px',
              background: palette.panelBackground,
              borderBottom: `1px solid ${subtleDivider}`,
              display: 'flex',
              alignItems: 'center',
              gap: 10,
              fontSize: 9.5
            }}
          >
            <span style={{ color: palette.secondaryTextColor }}>Auto-Select</span>
            <span
              style={{
                padding: '1px 8px',
                borderRadius: 3,
                background: palette.inputBackground,
                border: `1px solid ${palette.accentColor}`,
                color: palette.textColor
              }}
            >
              Layer ▾
            </span>
            <span style={{ color: palette.secondaryTextColor }}>Opacity:</span>
            <span
              style={{
                padding: '1px 6px',
                borderRadius: 3,
                background: palette.inputBackground,
                border: `1px solid ${palette.accentColor}`,
                color: palette.textColor
              }}
            >
              100%
            </span>
            <span style={{ marginLeft: 'auto', color: palette.secondaryTextColor }}>{title}</span>
          </div>

          <div style={{ display: 'grid', gridTemplateColumns: '30px 1fr 195px', minHeight: 270 }}>
            {/* Tool Rail */}
            <div
              style={{
                background: palette.panelBackground,
                borderRight: `1px solid ${subtleDivider}`,
                padding: '6px 4px',
                display: 'flex',
                flexDirection: 'column',
                alignItems: 'center',
                gap: 5
              }}
            >
              {['↖', '⬚', 'Lasso', '⌖', 'T', '✎', '🔍'].map((tool, i) => (
                <div
                  key={tool}
                  style={{
                    width: 20,
                    height: 20,
                    borderRadius: 4,
                    display: 'grid',
                    placeItems: 'center',
                    fontSize: i === 2 ? 7 : 10,
                    background: i === 0 ? palette.accentColor : 'transparent',
                    color: i === 0 ? '#FFFFFF' : palette.textColor
                  }}
                >
                  {i === 2 ? '✦' : tool}
                </div>
              ))}
            </div>

            {/* Canvas Surround + Document + Accent Scrollbar */}
            <div
              style={{
                position: 'relative',
                background: palette.mainBackground,
                padding: 16,
                display: 'grid',
                placeItems: 'center'
              }}
            >
              {/* Mini Ruler Top */}
              <div
                style={{
                  position: 'absolute',
                  top: 0,
                  left: 0,
                  right: 0,
                  height: 10,
                  background: palette.sidebarBackground,
                  borderBottom: `1px solid ${subtleDivider}`,
                  opacity: 0.9
                }}
              />
              {/* Artboard */}
              <div
                style={{
                  width: '82%',
                  height: 185,
                  borderRadius: 4,
                  background: 'linear-gradient(135deg, #1d4ed8 0%, #0ea5e9 45%, #ec4899 100%)',
                  display: 'flex',
                  flexDirection: 'column',
                  justifyContent: 'space-between',
                  padding: 12,
                  boxShadow: '0 8px 24px rgba(0,0,0,0.45)'
                }}
              >
                <span style={{ alignSelf: 'flex-start', padding: '2px 7px', borderRadius: 3, background: '#ff1e1e', color: '#fff', fontWeight: 700, fontSize: 9 }}>
                  LIVE
                </span>
                <div style={{ color: '#fff', fontWeight: 800, fontSize: 13, textAlign: 'center', textShadow: '0 2px 6px rgba(0,0,0,0.5)' }}>
                  CANVAS PREVIEW
                </div>
              </div>
              {/* Accent Scrollbar */}
              <div
                style={{
                  position: 'absolute',
                  right: 3,
                  top: 40,
                  width: 5,
                  height: 95,
                  borderRadius: 99,
                  background: palette.scrollbarColor
                }}
              />
            </div>

            {/* Right Panels: Properties + Layers (NO loud colored divider lines!) */}
            <div
              style={{
                background: palette.panelBackground,
                borderLeft: `1px solid ${subtleDivider}`,
                display: 'flex',
                flexDirection: 'column'
              }}
            >
              {/* Properties */}
              <div style={{ padding: 8, borderBottom: `1px solid ${subtleDivider}` }}>
                <div style={{ display: 'flex', gap: 8, fontSize: 9.5, marginBottom: 6 }}>
                  <strong style={{ color: palette.textColor }}>Properties</strong>
                  <span style={{ color: palette.secondaryTextColor }}>Adjustments</span>
                </div>
                <div className="row" style={{ gap: 5, marginBottom: 5 }}>
                  <div style={{ flex: 1, padding: '3px 6px', borderRadius: 3, background: palette.inputBackground, border: `1px solid ${palette.accentColor}`, fontSize: 9 }}>
                    W: 1920 px
                  </div>
                  <div style={{ flex: 1, padding: '3px 6px', borderRadius: 3, background: palette.inputBackground, border: `1px solid ${palette.accentColor}`, fontSize: 9 }}>
                    H: 1080 px
                  </div>
                </div>
                <div style={{ padding: '3px 6px', borderRadius: 3, background: palette.inputBackground, border: `1px solid ${palette.accentColor}`, fontSize: 9 }}>
                  Orbitron • Bold ▾
                </div>
              </div>

              {/* Layers Panel — Clean Neutral Dividers */}
              <div style={{ padding: 8, flex: 1, display: 'flex', flexDirection: 'column', gap: 4 }}>
                <div style={{ display: 'flex', gap: 8, fontSize: 9.5, marginBottom: 3 }}>
                  <strong style={{ color: palette.textColor }}>Layers</strong>
                  <span style={{ color: palette.secondaryTextColor }}>Channels</span>
                  <span style={{ color: palette.secondaryTextColor }}>Paths</span>
                </div>
                {[
                  { name: 'TITLE TEXT', tag: 'T', active: true },
                  { name: 'Color Grade LUT', tag: '◐', active: false },
                  { name: 'Main Subject', tag: '▣', active: false },
                  { name: 'Background', tag: '🔒', active: false }
                ].map((layer) => (
                  <div
                    key={layer.name}
                    style={{
                      display: 'flex',
                      alignItems: 'center',
                      gap: 6,
                      padding: '5px 6px',
                      borderRadius: 3,
                      background: layer.active ? palette.selectionColor : 'transparent',
                      borderBottom: `1px solid ${subtleDivider}`
                    }}
                  >
                    <span style={{ fontSize: 8.5, color: palette.secondaryTextColor }}>👁</span>
                    <span
                      style={{
                        width: 18,
                        height: 15,
                        borderRadius: 2,
                        display: 'grid',
                        placeItems: 'center',
                        fontSize: 9,
                        background: layer.active ? palette.accentColor : palette.secondaryBackground,
                        color: '#fff'
                      }}
                    >
                      {layer.tag}
                    </span>
                    <span style={{ fontSize: 9.5, color: palette.textColor }}>{layer.name}</span>
                  </div>
                ))}
              </div>
            </div>
          </div>
        </div>
      )}

      {/* PREMIERE PRO ACTUAL UI PREVIEW */}
      {appId === 'premiere' && (
        <div style={{ display: 'flex', flexDirection: 'column', minHeight: 296 }}>
          <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: 1, background: subtleDivider, height: 155 }}>
            <div style={{ background: palette.panelBackground, padding: 8, display: 'flex', flexDirection: 'column' }}>
              <span style={{ fontSize: 9.5, color: palette.secondaryTextColor, marginBottom: 4 }}>Source: clip_01.mp4</span>
              <div style={{ flex: 1, background: palette.mainBackground, borderRadius: 3, display: 'grid', placeItems: 'center', color: palette.secondaryTextColor }}>
                Source Monitor
              </div>
            </div>
            <div style={{ background: palette.panelBackground, padding: 8, display: 'flex', flexDirection: 'column' }}>
              <span style={{ fontSize: 9.5, color: palette.secondaryTextColor, marginBottom: 4 }}>Program: Main Sequence</span>
              <div style={{ flex: 1, background: 'linear-gradient(135deg, #0f172a, #1e293b)', borderRadius: 3, display: 'grid', placeItems: 'center', color: '#e2e8f0', fontWeight: 600 }}>
                1920 × 1080 • 60fps
              </div>
            </div>
          </div>

          <div style={{ display: 'grid', gridTemplateColumns: '170px 1fr', flex: 1, borderTop: `1px solid ${subtleDivider}` }}>
            <div style={{ background: palette.panelBackground, borderRight: `1px solid ${subtleDivider}`, padding: 8 }}>
              <strong style={{ fontSize: 9.5 }}>Project Bin</strong>
              <div className="stack" style={{ gap: 4, marginTop: 6 }}>
                {['01 Footage', '02 Audio', '03 Graphics'].map((f) => (
                  <div key={f} style={{ padding: '3px 6px', borderRadius: 3, background: palette.secondaryBackground, fontSize: 9 }}>
                    {f}
                  </div>
                ))}
              </div>
            </div>
            <div style={{ background: palette.mainBackground, padding: 8, position: 'relative', display: 'flex', flexDirection: 'column', gap: 6 }}>
              <span style={{ fontSize: 9, color: palette.secondaryTextColor }}>Timeline — Sequence 01</span>
              <div style={{ display: 'flex', gap: 4, alignItems: 'center' }}>
                <span style={{ width: 22, fontSize: 8.5, color: palette.secondaryTextColor }}>V2</span>
                <div style={{ width: '32%', height: 18, borderRadius: 3, background: palette.accentColor }} />
                <div style={{ width: '24%', height: 18, borderRadius: 3, background: palette.selectionColor }} />
              </div>
              <div style={{ display: 'flex', gap: 4, alignItems: 'center' }}>
                <span style={{ width: 22, fontSize: 8.5, color: palette.secondaryTextColor }}>V1</span>
                <div style={{ width: '78%', height: 18, borderRadius: 3, background: '#2563eb' }} />
              </div>
              <div style={{ display: 'flex', gap: 4, alignItems: 'center' }}>
                <span style={{ width: 22, fontSize: 8.5, color: palette.secondaryTextColor }}>A1</span>
                <div style={{ width: '70%', height: 16, borderRadius: 3, background: '#059669' }} />
              </div>
              {/* Playhead */}
              <div style={{ position: 'absolute', left: '42%', top: 20, bottom: 8, width: 2, background: palette.highlightColor }} />
            </div>
          </div>
        </div>
      )}

      {/* AFTER EFFECTS ACTUAL UI PREVIEW */}
      {appId === 'after-effects' && (
        <div style={{ display: 'flex', flexDirection: 'column', minHeight: 296 }}>
          <div style={{ display: 'grid', gridTemplateColumns: '130px 1fr 130px', gap: 1, background: subtleDivider, height: 155 }}>
            <div style={{ background: palette.panelBackground, padding: 8 }}>
              <strong style={{ fontSize: 9.5 }}>Project</strong>
              <div className="stack" style={{ gap: 4, marginTop: 6, fontSize: 9 }}>
                <div>Main Comp</div>
                <div style={{ color: palette.secondaryTextColor }}>Intro Logo.ai</div>
                <div style={{ color: palette.secondaryTextColor }}>BG Render.mp4</div>
              </div>
            </div>
            <div style={{ background: palette.mainBackground, display: 'grid', placeItems: 'center', position: 'relative' }}>
              <div style={{ width: '76%', height: 105, border: `1px dashed ${subtleDivider}`, display: 'grid', placeItems: 'center', color: palette.textColor, fontWeight: 700 }}>
                COMP VIEWPORT
              </div>
            </div>
            <div style={{ background: palette.panelBackground, padding: 8 }}>
              <strong style={{ fontSize: 9.5 }}>Effects</strong>
              <div className="stack" style={{ gap: 4, marginTop: 6, fontSize: 9, color: palette.secondaryTextColor }}>
                <div>Glow</div>
                <div>Gaussian Blur</div>
                <div>Lumetri Color</div>
              </div>
            </div>
          </div>

          <div style={{ background: palette.panelBackground, borderTop: `1px solid ${subtleDivider}`, padding: 8, flex: 1, display: 'flex', flexDirection: 'column', gap: 5 }}>
            <strong style={{ fontSize: 9.5 }}>Timeline — Keyframes</strong>
            {[
              { name: '1  Main Title', color: palette.accentColor, k1: '24%', k2: '62%' },
              { name: '2  Glow Shape', color: '#7c3aed', k1: '35%', k2: '78%' },
              { name: '3  Solid BG', color: '#0ea5e9', k1: '10%', k2: '90%' }
            ].map((row) => (
              <div key={row.name} style={{ display: 'grid', gridTemplateColumns: '115px 1fr', alignItems: 'center', gap: 8 }}>
                <span style={{ fontSize: 9 }}>{row.name}</span>
                <div style={{ position: 'relative', height: 16, borderRadius: 3, background: palette.mainBackground }}>
                  <div style={{ position: 'absolute', left: row.k1, right: '10%', top: 2, bottom: 2, borderRadius: 2, background: row.color, opacity: 0.7 }} />
                  <div style={{ position: 'absolute', left: row.k1, top: 4, width: 7, height: 7, background: '#facc15', transform: 'rotate(45deg)' }} />
                  <div style={{ position: 'absolute', left: row.k2, top: 4, width: 7, height: 7, background: '#facc15', transform: 'rotate(45deg)' }} />
                </div>
              </div>
            ))}
          </div>
        </div>
      )}
    </div>
  );
};

import React from 'react';
import { getContrastRatio } from '../../shared/colors';
import type { AdobeAppId, ThemePalette } from '../../shared/types';

interface LivePreviewProps {
  appId: AdobeAppId;
  palette: ThemePalette;
  title: string;
  compareLabel?: string;
}

/**
 * 100% live-themed interactive HTML/CSS recreations of Photoshop, Premiere Pro,
 * and After Effects workspaces. Every surface, text, input stroke, icon,
 * selection, and scrollbar updates instantly as you edit colors.
 */
export const LivePreview: React.FC<LivePreviewProps> = ({
  appId,
  palette,
  title,
  compareLabel
}) => {
  const contrast = getContrastRatio(palette.textColor, palette.panelBackground);
  const contrastOk = contrast >= 4.5;
  const divider = palette.borderColor;

  return (
    <div
      style={{
        borderRadius: 10,
        overflow: 'hidden',
        border: `1px solid ${divider}`,
        background: palette.mainBackground,
        color: palette.textColor,
        fontSize: 10,
        boxShadow: '0 12px 32px rgba(0,0,0,0.45)',
        userSelect: 'none'
      }}
    >
      {/* Menu Bar */}
      <div
        style={{
          height: 26,
          padding: '0 10px',
          background: palette.toolbarBackground,
          borderBottom: `1px solid ${divider}`,
          display: 'flex',
          alignItems: 'center',
          justifyContent: 'space-between'
        }}
      >
        <div className="row" style={{ gap: 9 }}>
          <span
            style={{
              padding: '1px 5px',
              borderRadius: 3,
              background: appId === 'photoshop' ? '#001E36' : '#00005B',
              color: appId === 'photoshop' ? '#31A8FF' : '#9999FF',
              fontWeight: 700,
              fontSize: 9.5
            }}
          >
            {appId === 'photoshop' ? 'Ps' : appId === 'premiere' ? 'Pr' : 'Ae'}
          </span>
          <span style={{ color: palette.secondaryTextColor, fontSize: 9.5 }}>
            {appId === 'photoshop'
              ? 'File  Edit  Image  Layer  Type  Select  Filter  View  Window  Help'
              : appId === 'premiere'
              ? 'Import   Edit   Export   |   Sequence 01'
              : 'File  Edit  Composition  Layer  Effect  Animation  View  Window'}
          </span>
        </div>
        <div className="row" style={{ gap: 6 }}>
          {compareLabel && (
            <span
              style={{
                padding: '1px 6px',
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

      {/* ================== PHOTOSHOP LIVE UI ================== */}
      {appId === 'photoshop' && (
        <div>
          <div
            style={{
              height: 26,
              padding: '0 10px',
              background: palette.panelBackground,
              borderBottom: `1px solid ${divider}`,
              display: 'flex',
              alignItems: 'center',
              gap: 10,
              fontSize: 9.5
            }}
          >
            <span style={{ color: palette.secondaryTextColor }}>Auto-Select</span>
            <span style={{ padding: '1px 8px', borderRadius: 3, background: palette.inputBackground, border: `1px solid ${palette.accentColor}` }}>
              Layer ▾
            </span>
            <span style={{ color: palette.secondaryTextColor }}>Show Transform Controls</span>
            <span style={{ marginLeft: 'auto', color: palette.secondaryTextColor }}>{title}</span>
          </div>

          <div style={{ display: 'grid', gridTemplateColumns: '30px 1fr 205px', minHeight: 285 }}>
            {/* Tool Rail */}
            <div
              style={{
                background: palette.panelBackground,
                borderRight: `1px solid ${divider}`,
                padding: '6px 4px',
                display: 'flex',
                flexDirection: 'column',
                alignItems: 'center',
                gap: 5
              }}
            >
              {['↖', '⬚', '✦', '⌖', '✎', 'T', '◩', '🔍'].map((icon, i) => (
                <div
                  key={icon}
                  style={{
                    width: 20,
                    height: 20,
                    borderRadius: 4,
                    display: 'grid',
                    placeItems: 'center',
                    fontSize: 10,
                    background: i === 0 ? palette.accentColor : 'transparent',
                    color: i === 0 ? '#FFFFFF' : palette.textColor
                  }}
                >
                  {icon}
                </div>
              ))}
            </div>

            {/* Canvas Surround + Document */}
            <div style={{ position: 'relative', background: palette.mainBackground, padding: 18, display: 'grid', placeItems: 'center' }}>
              <div style={{ position: 'absolute', top: 0, left: 0, right: 0, height: 10, background: palette.sidebarBackground, borderBottom: `1px solid ${divider}` }} />
              <div
                style={{
                  width: '84%',
                  height: 205,
                  borderRadius: 2,
                  background: 'linear-gradient(155deg, #d6b895 0%, #8c6d53 45%, #2b2623 100%)',
                  display: 'flex',
                  alignItems: 'center',
                  justifyContent: 'center',
                  color: '#FFFFFF',
                  fontWeight: 700,
                  fontSize: 11,
                  letterSpacing: '0.06em',
                  boxShadow: '0 8px 26px rgba(0,0,0,0.45)'
                }}
              >
                ARTBOARD • 300 PPI
              </div>
              <div style={{ position: 'absolute', right: 3, top: 44, width: 5, height: 96, borderRadius: 99, background: palette.scrollbarColor }} />
            </div>

            {/* Right Panels: Color + Properties + Layers */}
            <div style={{ background: palette.panelBackground, borderLeft: `1px solid ${divider}`, display: 'flex', flexDirection: 'column' }}>
              <div style={{ padding: 7, borderBottom: `1px solid ${divider}` }}>
                <div style={{ display: 'flex', gap: 8, fontSize: 9, marginBottom: 5 }}>
                  <strong>Color</strong>
                  <span style={{ color: palette.secondaryTextColor }}>Swatches</span>
                </div>
                <div style={{ height: 42, borderRadius: 3, background: `linear-gradient(90deg, #fff 0%, ${palette.accentColor} 100%)` }} />
              </div>

              <div style={{ padding: 7, borderBottom: `1px solid ${divider}` }}>
                <div style={{ display: 'flex', gap: 8, fontSize: 9, marginBottom: 5 }}>
                  <strong>Properties</strong>
                  <span style={{ color: palette.secondaryTextColor }}>Adjustments</span>
                </div>
                <div className="row" style={{ gap: 4, marginBottom: 4 }}>
                  <div style={{ flex: 1, padding: '2px 5px', borderRadius: 3, background: palette.inputBackground, border: `1px solid ${palette.accentColor}`, fontSize: 8.5 }}>W: 5000 px</div>
                  <div style={{ flex: 1, padding: '2px 5px', borderRadius: 3, background: palette.inputBackground, border: `1px solid ${palette.accentColor}`, fontSize: 8.5 }}>H: 3448 px</div>
                </div>
                <div style={{ padding: '2px 5px', borderRadius: 3, background: palette.inputBackground, border: `1px solid ${palette.accentColor}`, fontSize: 8.5 }}>Resolution: 300 px/in</div>
              </div>

              <div style={{ padding: 7, flex: 1, display: 'flex', flexDirection: 'column', gap: 3 }}>
                <div style={{ display: 'flex', gap: 8, fontSize: 9, marginBottom: 2 }}>
                  <strong>Layers</strong>
                  <span style={{ color: palette.secondaryTextColor }}>Channels</span>
                  <span style={{ color: palette.secondaryTextColor }}>Paths</span>
                </div>
                {[
                  { name: 'TITLE LAYER', tag: 'T', active: true },
                  { name: 'Color Grade', tag: '◐', active: false },
                  { name: 'Main Photo', tag: '▣', active: false },
                  { name: 'Background', tag: '🔒', active: false }
                ].map((l) => (
                  <div
                    key={l.name}
                    style={{
                      display: 'flex',
                      alignItems: 'center',
                      gap: 6,
                      padding: '4px 6px',
                      borderRadius: 3,
                      background: l.active ? palette.selectionColor : 'transparent',
                      borderBottom: `1px solid ${divider}`
                    }}
                  >
                    <span style={{ fontSize: 8, color: palette.secondaryTextColor }}>👁</span>
                    <span style={{ width: 16, height: 13, borderRadius: 2, display: 'grid', placeItems: 'center', fontSize: 8, background: l.active ? palette.accentColor : palette.secondaryBackground, color: '#fff' }}>
                      {l.tag}
                    </span>
                    <span style={{ fontSize: 9 }}>{l.name}</span>
                  </div>
                ))}
              </div>
            </div>
          </div>
        </div>
      )}

      {/* ================== PREMIERE PRO LIVE UI ================== */}
      {appId === 'premiere' && (
        <div style={{ display: 'flex', flexDirection: 'column', minHeight: 311 }}>
          <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: 1, background: divider, height: 168 }}>
            {/* Effect Controls */}
            <div style={{ background: palette.panelBackground, padding: 8, display: 'flex', flexDirection: 'column', gap: 5 }}>
              <div style={{ display: 'flex', gap: 8, fontSize: 9, borderBottom: `1px solid ${divider}`, paddingBottom: 4 }}>
                <span style={{ color: palette.secondaryTextColor }}>Source</span>
                <strong>Effect Controls</strong>
                <span style={{ color: palette.secondaryTextColor }}>Metadata</span>
              </div>
              {[
                { k: 'Position', v: '179.0   180.0' },
                { k: 'Scale', v: '186.0' },
                { k: 'Rotation', v: '0.0' },
                { k: 'Anchor Point', v: '320.0   180.0' },
                { k: 'Opacity', v: '100.0 %' }
              ].map((row) => (
                <div key={row.k} className="row between" style={{ fontSize: 9 }}>
                  <span style={{ color: palette.secondaryTextColor }}>◷ {row.k}</span>
                  <span style={{ color: palette.highlightColor, fontFamily: 'monospace' }}>{row.v}</span>
                </div>
              ))}
            </div>

            {/* Program Monitor */}
            <div style={{ background: palette.panelBackground, padding: 8, display: 'flex', flexDirection: 'column' }}>
              <div className="row between" style={{ fontSize: 9, marginBottom: 4 }}>
                <strong>Program: Sequence 01</strong>
                <span style={{ color: palette.highlightColor, fontFamily: 'monospace' }}>00:00:00:07</span>
              </div>
              <div style={{ flex: 1, borderRadius: 3, background: 'linear-gradient(160deg, #1d3557, #264653, #111827)', display: 'grid', placeItems: 'center', color: '#f1f5f9', fontSize: 10.5, fontWeight: 600 }}>
                1920 × 1080 • Program Preview
              </div>
            </div>
          </div>

          {/* Bottom: Project Bin + Multi-track Timeline */}
          <div style={{ display: 'grid', gridTemplateColumns: '175px 1fr 22px', flex: 1, borderTop: `1px solid ${divider}` }}>
            <div style={{ background: palette.panelBackground, borderRight: `1px solid ${divider}`, padding: 7 }}>
              <strong style={{ fontSize: 9 }}>Project: Editing</strong>
              <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: 5, marginTop: 6 }}>
                <div style={{ height: 42, borderRadius: 3, background: palette.mainBackground, border: `1px solid ${palette.accentColor}`, padding: 4, fontSize: 8 }}>Clip_01.mp4</div>
                <div style={{ height: 42, borderRadius: 3, background: palette.mainBackground, border: `1px solid ${divider}`, padding: 4, fontSize: 8 }}>Clip_02.mp4</div>
              </div>
            </div>

            <div style={{ background: palette.mainBackground, padding: 8, position: 'relative', display: 'flex', flexDirection: 'column', gap: 5 }}>
              <div className="row between" style={{ fontSize: 8.5, color: palette.secondaryTextColor }}>
                <span>Sequence 01</span>
                <span style={{ color: palette.highlightColor, fontFamily: 'monospace' }}>00:00:00:07</span>
              </div>
              <div className="row" style={{ gap: 4 }}>
                <span style={{ width: 22, padding: '1px 3px', borderRadius: 2, background: palette.accentColor, color: '#fff', fontSize: 8, textAlign: 'center' }}>V2</span>
                <div style={{ width: '36%', height: 18, borderRadius: 3, background: palette.selectionColor, border: `1px solid ${palette.accentColor}`, marginLeft: '24%' }} />
              </div>
              <div className="row" style={{ gap: 4 }}>
                <span style={{ width: 22, padding: '1px 3px', borderRadius: 2, background: palette.accentColor, color: '#fff', fontSize: 8, textAlign: 'center' }}>V1</span>
                <div style={{ width: '82%', height: 18, borderRadius: 3, background: palette.accentColor, opacity: 0.85 }} />
              </div>
              <div className="row" style={{ gap: 4 }}>
                <span style={{ width: 22, padding: '1px 3px', borderRadius: 2, background: palette.buttonBackground, color: palette.textColor, fontSize: 8, textAlign: 'center' }}>A1</span>
                <div style={{ width: '78%', height: 16, borderRadius: 3, background: '#059669', opacity: 0.85 }} />
              </div>
              <div className="row" style={{ gap: 4 }}>
                <span style={{ width: 22, padding: '1px 3px', borderRadius: 2, background: palette.buttonBackground, color: palette.textColor, fontSize: 8, textAlign: 'center' }}>A2</span>
                <div style={{ width: '48%', height: 16, borderRadius: 3, background: '#0f766e', opacity: 0.8 }} />
              </div>
              <div style={{ position: 'absolute', left: '38%', top: 20, bottom: 8, width: 2, background: palette.highlightColor }} />
            </div>

            <div style={{ background: palette.panelBackground, borderLeft: `1px solid ${divider}`, padding: '6px 4px', display: 'flex', flexDirection: 'column', justifyContent: 'flex-end', alignItems: 'center' }}>
              <div style={{ width: 6, height: '65%', borderRadius: 2, background: `linear-gradient(180deg, ${palette.accentColor}, #10b981)` }} />
            </div>
          </div>
        </div>
      )}

      {/* ================== AFTER EFFECTS LIVE UI ================== */}
      {appId === 'after-effects' && (
        <div style={{ display: 'flex', flexDirection: 'column', minHeight: 311 }}>
          <div style={{ display: 'grid', gridTemplateColumns: '140px 1fr 135px', gap: 1, background: divider, height: 166 }}>
            <div style={{ background: palette.panelBackground, padding: 7 }}>
              <strong style={{ fontSize: 9 }}>Project</strong>
              <div className="stack" style={{ gap: 3, marginTop: 6, fontSize: 8.5, color: palette.secondaryTextColor }}>
                <div>▾ Chronos</div>
                <div style={{ paddingLeft: 8 }}>▾ Elements</div>
                <div style={{ paddingLeft: 14, color: palette.textColor, background: palette.selectionColor, borderRadius: 2, padding: '2px 5px' }}>Graphs Comp</div>
                <div style={{ paddingLeft: 14 }}>Bar Graph</div>
                <div style={{ paddingLeft: 14 }}>Loader</div>
              </div>
            </div>

            <div style={{ background: palette.mainBackground, position: 'relative', display: 'grid', placeItems: 'center' }}>
              <div style={{ width: 92, height: 92, borderRadius: '50%', border: `1px solid ${palette.accentColor}`, display: 'grid', placeItems: 'center', opacity: 0.9 }}>
                <div style={{ width: 58, height: 58, borderRadius: '50%', border: `1px dashed ${palette.highlightColor}`, display: 'grid', placeItems: 'center', fontSize: 8.5, fontWeight: 700 }}>
                  CORE UI
                </div>
              </div>
              <div style={{ position: 'absolute', bottom: 4, left: 8, right: 8, display: 'flex', justifyContent: 'space-between', fontSize: 8, color: palette.secondaryTextColor }}>
                <span>50%</span>
                <span style={{ color: palette.highlightColor, fontFamily: 'monospace' }}>0:00:00:12</span>
                <span>Active Camera</span>
              </div>
            </div>

            <div style={{ background: palette.panelBackground, padding: 7 }}>
              <strong style={{ fontSize: 9 }}>Effects & Presets</strong>
              <div className="stack" style={{ gap: 3, marginTop: 6, fontSize: 8.5, color: palette.secondaryTextColor }}>
                <div>▸ Animation Presets</div>
                <div>▸ 3D Channel</div>
                <div>▸ Color Correction</div>
                <div>▸ Generate</div>
                <div style={{ color: palette.highlightColor }}>▸ Glow</div>
              </div>
            </div>
          </div>

          <div style={{ background: palette.panelBackground, borderTop: `1px solid ${divider}`, padding: 8, flex: 1, display: 'flex', flexDirection: 'column', gap: 4 }}>
            <div className="row between" style={{ fontSize: 9 }}>
              <strong>Timeline — Core UI</strong>
              <span style={{ color: palette.highlightColor, fontFamily: 'monospace' }}>0:00:00:12 • 24 fps</span>
            </div>
            {[
              { name: '6  ★ Glyph 12', color: palette.accentColor, l: '12%', w: '72%' },
              { name: '7  [Target 1]', color: '#7c3aed', l: '20%', w: '66%' },
              { name: '12 [Core]', color: '#f59e0b', l: '8%', w: '82%' },
              { name: '   Position / Scale', color: palette.selectionColor, l: '28%', w: '40%' }
            ].map((row) => (
              <div key={row.name} style={{ display: 'grid', gridTemplateColumns: '130px 1fr', alignItems: 'center', gap: 6, borderBottom: `1px solid ${divider}`, paddingBottom: 3 }}>
                <span style={{ fontSize: 8.5, color: palette.textColor }}>{row.name}</span>
                <div style={{ position: 'relative', height: 14, borderRadius: 2, background: palette.mainBackground }}>
                  <div style={{ position: 'absolute', left: row.l, width: row.w, top: 2, bottom: 2, borderRadius: 2, background: row.color, opacity: 0.72 }} />
                  <div style={{ position: 'absolute', left: '42%', top: 3, width: 7, height: 7, background: '#facc15', transform: 'rotate(45deg)' }} />
                </div>
              </div>
            ))}
          </div>
        </div>
      )}
    </div>
  );
};

import React, { useEffect, useState } from 'react';
import { Maximize2, Minimize2, Pause, Play } from 'lucide-react';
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
  const [fullscreen, setFullscreen] = useState(false);
  const [playing, setPlaying] = useState(true);
  const [playhead, setPlayhead] = useState(32);
  const [selectedTool, setSelectedTool] = useState(0);
  const [selectedLayer, setSelectedLayer] = useState(0);
  const [selectedClip, setSelectedClip] = useState('v1');
  const [activeTab, setActiveTab] = useState<'properties' | 'adjustments'>('properties');

  useEffect(() => {
    if (!playing || appId === 'photoshop') return;
    const id = setInterval(() => {
      setPlayhead((p) => (p >= 92 ? 6 : p + 1.2));
    }, 90);
    return () => clearInterval(id);
  }, [playing, appId]);

  const contrast = getContrastRatio(palette.textColor, palette.panelBackground);
  const contrastOk = contrast >= 4.5;
  const divider = palette.borderColor;
  const tcSec = String(Math.floor(playhead / 4)).padStart(2, '0');
  const tcFrm = String(Math.floor((playhead * 3) % 24)).padStart(2, '0');

  const content = (
    <div
      style={{
        width: '100%',
        aspectRatio: '16 / 9',
        display: 'flex',
        flexDirection: 'column',
        borderRadius: 12,
        overflow: 'hidden',
        border: `1px solid ${divider}`,
        background: palette.mainBackground,
        color: palette.textColor,
        fontSize: fullscreen ? 12 : 10,
        boxShadow: '0 18px 46px rgba(0,0,0,0.55), inset 0 1px 0 rgba(255,255,255,0.08)',
        userSelect: 'none'
      }}
    >
      {/* Top Menu Bar */}
      <div
        style={{
          height: fullscreen ? 34 : 28,
          padding: '0 12px',
          background: palette.toolbarBackground,
          borderBottom: `1px solid ${divider}`,
          display: 'flex',
          alignItems: 'center',
          justifyContent: 'space-between',
          flexShrink: 0
        }}
      >
        <div className="row" style={{ gap: 10 }}>
          <span
            style={{
              padding: '2px 6px',
              borderRadius: 4,
              background: appId === 'photoshop' ? '#001E36' : '#00005B',
              color: appId === 'photoshop' ? '#31A8FF' : '#9999FF',
              fontWeight: 800,
              fontSize: fullscreen ? 11 : 9.5
            }}
          >
            {appId === 'photoshop' ? 'Ps' : appId === 'premiere' ? 'Pr' : 'Ae'}
          </span>
          <span style={{ color: palette.secondaryTextColor, fontSize: fullscreen ? 11 : 9.5 }}>
            {appId === 'photoshop'
              ? 'File  Edit  Image  Layer  Type  Select  Filter  View  Window'
              : appId === 'premiere'
              ? 'Import   Edit   Export   |   Sequence 01'
              : 'File  Edit  Composition  Layer  Effect  Animation  View'}
          </span>
        </div>

        <div className="row" style={{ gap: 6 }}>
          {appId !== 'photoshop' && (
            <button
              type="button"
              onClick={() => setPlaying((v) => !v)}
              style={{
                border: `1px solid ${divider}`,
                background: palette.buttonBackground,
                color: palette.textColor,
                borderRadius: 5,
                padding: '2px 7px',
                cursor: 'pointer',
                display: 'inline-flex',
                alignItems: 'center',
                gap: 4,
                fontSize: 9.5
              }}
            >
              {playing ? <Pause size={10} /> : <Play size={10} />}
              {playing ? 'Pause' : 'Play'}
            </button>
          )}
          {compareLabel && (
            <span
              style={{
                padding: '2px 7px',
                borderRadius: 4,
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
          <button
            type="button"
            title={fullscreen ? 'Exit Full 16:9' : 'Expand Full 16:9'}
            onClick={() => setFullscreen((f) => !f)}
            style={{
              border: `1px solid ${divider}`,
              background: palette.buttonBackground,
              color: palette.textColor,
              borderRadius: 5,
              padding: '2px 5px',
              cursor: 'pointer',
              display: 'grid',
              placeItems: 'center'
            }}
          >
            {fullscreen ? <Minimize2 size={11} /> : <Maximize2 size={11} />}
          </button>
        </div>
      </div>

      {/* ================== PHOTOSHOP INTERACTIVE 16:9 ================== */}
      {appId === 'photoshop' && (
        <div style={{ flex: 1, display: 'flex', flexDirection: 'column', minHeight: 0 }}>
          <div
            style={{
              height: fullscreen ? 32 : 26,
              padding: '0 10px',
              background: palette.panelBackground,
              borderBottom: `1px solid ${divider}`,
              display: 'flex',
              alignItems: 'center',
              gap: 10,
              fontSize: fullscreen ? 11 : 9.5,
              flexShrink: 0
            }}
          >
            <span style={{ color: palette.secondaryTextColor }}>Auto-Select</span>
            <span style={{ padding: '1px 8px', borderRadius: 4, background: palette.inputBackground, border: `1px solid ${palette.accentColor}` }}>
              Layer ▾
            </span>
            <span style={{ padding: '1px 7px', borderRadius: 4, background: palette.inputBackground, border: `1px solid ${palette.accentColor}` }}>
              Opacity: 100%
            </span>
            <span style={{ marginLeft: 'auto', color: palette.secondaryTextColor }}>{title}</span>
          </div>

          <div style={{ flex: 1, display: 'grid', gridTemplateColumns: fullscreen ? '42px 1fr 270px' : '32px 1fr 210px', minHeight: 0 }}>
            {/* Interactive Tool Rail */}
            <div style={{ background: palette.panelBackground, borderRight: `1px solid ${divider}`, padding: '8px 4px', display: 'flex', flexDirection: 'column', alignItems: 'center', gap: 5 }}>
              {['↖', '⬚', '✦', '⌖', '✎', 'T', '◩', '🔍'].map((icon, i) => (
                <button
                  key={icon}
                  type="button"
                  onClick={() => setSelectedTool(i)}
                  style={{
                    width: fullscreen ? 28 : 22,
                    height: fullscreen ? 28 : 22,
                    borderRadius: 5,
                    border: 'none',
                    cursor: 'pointer',
                    display: 'grid',
                    placeItems: 'center',
                    fontSize: fullscreen ? 13 : 10,
                    background: selectedTool === i ? palette.accentColor : 'transparent',
                    color: selectedTool === i ? '#FFFFFF' : palette.textColor,
                    transition: 'all 140ms ease'
                  }}
                >
                  {icon}
                </button>
              ))}
            </div>

            {/* Artboard Canvas + Ruler + Live Scrollbar */}
            <div style={{ position: 'relative', background: palette.mainBackground, padding: fullscreen ? 28 : 18, display: 'grid', placeItems: 'center', overflow: 'hidden' }}>
              <div style={{ position: 'absolute', top: 0, left: 0, right: 0, height: 11, background: palette.sidebarBackground, borderBottom: `1px solid ${divider}` }} />
              <div
                style={{
                  width: '86%',
                  height: '82%',
                  borderRadius: 4,
                  background: `linear-gradient(145deg, ${palette.selectionColor} 0%, #1d4ed8 42%, ${palette.accentColor} 100%)`,
                  display: 'flex',
                  flexDirection: 'column',
                  justifyContent: 'center',
                  alignItems: 'center',
                  gap: 6,
                  boxShadow: '0 14px 36px rgba(0,0,0,0.48)',
                  transition: 'background 220ms ease'
                }}
              >
                <span style={{ fontSize: fullscreen ? 18 : 12, fontWeight: 800, color: '#fff', letterSpacing: '0.06em', textShadow: '0 2px 10px rgba(0,0,0,0.45)' }}>
                  LIVE 16:9 CANVAS
                </span>
                <span style={{ fontSize: fullscreen ? 11 : 9, color: 'rgba(255,255,255,0.85)' }}>
                  Tool #{selectedTool + 1} Active • Click tools &amp; layers!
                </span>
              </div>
              <div style={{ position: 'absolute', right: 4, top: '20%', width: 6, height: '42%', borderRadius: 99, background: palette.scrollbarColor, boxShadow: `0 0 10px ${palette.accentColor}88` }} />
            </div>

            {/* Right Panels */}
            <div style={{ background: palette.panelBackground, borderLeft: `1px solid ${divider}`, display: 'flex', flexDirection: 'column', minHeight: 0 }}>
              <div style={{ padding: 8, borderBottom: `1px solid ${divider}` }}>
                <div style={{ display: 'flex', gap: 10, fontSize: fullscreen ? 11 : 9, marginBottom: 6 }}>
                  <strong style={{ cursor: 'pointer', color: activeTab === 'properties' ? palette.textColor : palette.secondaryTextColor }} onClick={() => setActiveTab('properties')}>Properties</strong>
                  <strong style={{ cursor: 'pointer', color: activeTab === 'adjustments' ? palette.textColor : palette.secondaryTextColor }} onClick={() => setActiveTab('adjustments')}>Adjustments</strong>
                </div>
                <div className="row" style={{ gap: 5, marginBottom: 5 }}>
                  <div style={{ flex: 1, padding: '3px 6px', borderRadius: 4, background: palette.inputBackground, border: `1px solid ${palette.accentColor}` }}>W: 1920 px</div>
                  <div style={{ flex: 1, padding: '3px 6px', borderRadius: 4, background: palette.inputBackground, border: `1px solid ${palette.accentColor}` }}>H: 1080 px</div>
                </div>
                <div style={{ height: fullscreen ? 34 : 24, borderRadius: 4, background: `linear-gradient(90deg, #fff 0%, ${palette.accentColor} 100%)` }} />
              </div>

              <div style={{ padding: 8, flex: 1, display: 'flex', flexDirection: 'column', gap: 3, overflowY: 'auto' }}>
                <div style={{ display: 'flex', gap: 8, fontSize: fullscreen ? 11 : 9, marginBottom: 3 }}>
                  <strong>Layers</strong>
                  <span style={{ color: palette.secondaryTextColor }}>Channels</span>
                  <span style={{ color: palette.secondaryTextColor }}>Paths</span>
                </div>
                {[
                  { name: 'TITLE TEXT', tag: 'T' },
                  { name: 'Glow Overlay', tag: '✦' },
                  { name: 'Color Grade', tag: '◐' },
                  { name: 'Main Subject', tag: '▣' },
                  { name: 'Background', tag: '🔒' }
                ].map((layer, idx) => (
                  <button
                    key={layer.name}
                    type="button"
                    onClick={() => setSelectedLayer(idx)}
                    style={{
                      display: 'flex',
                      alignItems: 'center',
                      gap: 7,
                      padding: fullscreen ? '6px 8px' : '4px 6px',
                      borderRadius: 4,
                      border: 'none',
                      borderBottom: `1px solid ${divider}`,
                      cursor: 'pointer',
                      textAlign: 'left',
                      background: selectedLayer === idx ? palette.selectionColor : 'transparent',
                      color: palette.textColor,
                      transition: 'background 140ms ease'
                    }}
                  >
                    <span style={{ fontSize: 8.5, color: palette.secondaryTextColor }}>👁</span>
                    <span style={{ width: 18, height: 15, borderRadius: 3, display: 'grid', placeItems: 'center', fontSize: 9, background: selectedLayer === idx ? palette.accentColor : palette.secondaryBackground, color: '#fff' }}>
                      {layer.tag}
                    </span>
                    <span style={{ fontSize: fullscreen ? 11 : 9 }}>{layer.name}</span>
                  </button>
                ))}
              </div>
            </div>
          </div>
        </div>
      )}

      {/* ================== PREMIERE PRO INTERACTIVE 16:9 ================== */}
      {appId === 'premiere' && (
        <div style={{ flex: 1, display: 'flex', flexDirection: 'column', minHeight: 0 }}>
          <div style={{ flex: 1.15, display: 'grid', gridTemplateColumns: '1fr 1fr', gap: 1, background: divider, minHeight: 0 }}>
            <div style={{ background: palette.panelBackground, padding: 10, display: 'flex', flexDirection: 'column', gap: 6 }}>
              <div style={{ display: 'flex', gap: 10, fontSize: fullscreen ? 11 : 9, borderBottom: `1px solid ${divider}`, paddingBottom: 4 }}>
                <span style={{ color: palette.secondaryTextColor }}>Source</span>
                <strong>Effect Controls</strong>
                <span style={{ color: palette.secondaryTextColor }}>Metadata</span>
              </div>
              {[
                { k: 'Position', v: '960.0   540.0' },
                { k: 'Scale', v: `${(100 + playhead * 0.6).toFixed(1)}` },
                { k: 'Rotation', v: `${(playhead * 0.2).toFixed(1)}°` },
                { k: 'Opacity', v: '100.0 %' }
              ].map((r) => (
                <div key={r.k} className="row between" style={{ fontSize: fullscreen ? 11 : 9 }}>
                  <span style={{ color: palette.secondaryTextColor }}>◷ {r.k}</span>
                  <span style={{ color: palette.highlightColor, fontFamily: 'monospace' }}>{r.v}</span>
                </div>
              ))}
            </div>

            <div style={{ background: palette.panelBackground, padding: 10, display: 'flex', flexDirection: 'column', minHeight: 0 }}>
              <div className="row between" style={{ fontSize: fullscreen ? 11 : 9, marginBottom: 5 }}>
                <strong>Program: Sequence 01</strong>
                <span style={{ color: palette.highlightColor, fontFamily: 'monospace' }}>00:00:{tcSec}:{tcFrm}</span>
              </div>
              <div style={{ flex: 1, borderRadius: 5, background: `linear-gradient(155deg, ${palette.mainBackground}, ${palette.selectionColor}, #111827)`, display: 'grid', placeItems: 'center', fontWeight: 700, fontSize: fullscreen ? 15 : 10.5 }}>
                1920 × 1080 • 60 fps {playing ? '● PLAYING' : '❚❚ PAUSED'}
              </div>
            </div>
          </div>

          <div style={{ flex: 1, display: 'grid', gridTemplateColumns: fullscreen ? '240px 1fr 28px' : '170px 1fr 22px', borderTop: `1px solid ${divider}`, minHeight: 0 }}>
            <div style={{ background: palette.panelBackground, borderRight: `1px solid ${divider}`, padding: 8 }}>
              <strong style={{ fontSize: fullscreen ? 11 : 9 }}>Project Bin</strong>
              <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: 5, marginTop: 6 }}>
                <div style={{ height: fullscreen ? 52 : 38, borderRadius: 4, background: palette.mainBackground, border: `1px solid ${palette.accentColor}`, padding: 5, fontSize: 8.5 }}>Main.mp4</div>
                <div style={{ height: fullscreen ? 52 : 38, borderRadius: 4, background: palette.mainBackground, border: `1px solid ${divider}`, padding: 5, fontSize: 8.5 }}>Broll.mp4</div>
              </div>
            </div>

            <div style={{ background: palette.mainBackground, padding: 9, position: 'relative', display: 'flex', flexDirection: 'column', gap: 6, justifyContent: 'center' }}>
              {[
                { id: 'v2', badge: 'V2', left: '22%', width: '38%', color: palette.selectionColor, stroke: palette.accentColor },
                { id: 'v1', badge: 'V1', left: '0%', width: '88%', color: palette.accentColor, stroke: palette.highlightColor },
                { id: 'a1', badge: 'A1', left: '0%', width: '84%', color: '#059669', stroke: '#34d399' },
                { id: 'a2', badge: 'A2', left: '10%', width: '56%', color: '#0f766e', stroke: '#2dd4bf' }
              ].map((tr) => (
                <div key={tr.id} className="row" style={{ gap: 5 }}>
                  <span style={{ width: 24, padding: '2px 3px', borderRadius: 3, background: tr.id.startsWith('v') ? palette.accentColor : palette.buttonBackground, color: '#fff', fontSize: 8.5, textAlign: 'center', fontWeight: 700 }}>{tr.badge}</span>
                  <div style={{ flex: 1, position: 'relative', height: fullscreen ? 24 : 18 }}>
                    <button
                      type="button"
                      onClick={() => setSelectedClip(tr.id)}
                      style={{
                        position: 'absolute',
                        left: tr.left,
                        width: tr.width,
                        top: 0,
                        bottom: 0,
                        borderRadius: 4,
                        background: tr.color,
                        border: selectedClip === tr.id ? `2px solid ${tr.stroke}` : `1px solid rgba(255,255,255,0.12)`,
                        cursor: 'pointer'
                      }}
                    />
                  </div>
                </div>
              ))}
              {/* Animated Live Playhead */}
              <div style={{ position: 'absolute', left: `${playhead}%`, top: 6, bottom: 6, width: 2, background: palette.highlightColor, boxShadow: `0 0 8px ${palette.highlightColor}` }} />
            </div>

            <div style={{ background: palette.panelBackground, borderLeft: `1px solid ${divider}`, padding: '6px 4px', display: 'flex', alignItems: 'flex-end', justifyContent: 'center' }}>
              <div style={{ width: 7, height: `${30 + ((playhead * 1.7) % 62)}%`, borderRadius: 3, background: `linear-gradient(180deg, ${palette.accentColor}, #10b981)`, transition: 'height 90ms linear' }} />
            </div>
          </div>
        </div>
      )}

      {/* ================== AFTER EFFECTS INTERACTIVE 16:9 ================== */}
      {appId === 'after-effects' && (
        <div style={{ flex: 1, display: 'flex', flexDirection: 'column', minHeight: 0 }}>
          <div style={{ flex: 1.2, display: 'grid', gridTemplateColumns: fullscreen ? '200px 1fr 190px' : '140px 1fr 135px', gap: 1, background: divider, minHeight: 0 }}>
            <div style={{ background: palette.panelBackground, padding: 8 }}>
              <strong style={{ fontSize: fullscreen ? 11 : 9 }}>Project</strong>
              <div className="stack" style={{ gap: 4, marginTop: 6, fontSize: fullscreen ? 10.5 : 8.5, color: palette.secondaryTextColor }}>
                <div>▾ Chronos</div>
                <div style={{ paddingLeft: 8, color: palette.textColor, background: palette.selectionColor, borderRadius: 3, padding: '2px 5px' }}>Main Comp</div>
                <div style={{ paddingLeft: 8 }}>Glyph Elements</div>
                <div style={{ paddingLeft: 8 }}>Audio Stem</div>
              </div>
            </div>

            <div style={{ background: palette.mainBackground, position: 'relative', display: 'grid', placeItems: 'center' }}>
              <div
                style={{
                  width: fullscreen ? 150 : 96,
                  height: fullscreen ? 150 : 96,
                  borderRadius: '50%',
                  border: `2px solid ${palette.accentColor}`,
                  display: 'grid',
                  placeItems: 'center',
                  transform: `rotate(${playhead * 3.6}deg)`,
                  boxShadow: `0 0 24px ${palette.accentColor}44`,
                  transition: 'transform 90ms linear'
                }}
              >
                <div style={{ width: '62%', height: '62%', borderRadius: '50%', border: `1px dashed ${palette.highlightColor}`, display: 'grid', placeItems: 'center', fontSize: fullscreen ? 11 : 8.5, fontWeight: 700, transform: `rotate(${-playhead * 3.6}deg)` }}>
                  COMP UI
                </div>
              </div>
              <div style={{ position: 'absolute', bottom: 5, left: 10, right: 10, display: 'flex', justifyContent: 'space-between', fontSize: 8.5, color: palette.secondaryTextColor }}>
                <span>50%</span>
                <span style={{ color: palette.highlightColor, fontFamily: 'monospace' }}>0:00:{tcSec}:{tcFrm}</span>
                <span>Active Camera</span>
              </div>
            </div>

            <div style={{ background: palette.panelBackground, padding: 8 }}>
              <strong style={{ fontSize: fullscreen ? 11 : 9 }}>Effects &amp; Presets</strong>
              <div className="stack" style={{ gap: 4, marginTop: 6, fontSize: fullscreen ? 10.5 : 8.5, color: palette.secondaryTextColor }}>
                <div>▸ Animation Presets</div>
                <div>▸ Color Correction</div>
                <div style={{ color: palette.highlightColor }}>▸ Glow FX</div>
                <div>▸ Distort</div>
              </div>
            </div>
          </div>

          <div style={{ flex: 1, background: palette.panelBackground, borderTop: `1px solid ${divider}`, padding: 8, position: 'relative', display: 'flex', flexDirection: 'column', gap: 5, justifyContent: 'center' }}>
            {[
              { name: '1  ★ Title Layer', color: palette.accentColor, l: '10%', w: '72%' },
              { name: '2  [HUD Ring]', color: '#7c3aed', l: '18%', w: '66%' },
              { name: '3  [Glow Core]', color: '#f59e0b', l: '6%', w: '82%' }
            ].map((row, idx) => (
              <div
                key={row.name}
                onClick={() => setSelectedLayer(idx)}
                style={{
                  display: 'grid',
                  gridTemplateColumns: fullscreen ? '180px 1fr' : '120px 1fr',
                  alignItems: 'center',
                  gap: 8,
                  padding: '3px 4px',
                  borderRadius: 4,
                  background: selectedLayer === idx ? palette.selectionColor : 'transparent',
                  cursor: 'pointer'
                }}
              >
                <span style={{ fontSize: fullscreen ? 11 : 8.5 }}>{row.name}</span>
                <div style={{ position: 'relative', height: fullscreen ? 20 : 14, borderRadius: 3, background: palette.mainBackground }}>
                  <div style={{ position: 'absolute', left: row.l, width: row.w, top: 2, bottom: 2, borderRadius: 2, background: row.color, opacity: 0.78 }} />
                  <div style={{ position: 'absolute', left: '42%', top: '50%', width: 7, height: 7, background: '#facc15', transform: 'translateY(-50%) rotate(45deg)' }} />
                </div>
              </div>
            ))}
            <div style={{ position: 'absolute', left: `${Math.max(24, playhead)}%`, top: 6, bottom: 6, width: 2, background: palette.highlightColor }} />
          </div>
        </div>
      )}
    </div>
  );

  if (fullscreen) {
    return (
      <div className="modal-backdrop" onClick={() => setFullscreen(false)} style={{ padding: 28 }}>
        <div style={{ width: '94vw', maxWidth: 1280 }} onClick={(e) => e.stopPropagation()}>
          {content}
        </div>
      </div>
    );
  }

  return content;
};

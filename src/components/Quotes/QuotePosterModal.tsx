import React, { useEffect, useRef, useState, useCallback } from 'react';
import {
  X,
  Download,
  Copy,
  Check,
  RectangleVertical,
  Square,
  Sparkles,
  FileText,
  Languages,
} from 'lucide-react';
import type { QuoteItem } from '../../types';

interface QuotePosterModalProps {
  quote: QuoteItem;
  onClose: () => void;
}

type PosterStyleId = 'washi' | 'sumi' | 'mist';
type AspectRatioId = 'portrait' | 'square';

interface PosterThemeConfig {
  id: PosterStyleId;
  name: string;
  subtitle: string;
  swatchBg: string;
  swatchAccent: string;
  bgTop: string;
  bgBottom: string;
  frameOuter: string;
  frameInner: string;
  textPrimary: string;
  textSecondary: string;
  textMuted: string;
  accent: string;
  sealBg: string;
  sealText: string;
  motifColor: string;
  grainColor: string;
  grainAlpha: number;
}

const POSTER_THEMES: Record<PosterStyleId, PosterThemeConfig> = {
  washi: {
    id: 'washi',
    name: '宣纸印章',
    subtitle: 'Washi Ivory',
    swatchBg: '#F6F1E7',
    swatchAccent: '#B53E31',
    bgTop: '#FBF8F2',
    bgBottom: '#EFE8DA',
    frameOuter: 'rgba(130, 114, 92, 0.34)',
    frameInner: 'rgba(130, 114, 92, 0.16)',
    textPrimary: '#1F2421',
    textSecondary: '#4E544F',
    textMuted: '#868075',
    accent: '#4F6F5B',
    sealBg: '#B53E31',
    sealText: '#FAF6EE',
    motifColor: 'rgba(79, 111, 91, 0.08)',
    grainColor: '#7D6E59',
    grainAlpha: 0.035,
  },
  sumi: {
    id: 'sumi',
    name: '松烟墨夜',
    subtitle: 'Sumi Obsidian',
    swatchBg: '#161817',
    swatchAccent: '#D69A61',
    bgTop: '#1E2220',
    bgBottom: '#101211',
    frameOuter: 'rgba(214, 154, 97, 0.42)',
    frameInner: 'rgba(214, 154, 97, 0.16)',
    textPrimary: '#F0ECE4',
    textSecondary: '#BCB5A8',
    textMuted: '#7E7A72',
    accent: '#D69A61',
    sealBg: '#B94B3D',
    sealText: '#F5EFE6',
    motifColor: 'rgba(214, 154, 97, 0.08)',
    grainColor: '#E5DDD0',
    grainAlpha: 0.025,
  },
  mist: {
    id: 'mist',
    name: '远山青瓷',
    subtitle: 'Celadon Mist',
    swatchBg: '#E7EFEA',
    swatchAccent: '#2F6668',
    bgTop: '#F4F8F6',
    bgBottom: '#DFEAE5',
    frameOuter: 'rgba(47, 102, 104, 0.30)',
    frameInner: 'rgba(47, 102, 104, 0.14)',
    textPrimary: '#1A2725',
    textSecondary: '#445B57',
    textMuted: '#728884',
    accent: '#2F6668',
    sealBg: '#2F6668',
    sealText: '#F4F8F6',
    motifColor: 'rgba(47, 102, 104, 0.09)',
    grainColor: '#2F6668',
    grainAlpha: 0.025,
  },
};

const NO_LINE_START = new Set([
  '，', '。', '！', '？', '；', '：', '、', '」', '』', '）', '】', '》', '”', '’',
  ',', '.', '!', '?', ';', ':', ')', ']', '}', '—', '…',
]);

const NO_LINE_END = new Set(['「', '『', '（', '【', '《', '“', '‘', '(', '[']);

/**
 * Wraps mixed Chinese + English text accurately to maxWidth without overflowing
 * or leaving stray leading punctuation.
 */
function wrapMixedText(
  ctx: CanvasRenderingContext2D,
  rawText: string,
  maxWidth: number
): string[] {
  const paragraphs = rawText.split(/\r?\n/);
  const allLines: string[] = [];

  for (const paragraph of paragraphs) {
    const trimmed = paragraph.trim();
    if (!trimmed) {
      allLines.push('');
      continue;
    }

    // Tokenize into Latin words, spaces, and individual CJK/punctuation chars
    const tokens = trimmed.match(/[A-Za-z0-9'-]+|\s+|./gu) ?? [];
    let currentLine = '';

    for (let i = 0; i < tokens.length; i++) {
      const token = tokens[i];

      // Avoid starting a line with whitespace
      if (!currentLine && /^\s+$/.test(token)) {
        continue;
      }

      const candidate = currentLine + token;
      if (ctx.measureText(candidate).width <= maxWidth) {
        currentLine = candidate;
        continue;
      }

      // If single token itself exceeds maxWidth (e.g., very long English word), break by char
      if (!currentLine) {
        let piece = '';
        for (const ch of token) {
          if (piece && ctx.measureText(piece + ch).width > maxWidth) {
            allLines.push(piece);
            piece = ch;
          } else {
            piece += ch;
          }
        }
        currentLine = piece;
        continue;
      }

      // Kinsoku check: don't let closing punctuation start a new line
      if (NO_LINE_START.has(token) && currentLine.length > 1) {
        const lastChar = currentLine.slice(-1);
        const prefix = currentLine.slice(0, -1).trimEnd();
        if (prefix && !NO_LINE_END.has(lastChar)) {
          allLines.push(prefix);
          currentLine = lastChar + token;
          continue;
        }
      }

      // Kinsoku check: don't leave opening quote/bracket dangling at line end
      const trailingChar = currentLine.slice(-1);
      if (NO_LINE_END.has(trailingChar) && currentLine.length > 1) {
        allLines.push(currentLine.slice(0, -1).trimEnd());
        currentLine = trailingChar + token.trimStart();
        continue;
      }

      allLines.push(currentLine.trimEnd());
      currentLine = /^\s+$/.test(token) ? '' : token;
    }

    if (currentLine.trim()) {
      allLines.push(currentLine.trimEnd());
    }
  }

  return allLines;
}

/** Deterministic pseudo-random generator for subtle organic paper texture */
function createSeededRandom(seed: number) {
  let state = seed % 2147483647;
  if (state <= 0) state += 2147483646;
  return () => {
    state = (state * 16807) % 2147483647;
    return (state - 1) / 2147483646;
  };
}

export const QuotePosterModal: React.FC<QuotePosterModalProps> = ({
  quote,
  onClose,
}) => {
  const canvasRef = useRef<HTMLCanvasElement | null>(null);
  const [posterStyle, setPosterStyle] = useState<PosterStyleId>('washi');
  const [aspectRatio, setAspectRatio] = useState<AspectRatioId>('portrait');
  const [showOriginal, setShowOriginal] = useState<boolean>(Boolean(quote.originalText));
  const [showCommentary, setShowCommentary] = useState<boolean>(true);
  const [copied, setCopied] = useState(false);
  const [downloaded, setDownloaded] = useState(false);
  const [fontsReady, setFontsReady] = useState(false);

  const width = 1080;
  const height = aspectRatio === 'portrait' ? 1440 : 1080;

  useEffect(() => {
    let active = true;
    if (document.fonts && document.fonts.ready) {
      document.fonts.ready.then(() => {
        if (active) setFontsReady(true);
      });
    } else {
      setFontsReady(true);
    }
    return () => {
      active = false;
    };
  }, []);

  useEffect(() => {
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') onClose();
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [onClose]);

  const drawPoster = useCallback(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext('2d');
    if (!ctx) return;

    const theme = POSTER_THEMES[posterStyle];
    const W = width;
    const H = height;
    const isSquare = aspectRatio === 'square';

    canvas.width = W;
    canvas.height = H;

    // 1. Background gradient
    const bgGrad = ctx.createLinearGradient(0, 0, W * 0.2, H);
    bgGrad.addColorStop(0, theme.bgTop);
    bgGrad.addColorStop(1, theme.bgBottom);
    ctx.fillStyle = bgGrad;
    ctx.fillRect(0, 0, W, H);

    // Subtle radial spotlight for depth
    if (posterStyle === 'sumi') {
      const glow = ctx.createRadialGradient(W * 0.5, H * 0.36, 40, W * 0.5, H * 0.45, W * 0.72);
      glow.addColorStop(0, 'rgba(214, 154, 97, 0.08)');
      glow.addColorStop(1, 'rgba(0, 0, 0, 0)');
      ctx.fillStyle = glow;
      ctx.fillRect(0, 0, W, H);
    }

    // 2. Deterministic paper grain speckles
    const rand = createSeededRandom(posterStyle === 'washi' ? 108 : posterStyle === 'sumi' ? 216 : 324);
    ctx.save();
    ctx.fillStyle = theme.grainColor;
    ctx.globalAlpha = theme.grainAlpha;
    const grainCount = isSquare ? 1400 : 1800;
    for (let i = 0; i < grainCount; i++) {
      const gx = rand() * W;
      const gy = rand() * H;
      const gr = rand() * 1.8 + 0.4;
      ctx.fillRect(gx, gy, gr, gr);
    }
    ctx.restore();

    // 3. Zen Background Motif
    ctx.save();
    if (posterStyle === 'mist') {
      // Soft botanical & enso circles
      ctx.strokeStyle = theme.motifColor;
      ctx.lineWidth = 36;
      ctx.lineCap = 'round';
      ctx.beginPath();
      ctx.arc(W * 0.78, H * 0.24, isSquare ? 210 : 250, 0.35, Math.PI * 1.92);
      ctx.stroke();

      ctx.lineWidth = 2;
      ctx.beginPath();
      ctx.arc(W * 0.22, H * 0.80, isSquare ? 150 : 190, 0, Math.PI * 2);
      ctx.stroke();
    } else if (posterStyle === 'washi') {
      // Subtle ink-wash enso ring behind upper right
      ctx.strokeStyle = theme.motifColor;
      ctx.lineWidth = 28;
      ctx.lineCap = 'round';
      ctx.beginPath();
      ctx.arc(W * 0.76, H * 0.22, isSquare ? 165 : 205, 0.45, Math.PI * 1.85);
      ctx.stroke();
    } else {
      // Sumi subtle moon arc & golden horizon lines
      ctx.strokeStyle = theme.motifColor;
      ctx.lineWidth = 2;
      ctx.beginPath();
      ctx.arc(W * 0.5, H * 0.28, isSquare ? 190 : 240, 0, Math.PI * 2);
      ctx.stroke();
      ctx.beginPath();
      ctx.arc(W * 0.5, H * 0.28, isSquare ? 155 : 195, Math.PI * 0.15, Math.PI * 1.85);
      ctx.stroke();
    }
    ctx.restore();

    // 4. Double Editorial Frame
    const outerPad = 56;
    const innerPad = 72;
    ctx.strokeStyle = theme.frameOuter;
    ctx.lineWidth = 2;
    ctx.strokeRect(outerPad, outerPad, W - outerPad * 2, H - outerPad * 2);

    ctx.strokeStyle = theme.frameInner;
    ctx.lineWidth = 1;
    ctx.strokeRect(innerPad, innerPad, W - innerPad * 2, H - innerPad * 2);

    // Subtle corner brackets for sumi style
    if (posterStyle === 'sumi') {
      const cLen = 22;
      ctx.strokeStyle = theme.accent;
      ctx.lineWidth = 2.5;
      const corners = [
        [outerPad, outerPad, 1, 1],
        [W - outerPad, outerPad, -1, 1],
        [outerPad, H - outerPad, 1, -1],
        [W - outerPad, H - outerPad, -1, -1],
      ];
      for (const [cx, cy, dx, dy] of corners) {
        ctx.beginPath();
        ctx.moveTo(cx, cy + dy * cLen);
        ctx.lineTo(cx, cy);
        ctx.lineTo(cx + dx * cLen, cy);
        ctx.stroke();
      }
    }

    // 5. Top Header Bar
    const contentX = 128;
    const contentW = W - contentX * 2;
    const headerY = isSquare ? 126 : 142;

    ctx.save();
    ctx.fillStyle = theme.textMuted;
    ctx.font = '500 22px "Noto Sans SC", "PingFang SC", sans-serif';
    ctx.textBaseline = 'middle';
    ctx.fillText('此 刻  ·  N O W   S A N C T U A R Y', contentX, headerY);

    // Small decorative dot & subtle line on right
    const rightMarkX = W - contentX;
    ctx.textAlign = 'right';
    ctx.font = '400 20px "Noto Serif SC", Georgia, serif';
    ctx.fillText('当下启示录', rightMarkX, headerY);
    ctx.restore();

    // Fine top divider
    ctx.strokeStyle = theme.frameInner;
    ctx.lineWidth = 1.5;
    ctx.beginPath();
    ctx.moveTo(contentX, headerY + 34);
    ctx.lineTo(W - contentX, headerY + 34);
    ctx.stroke();

    // 6. Adaptive Content Layout (Quote + Optional Original + Author + Optional Commentary)
    const contentTop = headerY + (isSquare ? 78 : 112);
    const footerHeight = isSquare ? 156 : 184;
    const contentBottom = H - footerHeight;
    const availableH = contentBottom - contentTop;

    const includeOriginal = showOriginal && Boolean(quote.originalText?.trim());
    const includeCommentary = showCommentary && Boolean(quote.commentary?.trim());

    // Dynamically find optimal scale so nothing ever overflows or clips
    const textLength = quote.text.length;
    let quoteFontSize = isSquare
      ? textLength > 60 ? 38 : textLength > 36 ? 44 : 50
      : textLength > 65 ? 44 : textLength > 38 ? 50 : 56;
    let origFontSize = isSquare ? 23 : 26;
    let authorFontSize = isSquare ? 26 : 28;
    let commFontSize = isSquare ? 23 : 26;

    interface LayoutMeasurement {
      quoteLines: string[];
      origLines: string[];
      commLines: string[];
      quoteLH: number;
      origLH: number;
      commLH: number;
      authorH: number;
      gapAfterQuote: number;
      gapAfterOrig: number;
      gapBeforeComm: number;
      totalH: number;
    }

    const measureBlock = (): LayoutMeasurement => {
      const quoteLH = Math.round(quoteFontSize * 1.62);
      const origLH = Math.round(origFontSize * 1.52);
      const commLH = Math.round(commFontSize * 1.62);

      ctx.font = `600 ${quoteFontSize}px "Noto Serif SC", "Songti SC", Georgia, serif`;
      const quoteLines = wrapMixedText(ctx, quote.text, contentW);

      let origLines: string[] = [];
      if (includeOriginal && quote.originalText) {
        ctx.font = `italic 400 ${origFontSize}px Georgia, "Noto Serif SC", serif`;
        origLines = wrapMixedText(ctx, quote.originalText, contentW);
      }

      let commLines: string[] = [];
      if (includeCommentary && quote.commentary) {
        ctx.font = `400 ${commFontSize}px "Noto Sans SC", "PingFang SC", sans-serif`;
        commLines = wrapMixedText(ctx, quote.commentary, contentW - 36);
      }

      const gapAfterQuote = includeOriginal ? Math.round(quoteFontSize * 0.65) : Math.round(quoteFontSize * 0.85);
      const gapAfterOrig = Math.round(origFontSize * 1.15);
      ctx.font = `500 ${authorFontSize}px "Noto Serif SC", "Songti SC", serif`;
      const attribution = quote.source
        ? `${quote.author}  ·  ${quote.source}`
        : quote.author;
      const attrLines = wrapMixedText(ctx, attribution, contentW - 52);
      const authorLH = Math.round(authorFontSize * 1.5);
      const authorH = Math.max(1, attrLines.length) * authorLH;
      const gapBeforeComm = Math.round(isSquare ? 36 : 52);

      let totalH = quoteLines.length * quoteLH;
      if (origLines.length > 0) {
        totalH += gapAfterQuote + origLines.length * origLH + gapAfterOrig;
      } else {
        totalH += gapAfterQuote;
      }
      totalH += authorH;
      if (commLines.length > 0) {
        totalH += gapBeforeComm + 64 + commLines.length * commLH;
      }

      return {
        quoteLines,
        origLines,
        commLines,
        quoteLH,
        origLH,
        commLH,
        authorH,
        gapAfterQuote,
        gapAfterOrig,
        gapBeforeComm,
        totalH,
      };
    };

    let layout = measureBlock();
    let shrinkGuard = 0;
    while (layout.totalH > availableH && shrinkGuard < 14) {
      quoteFontSize = Math.max(26, Math.round(quoteFontSize * 0.92));
      origFontSize = Math.max(17, Math.round(origFontSize * 0.92));
      authorFontSize = Math.max(20, Math.round(authorFontSize * 0.94));
      commFontSize = Math.max(18, Math.round(commFontSize * 0.92));
      layout = measureBlock();
      shrinkGuard++;
    }

    // Vertically center the content block in the available area (slightly biased upward for visual balance)
    const verticalSlack = Math.max(0, availableH - layout.totalH);
    let cursorY = contentTop + Math.round(verticalSlack * 0.42);

    // Decorative opening quotation mark
    ctx.save();
    ctx.fillStyle = theme.accent;
    ctx.globalAlpha = 0.28;
    ctx.font = `700 ${isSquare ? 88 : 108}px Georgia, "Noto Serif SC", serif`;
    ctx.textBaseline = 'top';
    ctx.fillText('“', contentX - 10, cursorY - (isSquare ? 56 : 70));
    ctx.restore();

    // Draw Quote Text
    ctx.save();
    ctx.fillStyle = theme.textPrimary;
    ctx.font = `600 ${quoteFontSize}px "Noto Serif SC", "Songti SC", Georgia, serif`;
    ctx.textBaseline = 'top';
    for (const line of layout.quoteLines) {
      ctx.fillText(line, contentX, cursorY);
      cursorY += layout.quoteLH;
    }
    ctx.restore();

    // Draw Optional Original Text
    if (layout.origLines.length > 0) {
      cursorY += layout.gapAfterQuote;
      ctx.save();
      ctx.fillStyle = theme.textMuted;
      ctx.font = `italic 400 ${origFontSize}px Georgia, "Noto Serif SC", serif`;
      ctx.textBaseline = 'top';
      for (const line of layout.origLines) {
        ctx.fillText(line, contentX, cursorY);
        cursorY += layout.origLH;
      }
      ctx.restore();
      cursorY += layout.gapAfterOrig;
    } else {
      cursorY += layout.gapAfterQuote;
    }

    // Draw Author & Source
    ctx.save();
    ctx.strokeStyle = theme.accent;
    ctx.lineWidth = 2.5;
    ctx.beginPath();
    ctx.moveTo(contentX, cursorY + Math.round(authorFontSize * 0.55));
    ctx.lineTo(contentX + 34, cursorY + Math.round(authorFontSize * 0.55));
    ctx.stroke();

    ctx.fillStyle = theme.textSecondary;
    ctx.font = `500 ${authorFontSize}px "Noto Serif SC", "Songti SC", serif`;
    ctx.textBaseline = 'top';
    const attribution = quote.source
      ? `${quote.author}  ·  ${quote.source}`
      : quote.author;
    const attrLines = wrapMixedText(ctx, attribution, contentW - 52);
    const authorLH = Math.round(authorFontSize * 1.5);
    attrLines.forEach((line, idx) => {
      ctx.fillText(line, contentX + 48, cursorY + idx * authorLH);
    });
    ctx.restore();
    cursorY += layout.authorH;

    // Draw Optional Commentary Callout Box
    if (layout.commLines.length > 0) {
      cursorY += layout.gapBeforeComm;
      const boxHeight = 46 + layout.commLines.length * layout.commLH + 18;

      ctx.save();
      // Left accent bar
      ctx.fillStyle = theme.accent;
      ctx.globalAlpha = 0.65;
      ctx.fillRect(contentX, cursorY, 4, boxHeight);

      // Subtle tint behind commentary
      ctx.globalAlpha = posterStyle === 'sumi' ? 0.06 : 0.045;
      ctx.fillStyle = theme.accent;
      ctx.fillRect(contentX + 4, cursorY, contentW - 4, boxHeight);
      ctx.restore();

      ctx.save();
      ctx.fillStyle = theme.textMuted;
      ctx.font = `500 ${Math.max(17, commFontSize - 5)}px "Noto Sans SC", sans-serif`;
      ctx.textBaseline = 'top';
      ctx.fillText('觉 察 笺 注', contentX + 24, cursorY + 14);

      ctx.fillStyle = theme.textSecondary;
      ctx.font = `400 ${commFontSize}px "Noto Sans SC", "PingFang SC", sans-serif`;
      let commY = cursorY + 46;
      for (const line of layout.commLines) {
        ctx.fillText(line, contentX + 24, commY);
        commY += layout.commLH;
      }
      ctx.restore();
    }

    // 7. Footer Area + Red Cinnabar Seal ("此刻")
    const footerLineY = H - footerHeight + 24;
    ctx.strokeStyle = theme.frameInner;
    ctx.lineWidth = 1.5;
    ctx.beginPath();
    ctx.moveTo(contentX, footerLineY);
    ctx.lineTo(W - contentX, footerLineY);
    ctx.stroke();

    const footerContentY = footerLineY + (isSquare ? 52 : 66);

    ctx.save();
    ctx.fillStyle = theme.textMuted;
    ctx.font = '400 22px "Noto Serif SC", serif';
    ctx.textBaseline = 'middle';
    ctx.fillText('不悔过往 · 不忧未来 · 安住当下', contentX, footerContentY - 12);

    ctx.font = '400 18px "JetBrains Mono", "Noto Sans SC", monospace';
    ctx.globalAlpha = 0.8;
    const todayStr = new Date().toLocaleDateString('zh-CN', {
      year: 'numeric',
      month: '2-digit',
      day: '2-digit',
    });
    ctx.fillText(`NOW SANCTUARY  /  ${todayStr}`, contentX, footerContentY + 22);
    ctx.restore();

    // Minimalist Traditional Cinnabar Seal ("此刻")
    const sealSize = 68;
    const sealX = W - contentX - sealSize;
    const sealY = footerContentY - sealSize / 2 + 4;

    ctx.save();
    // Rounded seal square
    const r = 8;
    ctx.fillStyle = theme.sealBg;
    ctx.beginPath();
    ctx.moveTo(sealX + r, sealY);
    ctx.lineTo(sealX + sealSize - r, sealY);
    ctx.quadraticCurveTo(sealX + sealSize, sealY, sealX + sealSize, sealY + r);
    ctx.lineTo(sealX + sealSize, sealY + sealSize - r);
    ctx.quadraticCurveTo(
      sealX + sealSize,
      sealY + sealSize,
      sealX + sealSize - r,
      sealY + sealSize
    );
    ctx.lineTo(sealX + r, sealY + sealSize);
    ctx.quadraticCurveTo(sealX, sealY + sealSize, sealX, sealY + sealSize - r);
    ctx.lineTo(sealX, sealY + r);
    ctx.quadraticCurveTo(sealX, sealY, sealX + r, sealY);
    ctx.closePath();
    ctx.fill();

    // Fine inner border of seal
    ctx.strokeStyle = theme.sealText;
    ctx.globalAlpha = 0.45;
    ctx.lineWidth = 1.5;
    ctx.strokeRect(sealX + 5, sealY + 5, sealSize - 10, sealSize - 10);

    // Seal Characters "此" / "刻"
    ctx.globalAlpha = 0.96;
    ctx.fillStyle = theme.sealText;
    ctx.font = '700 24px "Noto Serif SC", "Songti SC", serif';
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.fillText('此', sealX + sealSize / 2, sealY + sealSize * 0.32);
    ctx.fillText('刻', sealX + sealSize / 2, sealY + sealSize * 0.70);
    ctx.restore();
  }, [aspectRatio, height, posterStyle, quote, showCommentary, showOriginal, width]);

  useEffect(() => {
    drawPoster();
  }, [drawPoster, fontsReady]);

  const handleDownload = () => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const dataUrl = canvas.toDataURL('image/png');
    const link = document.createElement('a');
    link.href = dataUrl;
    link.download = `now-sanctuary-${quote.id}-${posterStyle}-${aspectRatio}.png`;
    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);
    setDownloaded(true);
    setTimeout(() => setDownloaded(false), 2200);
  };

  const handleCopyQuote = async () => {
    const parts = [
      `「${quote.text}」`,
      quote.originalText ? quote.originalText : '',
      `—— ${quote.author}${quote.source ? ` · ${quote.source}` : ''}`,
    ].filter(Boolean);
    try {
      await navigator.clipboard.writeText(parts.join('\n'));
      setCopied(true);
      setTimeout(() => setCopied(false), 2000);
    } catch {
      // Clipboard fallback ignored gracefully
    }
  };

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center p-4 sm:p-6"
      style={{
        backgroundColor: 'rgba(15, 18, 16, 0.62)',
        backdropFilter: 'blur(8px)',
      }}
      onClick={onClose}
      role="dialog"
      aria-modal="true"
      aria-label="生成金句海报"
    >
      <div
        className="relative flex w-full max-w-5xl flex-col overflow-hidden rounded-2xl lg:flex-row"
        style={{
          backgroundColor: 'var(--bg-surface-elevated)',
          border: '1px solid var(--border-strong)',
          boxShadow: 'var(--shadow-elevated)',
          maxHeight: '92vh',
        }}
        onClick={(e) => e.stopPropagation()}
      >
        {/* Left: Live High-Res Canvas Preview */}
        <div
          className="flex flex-1 flex-col items-center justify-center overflow-auto p-6 sm:p-8"
          style={{
            backgroundColor: 'var(--bg-subtle)',
            borderBottom: '1px solid var(--border-subtle)',
          }}
        >
          <div className="mb-3 flex items-center gap-2 text-xs" style={{ color: 'var(--text-muted)' }}>
            <Sparkles className="h-3.5 w-3.5" style={{ color: 'var(--accent-primary)' }} />
            <span className="font-mono-num">
              {width} × {height} px · 高清导出预览
            </span>
          </div>

          <div
            className="flex items-center justify-center overflow-hidden rounded-xl"
            style={{
              boxShadow: 'var(--shadow-elevated)',
              maxHeight: '66vh',
            }}
          >
            <canvas
              ref={canvasRef}
              className="block h-auto max-h-[64vh] w-auto max-w-full rounded-lg"
              style={{
                aspectRatio: aspectRatio === 'portrait' ? '3 / 4' : '1 / 1',
              }}
            />
          </div>
        </div>

        {/* Right: Poster Customization Controls */}
        <div
          className="flex w-full flex-col justify-between overflow-y-auto p-6 lg:w-[340px] lg:border-l"
          style={{
            backgroundColor: 'var(--bg-surface-elevated)',
            borderColor: 'var(--border-subtle)',
          }}
        >
          <div>
            {/* Modal Header */}
            <div className="mb-6 flex items-start justify-between gap-3">
              <div>
                <h3
                  className="font-serif-zh text-xl font-semibold tracking-wide"
                  style={{ color: 'var(--text-primary)' }}
                >
                  金句禅笺工坊
                </h3>
                <p className="mt-1 text-xs" style={{ color: 'var(--text-muted)' }}>
                  定制高清侘寂风海报，留存此刻启示
                </p>
              </div>
              <button
                type="button"
                onClick={onClose}
                className="flex h-8 w-8 items-center justify-center rounded-full transition-colors"
                style={{
                  color: 'var(--text-muted)',
                  backgroundColor: 'var(--bg-subtle)',
                }}
                aria-label="关闭海报工坊"
              >
                <X className="h-4 w-4" />
              </button>
            </div>

            {/* Style Selector */}
            <div className="mb-6">
              <label
                className="mb-2.5 block text-xs font-medium tracking-wider uppercase"
                style={{ color: 'var(--text-muted)' }}
              >
                纸韵风格
              </label>
              <div className="grid grid-cols-1 gap-2.5">
                {(Object.values(POSTER_THEMES) as PosterThemeConfig[]).map((t) => {
                  const active = posterStyle === t.id;
                  return (
                    <button
                      key={t.id}
                      type="button"
                      onClick={() => setPosterStyle(t.id)}
                      className="flex items-center justify-between rounded-xl px-3.5 py-2.5 text-left transition-all"
                      style={{
                        backgroundColor: active ? 'var(--accent-soft)' : 'var(--bg-surface)',
                        border: active
                          ? '1.5px solid var(--accent-primary)'
                          : '1px solid var(--border-subtle)',
                      }}
                    >
                      <div className="flex items-center gap-3">
                        <span
                          className="flex h-8 w-8 items-center justify-center rounded-lg border"
                          style={{
                            backgroundColor: t.swatchBg,
                            borderColor: 'var(--border-strong)',
                          }}
                        >
                          <span
                            className="h-3 w-3 rounded-sm"
                            style={{ backgroundColor: t.swatchAccent }}
                          />
                        </span>
                        <div>
                          <div
                            className="font-serif-zh text-sm font-medium"
                            style={{ color: 'var(--text-primary)' }}
                          >
                            {t.name}
                          </div>
                          <div className="text-[11px]" style={{ color: 'var(--text-muted)' }}>
                            {t.subtitle}
                          </div>
                        </div>
                      </div>
                      {active && (
                        <span
                          className="h-2 w-2 rounded-full"
                          style={{ backgroundColor: 'var(--accent-primary)' }}
                        />
                      )}
                    </button>
                  );
                })}
              </div>
            </div>

            {/* Aspect Ratio Selector */}
            <div className="mb-6">
              <label
                className="mb-2.5 block text-xs font-medium tracking-wider uppercase"
                style={{ color: 'var(--text-muted)' }}
              >
                画幅比例
              </label>
              <div className="grid grid-cols-2 gap-2.5">
                <button
                  type="button"
                  onClick={() => setAspectRatio('portrait')}
                  className="flex items-center justify-center gap-2 rounded-xl px-3 py-2.5 text-sm transition-all"
                  style={{
                    backgroundColor:
                      aspectRatio === 'portrait' ? 'var(--accent-soft)' : 'var(--bg-surface)',
                    border:
                      aspectRatio === 'portrait'
                        ? '1.5px solid var(--accent-primary)'
                        : '1px solid var(--border-subtle)',
                    color:
                      aspectRatio === 'portrait'
                        ? 'var(--accent-primary)'
                        : 'var(--text-secondary)',
                  }}
                >
                  <RectangleVertical className="h-4 w-4" />
                  <span>3:4 竖版</span>
                </button>
                <button
                  type="button"
                  onClick={() => setAspectRatio('square')}
                  className="flex items-center justify-center gap-2 rounded-xl px-3 py-2.5 text-sm transition-all"
                  style={{
                    backgroundColor:
                      aspectRatio === 'square' ? 'var(--accent-soft)' : 'var(--bg-surface)',
                    border:
                      aspectRatio === 'square'
                        ? '1.5px solid var(--accent-primary)'
                        : '1px solid var(--border-subtle)',
                    color:
                      aspectRatio === 'square'
                        ? 'var(--accent-primary)'
                        : 'var(--text-secondary)',
                  }}
                >
                  <Square className="h-4 w-4" />
                  <span>1:1 方形</span>
                </button>
              </div>
            </div>

            {/* Content Toggles */}
            <div className="mb-6 space-y-2.5">
              <label
                className="block text-xs font-medium tracking-wider uppercase"
                style={{ color: 'var(--text-muted)' }}
              >
                版面元素
              </label>

              {quote.originalText && (
                <button
                  type="button"
                  onClick={() => setShowOriginal((v) => !v)}
                  className="flex w-full items-center justify-between rounded-xl px-3.5 py-2.5 text-sm transition-colors"
                  style={{
                    backgroundColor: 'var(--bg-surface)',
                    border: '1px solid var(--border-subtle)',
                    color: 'var(--text-primary)',
                  }}
                >
                  <span className="flex items-center gap-2.5">
                    <Languages className="h-4 w-4" style={{ color: 'var(--text-muted)' }} />
                    <span>显示外文/古文原句</span>
                  </span>
                  <span
                    className="flex h-5 w-9 items-center rounded-full p-0.5 transition-colors"
                    style={{
                      backgroundColor: showOriginal
                        ? 'var(--accent-primary)'
                        : 'var(--border-strong)',
                    }}
                  >
                    <span
                      className="h-4 w-4 rounded-full bg-white transition-transform"
                      style={{
                        transform: showOriginal ? 'translateX(16px)' : 'translateX(0)',
                      }}
                    />
                  </span>
                </button>
              )}

              {quote.commentary && (
                <button
                  type="button"
                  onClick={() => setShowCommentary((v) => !v)}
                  className="flex w-full items-center justify-between rounded-xl px-3.5 py-2.5 text-sm transition-colors"
                  style={{
                    backgroundColor: 'var(--bg-surface)',
                    border: '1px solid var(--border-subtle)',
                    color: 'var(--text-primary)',
                  }}
                >
                  <span className="flex items-center gap-2.5">
                    <FileText className="h-4 w-4" style={{ color: 'var(--text-muted)' }} />
                    <span>附带觉察笺注</span>
                  </span>
                  <span
                    className="flex h-5 w-9 items-center rounded-full p-0.5 transition-colors"
                    style={{
                      backgroundColor: showCommentary
                        ? 'var(--accent-primary)'
                        : 'var(--border-strong)',
                    }}
                  >
                    <span
                      className="h-4 w-4 rounded-full bg-white transition-transform"
                      style={{
                        transform: showCommentary ? 'translateX(16px)' : 'translateX(0)',
                      }}
                    />
                  </span>
                </button>
              )}
            </div>
          </div>

          {/* Action Buttons */}
          <div className="space-y-2.5 pt-2">
            <button
              type="button"
              onClick={handleDownload}
              className="flex w-full items-center justify-center gap-2 rounded-xl px-4 py-3 text-sm font-medium transition-all hover:opacity-95 active:scale-[0.99]"
              style={{
                backgroundColor: 'var(--accent-primary)',
                color: 'var(--bg-surface-elevated)',
                boxShadow: 'var(--shadow-soft)',
              }}
            >
              {downloaded ? (
                <>
                  <Check className="h-4 w-4" />
                  <span>已保存高清 PNG 海报</span>
                </>
              ) : (
                <>
                  <Download className="h-4 w-4" />
                  <span>下载高清 PNG 海报</span>
                </>
              )}
            </button>

            <button
              type="button"
              onClick={handleCopyQuote}
              className="flex w-full items-center justify-center gap-2 rounded-xl px-4 py-2.5 text-sm transition-colors"
              style={{
                backgroundColor: 'var(--bg-surface)',
                border: '1px solid var(--border-subtle)',
                color: 'var(--text-secondary)',
              }}
            >
              {copied ? (
                <>
                  <Check className="h-4 w-4" style={{ color: 'var(--accent-primary)' }} />
                  <span>已复制金句文本</span>
                </>
              ) : (
                <>
                  <Copy className="h-4 w-4" />
                  <span>复制金句纯文本</span>
                </>
              )}
            </button>
          </div>
        </div>
      </div>
    </div>
  );
};

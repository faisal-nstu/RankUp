import { LeaderboardEntry, Session } from '../types/database';
import { ThemeOption } from '../context/ThemeContext';
import { formatDate, formatPercent } from './utils';

interface LeaderboardCardOptions {
  circleName: string;
  gameLabel: string;
  viewMode: 'wins' | 'percentage';
  entries: LeaderboardEntry[];
  totalSessions: number;
  totalMatches: number;
  theme: ThemeOption;
}

interface SessionCardOptions {
  circleName?: string | null;
  session: Session;
  gameName: string;
  theme: ThemeOption;
}

function drawBrutalBox(
  ctx: CanvasRenderingContext2D,
  x: number,
  y: number,
  w: number,
  h: number,
  fill: string,
  border: string,
  shadowOffset = 6
) {
  if (shadowOffset > 0) {
    ctx.fillStyle = border;
    ctx.fillRect(x + shadowOffset, y + shadowOffset, w, h);
  }
  ctx.fillStyle = fill;
  ctx.fillRect(x, y, w, h);
  ctx.strokeStyle = border;
  ctx.lineWidth = 4;
  ctx.strokeRect(x, y, w, h);
}

function canvasToBlob(canvas: HTMLCanvasElement): Promise<Blob> {
  return new Promise((resolve, reject) => {
    canvas.toBlob((blob) => {
      if (blob) resolve(blob);
      else reject(new Error('Failed to generate image'));
    }, 'image/png');
  });
}

export async function renderLeaderboardCardImage(opts: LeaderboardCardOptions): Promise<Blob> {
  const { circleName, gameLabel, viewMode, entries, totalSessions, totalMatches, theme } = opts;
  const rows = entries.slice(0, 10);
  const width = 900;
  const rowHeight = 76;
  const headerHeight = 230;
  const footerHeight = 90;
  const padding = 48;
  const height = headerHeight + Math.max(rows.length, 1) * rowHeight + footerHeight + padding * 2;

  const canvas = document.createElement('canvas');
  canvas.width = width;
  canvas.height = height;
  const ctx = canvas.getContext('2d');
  if (!ctx) throw new Error('Canvas not supported');

  // Background
  ctx.fillStyle = theme.bg;
  ctx.fillRect(0, 0, width, height);

  // Main Card
  const cardX = padding;
  const cardY = padding;
  const cardW = width - padding * 2;
  const cardH = height - padding * 2;
  drawBrutalBox(ctx, cardX, cardY, cardW, cardH, theme.surface, theme.ink, 10);

  // Header
  ctx.fillStyle = theme.ink;
  ctx.font = '900 22px "Space Grotesk", sans-serif';
  ctx.fillText(`RANKUP • ${circleName.toUpperCase()}`, cardX + 32, cardY + 52);

  ctx.font = '900 54px Archivo, "Space Grotesk", sans-serif';
  ctx.fillText('LEADERBOARD', cardX + 32, cardY + 114);

  // Subtitle: Game + Mode as clean text
  const modeLabel = viewMode === 'wins' ? '# WINS' : '% WIN RATE';
  ctx.fillStyle = theme.ink;
  ctx.font = '800 22px "Space Grotesk", sans-serif';
  ctx.fillText(`${gameLabel.toUpperCase()}  •  ${modeLabel}`, cardX + 32, cardY + 158);

  // Divider
  const listTop = cardY + headerHeight - 20;
  ctx.strokeStyle = theme.ink;
  ctx.lineWidth = 4;
  ctx.beginPath();
  ctx.moveTo(cardX + 32, listTop);
  ctx.lineTo(cardX + cardW - 32, listTop);
  ctx.stroke();

  // Rows
  if (rows.length === 0) {
    ctx.fillStyle = theme.ink;
    ctx.font = '700 24px "Space Grotesk", sans-serif';
    ctx.fillText('NO PLAYERS RECORDED YET', cardX + 32, listTop + 56);
  } else {
    rows.forEach((player, idx) => {
      const ry = listTop + 16 + idx * rowHeight;
      const isTop = idx === 0;
      if (isTop) {
        drawBrutalBox(ctx, cardX + 32, ry, cardW - 64, rowHeight - 12, theme.ink, theme.ink, 4);
      } else {
        drawBrutalBox(ctx, cardX + 32, ry, cardW - 64, rowHeight - 12, theme.surface, theme.ink, 0);
      }

      ctx.fillStyle = isTop ? theme.bg : theme.ink;
      ctx.font = '900 24px "Space Grotesk", sans-serif';
      ctx.fillText(`#${idx + 1}`, cardX + 52, ry + 41);

      ctx.font = '900 28px Archivo, "Space Grotesk", sans-serif';
      ctx.fillText(player.display_name.toUpperCase().slice(0, 22), cardX + 116, ry + 42);

      const scoreText =
        viewMode === 'wins' ? String(player.total_wins) : formatPercent(player.win_rate);
      ctx.font = '900 32px Archivo, "Space Grotesk", sans-serif';
      const scoreW = ctx.measureText(scoreText).width;
      ctx.fillText(scoreText, cardX + cardW - 56 - scoreW, ry + 43);
    });
  }

  // Footer
  const footerY = cardY + cardH - 36;
  ctx.fillStyle = theme.ink;
  ctx.font = '700 18px "Space Grotesk", sans-serif';
  ctx.fillText(
    `${totalSessions} SESSIONS  •  ${totalMatches} MATCHES  •  RANKUP`,
    cardX + 32,
    footerY
  );

  return canvasToBlob(canvas);
}

export async function renderSessionCardImage(opts: SessionCardOptions): Promise<Blob> {
  const { circleName, session, gameName, theme } = opts;
  const results = [...(session.results || [])].sort((a, b) => b.wins - a.wins);
  const width = 900;
  const rowHeight = 76;
  const headerHeight = 230;
  const footerHeight = 90;
  const padding = 48;
  const height = headerHeight + Math.max(results.length, 1) * rowHeight + footerHeight + padding * 2;

  const canvas = document.createElement('canvas');
  canvas.width = width;
  canvas.height = height;
  const ctx = canvas.getContext('2d');
  if (!ctx) throw new Error('Canvas not supported');

  ctx.fillStyle = theme.bg;
  ctx.fillRect(0, 0, width, height);

  const cardX = padding;
  const cardY = padding;
  const cardW = width - padding * 2;
  const cardH = height - padding * 2;
  drawBrutalBox(ctx, cardX, cardY, cardW, cardH, theme.surface, theme.ink, 10);

  // Header
  ctx.fillStyle = theme.ink;
  ctx.font = '900 22px "Space Grotesk", sans-serif';
  const subTitle = circleName ? `RANKUP • ${circleName.toUpperCase()}` : 'RANKUP • SESSION RECAP';
  ctx.fillText(subTitle, cardX + 32, cardY + 52);

  ctx.font = '900 48px Archivo, "Space Grotesk", sans-serif';
  ctx.fillText(gameName.toUpperCase(), cardX + 32, cardY + 112);

  // Date & Status as clean text
  ctx.fillStyle = theme.ink;
  ctx.font = '800 22px "Space Grotesk", sans-serif';
  const dateText = formatDate(session.session_date).toUpperCase();
  const statusText = session.status.toUpperCase();
  ctx.fillText(`${dateText}  •  ${statusText}`, cardX + 32, cardY + 158);

  // Divider
  const listTop = cardY + headerHeight - 20;
  ctx.strokeStyle = theme.ink;
  ctx.lineWidth = 4;
  ctx.beginPath();
  ctx.moveTo(cardX + 32, listTop);
  ctx.lineTo(cardX + cardW - 32, listTop);
  ctx.stroke();

  // Rows
  results.forEach((res, idx) => {
    const ry = listTop + 16 + idx * rowHeight;
    const isWinner = idx === 0 && res.wins > 0;
    if (isWinner) {
      drawBrutalBox(ctx, cardX + 32, ry, cardW - 64, rowHeight - 12, theme.ink, theme.ink, 4);
    } else {
      drawBrutalBox(ctx, cardX + 32, ry, cardW - 64, rowHeight - 12, theme.surface, theme.ink, 0);
    }

    ctx.fillStyle = isWinner ? theme.bg : theme.ink;
    ctx.font = '900 24px "Space Grotesk", sans-serif';
    ctx.fillText(`#${idx + 1}`, cardX + 52, ry + 41);

    const name = res.profile?.display_name || 'PLAYER';
    ctx.font = '900 28px Archivo, "Space Grotesk", sans-serif';
    ctx.fillText(name.toUpperCase().slice(0, 22), cardX + 116, ry + 42);

    const scoreText = `${res.wins} ${res.wins === 1 ? 'WIN' : 'WINS'}`;
    ctx.font = '900 26px Archivo, "Space Grotesk", sans-serif';
    const scoreW = ctx.measureText(scoreText).width;
    ctx.fillText(scoreText, cardX + cardW - 56 - scoreW, ry + 42);
  });

  // Footer
  const footerY = cardY + cardH - 36;
  ctx.fillStyle = theme.ink;
  ctx.font = '700 18px "Space Grotesk", sans-serif';
  const creator = session.creator?.display_name?.toUpperCase() || 'PLAYER';
  ctx.fillText(
    `${session.total_matches} MATCHES  •  LOGGED BY ${creator}  •  RANKUP`,
    cardX + 32,
    footerY
  );

  return canvasToBlob(canvas);
}

export async function shareOrDownloadCard(blob: Blob, filename: string, title: string): Promise<'shared' | 'downloaded'> {
  const file = new File([blob], filename, { type: 'image/png' });
  if (typeof navigator !== 'undefined' && navigator.canShare && navigator.canShare({ files: [file] })) {
    try {
      await navigator.share({ files: [file], title });
      return 'shared';
    } catch {
      // User cancelled or share failed; fall through to download
    }
  }

  const url = URL.createObjectURL(blob);
  const a = document.createElement('a');
  a.href = url;
  a.download = filename;
  document.body.appendChild(a);
  a.click();
  document.body.removeChild(a);
  URL.revokeObjectURL(url);
  return 'downloaded';
}

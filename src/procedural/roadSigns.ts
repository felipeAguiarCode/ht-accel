import * as THREE from 'three';
import type { Tunnel } from '../circuits';
import { sharpTexture } from '../render/sharpTextures';
import { canvasTexture } from '../world/common';

const INK = '#f4f5df';
const SANS = 'Arial, sans-serif';
const JAPANESE = '"Meiryo", "Yu Gothic", sans-serif';

function label(ctx: CanvasRenderingContext2D, value: string, x: number, y: number, width: number, height: number,
  font = SANS, weight = 700) {
  ctx.font = `${weight} ${height}px ${font}`;
  const available = ctx.measureText(value).width;
  if (available > width) ctx.font = `${weight} ${Math.floor(height * width / available)}px ${font}`;
  ctx.fillText(value, x, y, width);
}

function panel(width: number, height: number, draw: (ctx: CanvasRenderingContext2D) => void, warning = false) {
  return sharpTexture(canvasTexture(width, height, ctx => {
    const coat = ctx.createLinearGradient(0, 0, width * .13, height);
    coat.addColorStop(0, warning ? '#eeba3f' : '#236f57');
    coat.addColorStop(.45, warning ? '#e7ab23' : '#165e49');
    coat.addColorStop(1, warning ? '#c98215' : '#124337');
    ctx.fillStyle = '#253434';
    ctx.fillRect(0, 0, width, height);
    ctx.fillStyle = coat;
    ctx.beginPath();
    ctx.roundRect(3, 3, width - 6, height - 6, 8);
    ctx.fill();
    ctx.lineWidth = Math.max(2.5, width / 215);
    ctx.strokeStyle = warning ? '#332e21' : '#e2ead3';
    ctx.beginPath();
    ctx.roundRect(9, 9, width - 18, height - 18, 5);
    ctx.stroke();
    // Intermediate seam and flush fasteners on the sheet, visible on close approaches.
    ctx.fillStyle = '#e8f4df20';
    ctx.fillRect(14, Math.round(height * .49), width - 28, 1);
    for (const x of [18, width - 18]) for (const y of [18, height - 18]) {
      ctx.fillStyle = '#304044';
      ctx.beginPath();
      ctx.arc(x, y, 2.35, 0, Math.PI * 2);
      ctx.fill();
      ctx.fillStyle = '#f7efcdbe';
      ctx.fillRect(x - .9, y - 1.2, 1.6, .9);
    }
    ctx.fillStyle = warning ? '#28251d' : INK;
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    draw(ctx);
  }));
}

function arrow(ctx: CanvasRenderingContext2D, x: number, y: number, size: number) {
  ctx.save();
  ctx.translate(x, y);
  ctx.scale(size, size);
  ctx.beginPath();
  ctx.moveTo(0, -.54); ctx.lineTo(.39, -.08); ctx.lineTo(.16, -.08); ctx.lineTo(.16, .52);
  ctx.lineTo(-.16, .52); ctx.lineTo(-.16, -.08); ctx.lineTo(-.39, -.08);
  ctx.closePath();
  ctx.fill();
  ctx.restore();
}

export function directionSign(destination: string, subtitle: string, arrows = true) {
  return panel(640, 176, ctx => {
    const x = arrows ? 281 : 320;
    const width = arrows ? 475 : 582;
    label(ctx, destination, x, 68, width, 49, JAPANESE);
    label(ctx, subtitle, x, 119, width, 27, JAPANESE);
    if (arrows) arrow(ctx, 548, 89, 83);
  });
}

export function warningSign(title: string, subtitle: string) {
  return panel(512, 148, ctx => {
    ctx.lineWidth = 4;
    ctx.strokeStyle = ctx.fillStyle;
    ctx.beginPath();
    ctx.moveTo(39, 101); ctx.lineTo(64, 45); ctx.lineTo(89, 101); ctx.closePath();
    ctx.stroke();
    ctx.fillRect(62, 66, 4, 16);
    ctx.fillRect(62, 88, 4, 4);
    label(ctx, title, 284, 58, 365, 39);
    label(ctx, subtitle, 284, 103, 365, 24);
  }, true);
}

function crossingIcon(ctx: CanvasRenderingContext2D, x: number, y: number, size: number, bridge: boolean) {
  ctx.save();
  ctx.translate(x, y);
  ctx.scale(size, size);
  ctx.strokeStyle = INK;
  ctx.lineJoin = 'round';
  ctx.lineWidth = .08;
  ctx.beginPath();
  if (bridge) {
    ctx.moveTo(-.55, .18); ctx.lineTo(.55, .18);
    ctx.moveTo(-.48, .48); ctx.lineTo(-.48, -.29); ctx.lineTo(-.28, .02); ctx.lineTo(0, .11);
    ctx.lineTo(.28, .02); ctx.lineTo(.48, -.29); ctx.lineTo(.48, .48);
  } else {
    ctx.moveTo(-.57, .42); ctx.lineTo(-.57, -.02);
    ctx.bezierCurveTo(-.57, -.62, .57, -.62, .57, -.02);
    ctx.lineTo(.57, .42); ctx.closePath();
    ctx.moveTo(-.26, .42); ctx.lineTo(-.14, .06);
    ctx.moveTo(.26, .42); ctx.lineTo(.14, .06);
  }
  ctx.stroke();
  ctx.restore();
}

export function crossingSign(name: string, jp: string, length: number, kind: 'tunnel' | 'bridge', compact = false) {
  const height = compact ? 124 : 228;
  return panel(768, height, ctx => {
    crossingIcon(ctx, compact ? 71 : 82, height * .49, compact ? 57 : 86, kind === 'bridge');
    label(ctx, jp, 355, height * .34, 437, compact ? 37 : 61, JAPANESE);
    label(ctx, name, 355, height * .69, 437, compact ? 27 : 38);
    ctx.fillStyle = '#0c392d';
    ctx.beginPath();
    ctx.roundRect(594, height * .25, 137, height * .50, 7);
    ctx.fill();
    ctx.fillStyle = INK;
    const metres = Math.round(length);
    const distance = metres >= 1000 ? (metres / 1000).toFixed(1) + ' km' : metres + ' m';
    label(ctx, distance, 662.5, height * .51, 116, compact ? 26 : 32);
  });
}

export function tunnelSign(tunnel: Tunnel, compact = false): THREE.MeshBasicMaterial {
  return new THREE.MeshBasicMaterial({
    name: tunnel.name + ' · tunnel sign',
    map: crossingSign(tunnel.name, tunnel.jp, tunnel.end - tunnel.start, 'tunnel', compact),
  });
}

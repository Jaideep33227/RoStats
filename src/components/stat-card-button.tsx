"use client";
import * as React from "react";
import { ImageDown } from "lucide-react";
import { Button } from "@/components/ui/button";

export type StatLine = { label: string; value: string };

/**
 * Exports a clean branded PNG "stat card" for an entity. Dependency-free:
 * builds an SVG, rasterises it on an offscreen canvas, downloads the PNG.
 * Text-only (no external images) so the canvas never taints.
 */
export function StatCardButton({
  title,
  subtitle,
  stats,
  filename = "rostats-card",
}: {
  title: string;
  subtitle?: string;
  stats: StatLine[];
  filename?: string;
}) {
  const [busy, setBusy] = React.useState(false);

  const esc = (s: string) =>
    s.replace(/&/g, "&amp;").replace(/</g, "&lt;").replace(/>/g, "&gt;");

  const buildSvg = () => {
    const W = 1200;
    const H = 630;
    const rows = stats.slice(0, 6);
    const cols = 3;
    const cellW = (W - 120) / cols;
    const statSvg = rows
      .map((s, i) => {
        const cx = 60 + (i % cols) * cellW;
        const cy = 300 + Math.floor(i / cols) * 150;
        return `
          <text x="${cx}" y="${cy}" fill="#22c55e" font-size="54" font-weight="700" font-family="Arial">${esc(s.value)}</text>
          <text x="${cx}" y="${cy + 38}" fill="#94a3b8" font-size="24" font-family="Arial">${esc(s.label)}</text>`;
      })
      .join("");
    return `<svg xmlns="http://www.w3.org/2000/svg" width="${W}" height="${H}">
      <rect width="${W}" height="${H}" fill="#0b1220"/>
      <rect x="0" y="0" width="${W}" height="8" fill="#22c55e"/>
      <text x="60" y="110" fill="#ffffff" font-size="64" font-weight="800" font-family="Arial">${esc(title.slice(0, 28))}</text>
      ${subtitle ? `<text x="60" y="160" fill="#94a3b8" font-size="30" font-family="Arial">${esc(subtitle.slice(0, 50))}</text>` : ""}
      <text x="60" y="225" fill="#22c55e" font-size="26" font-weight="700" font-family="Arial">RoStats</text>
      ${statSvg}
      <text x="60" y="600" fill="#64748b" font-size="22" font-family="Arial">rostats · local Roblox analytics · some figures are estimates</text>
    </svg>`;
  };

  const exportPng = async () => {
    setBusy(true);
    try {
      const svg = buildSvg();
      const blob = new Blob([svg], { type: "image/svg+xml;charset=utf-8" });
      const url = URL.createObjectURL(blob);
      const img = new Image();
      await new Promise<void>((resolve, reject) => {
        img.onload = () => resolve();
        img.onerror = reject;
        img.src = url;
      });
      const canvas = document.createElement("canvas");
      canvas.width = 1200;
      canvas.height = 630;
      const ctx = canvas.getContext("2d");
      if (ctx) {
        ctx.drawImage(img, 0, 0);
        const a = document.createElement("a");
        a.href = canvas.toDataURL("image/png");
        a.download = `${filename}.png`;
        a.click();
      }
      URL.revokeObjectURL(url);
    } finally {
      setBusy(false);
    }
  };

  return (
    <Button variant="outline" size="sm" onClick={exportPng} disabled={busy}>
      <ImageDown /> {busy ? "Exporting…" : "Stat card"}
    </Button>
  );
}

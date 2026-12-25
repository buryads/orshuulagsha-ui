'use client';

import { useState, type ReactElement } from 'react';
import type { DialectGroupSlug, DistrictSummary } from '@/lib/api/voices';

interface MapNode {
  slug: string;
  shortLabel: string;
  x: number;
  y: number;
  r: number;
}

const DIALECT_COLORS: Record<DialectGroupSlug, { fill: string; stroke: string; active: string }> = {
  khori: { fill: '#2E7D6B', stroke: '#1E5B4D', active: '#15803D' },
  western: { fill: '#2B6CB0', stroke: '#1E4E8C', active: '#1D4ED8' },
  aga: { fill: '#C05621', stroke: '#9C4221', active: '#EA580C' },
  selenga: { fill: '#B7791F', stroke: '#975A16', active: '#D97706' },
  tunka_oka: { fill: '#6B46C1', stroke: '#553C9A', active: '#7C3AED' },
  barguzin: { fill: '#0D9488', stroke: '#0F766E', active: '#14B8A6' },
  other: { fill: '#64748B', stroke: '#475569', active: '#334155' },
};

const MAP_NODES: MapNode[] = [
  // Western / Ust-Orda & Lake Baikal west/north shore
  { slug: 'ust-orda', shortLabel: 'Усть-Орда', x: 145, y: 245, r: 26 },
  { slug: 'severobaikalsk', shortLabel: 'Северобайкальск', x: 430, y: 74, r: 17 },
  { slug: 'severo-baikalsky', shortLabel: 'Сев.-Байк.', x: 486, y: 88, r: 20 },
  { slug: 'kabansky', shortLabel: 'Кабанский', x: 268, y: 318, r: 19 },
  { slug: 'pribaikalsky', shortLabel: 'Прибайк.', x: 342, y: 278, r: 18 },

  // Tunka, Oka, Zakamna (southwest mountains)
  { slug: 'okinsky', shortLabel: 'Окинский', x: 96, y: 348, r: 21 },
  { slug: 'tunkinsky', shortLabel: 'Тункинский', x: 162, y: 368, r: 22 },
  { slug: 'zakamensky', shortLabel: 'Закаменский', x: 178, y: 432, r: 21 },

  // Barguzin valley (east of Baikal)
  { slug: 'kurumkansky', shortLabel: 'Курумкан.', x: 446, y: 158, r: 20 },
  { slug: 'barguzinsky', shortLabel: 'Баргузин.', x: 400, y: 218, r: 21 },

  // Khori group (north-east & central-east)
  { slug: 'muisky', shortLabel: 'Муйский', x: 572, y: 92, r: 20 },
  { slug: 'bauntovsky', shortLabel: 'Баунтовский', x: 562, y: 166, r: 22 },
  { slug: 'eravninsky', shortLabel: 'Еравнинский', x: 538, y: 248, r: 21 },
  { slug: 'khorinsky', shortLabel: 'Хоринский', x: 472, y: 282, r: 21 },
  { slug: 'kizhinginsky', shortLabel: 'Кижингин.', x: 518, y: 326, r: 20 },
  { slug: 'zaigraevsky', shortLabel: 'Заиграев.', x: 416, y: 322, r: 19 },
  { slug: 'ulan-ude', shortLabel: 'Улан-Удэ', x: 356, y: 332, r: 23 },

  // Selenga group (south-central)
  { slug: 'ivolginsky', shortLabel: 'Иволгин.', x: 312, y: 360, r: 18 },
  { slug: 'tarbagataisky', shortLabel: 'Тарбагат.', x: 374, y: 382, r: 18 },
  { slug: 'mukhorshibirsky', shortLabel: 'Мухоршиб.', x: 440, y: 392, r: 19 },
  { slug: 'bichursky', shortLabel: 'Бичурский', x: 410, y: 444, r: 19 },
  { slug: 'selenginsky', shortLabel: 'Селенгин.', x: 320, y: 412, r: 21 },
  { slug: 'dzhidinsky', shortLabel: 'Джидинский', x: 256, y: 448, r: 20 },
  { slug: 'kyakhtinsky', shortLabel: 'Кяхтинский', x: 332, y: 468, r: 20 },

  // Aga (east)
  { slug: 'aginsky', shortLabel: 'Ага', x: 678, y: 342, r: 28 },

  // Outside Buryatia inset
  { slug: 'outside', shortLabel: 'Диаспора', x: 716, y: 458, r: 22 },
];

export interface BuryatiaMapSvgProps {
  districts: DistrictSummary[];
  selectedSlug: string | null;
  activeDialect: DialectGroupSlug | 'all';
  onSelect: (slug: string) => void;
  baikalLabel: string;
  outsideLabel: string;
}

export function BuryatiaMapSvg({
  districts,
  selectedSlug,
  activeDialect,
  onSelect,
  baikalLabel,
  outsideLabel,
}: BuryatiaMapSvgProps): ReactElement {
  const [hovered, setHovered] = useState<string | null>(null);
  const bySlug = new Map(districts.map((d) => [d.slug, d]));

  return (
    <div
      style={{
        position: 'relative',
        borderRadius: 16,
        border: '1px solid var(--border)',
        background: 'var(--surface-2)',
        overflow: 'hidden',
      }}
    >
      <svg
        viewBox="0 0 800 520"
        role="img"
        aria-label="Карта голосов Бурятии"
        style={{ width: '100%', height: 'auto', display: 'block' }}
      >
        <defs>
          <linearGradient id="baikal-water" x1="0%" y1="0%" x2="100%" y2="100%">
            <stop offset="0%" stopColor="#38BDF8" stopOpacity="0.45" />
            <stop offset="100%" stopColor="#0284C7" stopOpacity="0.55" />
          </linearGradient>
        </defs>

        {/* Stylized Buryatia + Baikal region backdrop */}
        <path
          d="M 70 330 Q 110 270 190 250 Q 270 220 350 130 Q 430 40 560 55 Q 645 75 645 190 Q 625 310 565 375 Q 470 475 340 495 Q 195 495 105 430 Z"
          fill="var(--surface)"
          stroke="var(--border)"
          strokeWidth="1.5"
        />

        {/* Ust-Orda stylized contour (west of Baikal) */}
        <ellipse
          cx="145"
          cy="245"
          rx="62"
          ry="40"
          fill="var(--surface)"
          stroke="var(--border)"
          strokeWidth="1.5"
          strokeDasharray="4 4"
        />

        {/* Aga stylized contour (east of Buryatia) */}
        <ellipse
          cx="678"
          cy="342"
          rx="58"
          ry="44"
          fill="var(--surface)"
          stroke="var(--border)"
          strokeWidth="1.5"
          strokeDasharray="4 4"
        />

        {/* Outside Buryatia inset box */}
        <rect
          x="650"
          y="420"
          width="132"
          height="78"
          rx="12"
          fill="var(--surface)"
          stroke="var(--border)"
          strokeWidth="1.2"
          strokeDasharray="3 3"
        />
        <text
          x="716"
          y="491"
          textAnchor="middle"
          fontSize="10"
          fill="var(--text-muted)"
          fontWeight="600"
        >
          {outsideLabel}
        </text>

        {/* Lake Baikal crescent */}
        <path
          d="M 225 335 C 238 282, 290 232, 336 184 C 374 142, 396 96, 412 66 C 428 74, 424 128, 388 182 C 350 240, 294 294, 248 345 C 234 352, 222 346, 225 335 Z"
          fill="url(#baikal-water)"
          stroke="#0284C7"
          strokeOpacity="0.45"
          strokeWidth="1.5"
        />
        <text
          x="308"
          y="214"
          textAnchor="middle"
          fontSize="11"
          fontWeight="700"
          fill="#0369A1"
          transform="rotate(-48 308 214)"
          style={{ pointerEvents: 'none', userSelect: 'none' }}
        >
          {baikalLabel}
        </text>

        {/* Clickable district nodes */}
        {MAP_NODES.map((node) => {
          const info = bySlug.get(node.slug);
          const dialect: DialectGroupSlug = info?.dialect_group ?? 'other';
          const palette = DIALECT_COLORS[dialect] ?? DIALECT_COLORS.other;
          const isSelected = selectedSlug === node.slug;
          const isHovered = hovered === node.slug;
          const isDimmed = activeDialect !== 'all' && dialect !== activeDialect;
          const recordings = info?.recordings_count ?? 0;
          const hasActivity = recordings > 0 || (info?.meets_speaker_threshold ?? false);

          const fillOpacity = isDimmed ? 0.16 : isSelected ? 0.95 : hasActivity ? 0.82 : 0.36;
          const radius = isSelected ? node.r + 3 : isHovered ? node.r + 2 : node.r;

          return (
            <g
              key={node.slug}
              role="button"
              tabIndex={0}
              aria-label={info ? `${info.name} (${recordings})` : node.shortLabel}
              aria-pressed={isSelected}
              onClick={() => onSelect(node.slug)}
              onKeyDown={(e) => {
                if (e.key === 'Enter' || e.key === ' ') {
                  e.preventDefault();
                  onSelect(node.slug);
                }
              }}
              onMouseEnter={() => setHovered(node.slug)}
              onMouseLeave={() => setHovered(null)}
              style={{ cursor: 'pointer', outline: 'none' }}
            >
              {isSelected && (
                <circle
                  cx={node.x}
                  cy={node.y}
                  r={radius + 5}
                  fill="none"
                  stroke={palette.active}
                  strokeWidth="2.5"
                  strokeOpacity="0.85"
                />
              )}
              <circle
                cx={node.x}
                cy={node.y}
                r={radius}
                fill={isSelected ? palette.active : palette.fill}
                fillOpacity={fillOpacity}
                stroke={isSelected || isHovered ? palette.stroke : 'var(--surface)'}
                strokeWidth={isSelected ? 2.5 : 1.5}
              />
              {recordings > 0 && !isDimmed && (
                <text
                  x={node.x}
                  y={node.y + 4}
                  textAnchor="middle"
                  fontSize="11"
                  fontWeight="800"
                  fill="#FFFFFF"
                  style={{ pointerEvents: 'none', userSelect: 'none' }}
                >
                  {recordings}
                </text>
              )}
              <text
                x={node.x}
                y={node.y + radius + 11}
                textAnchor="middle"
                fontSize="9.5"
                fontWeight={isSelected || isHovered ? '700' : '600'}
                fill="var(--text)"
                fillOpacity={isDimmed ? 0.35 : 0.92}
                style={{ pointerEvents: 'none', userSelect: 'none' }}
              >
                {node.shortLabel}
              </text>
            </g>
          );
        })}
      </svg>
    </div>
  );
}

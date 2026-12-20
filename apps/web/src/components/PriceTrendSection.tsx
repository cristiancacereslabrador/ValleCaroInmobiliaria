'use client';

import { useEffect, useState } from 'react';
import { getPriceTrend } from '../lib/api/priceTrends';
import type { MonthlyPricePoint, PriceTrendResult } from '../lib/api/priceTrends';
import { formatPrice } from '../lib/format';

interface PriceTrendSectionProps {
  propertyId: string;
}

const CHART_WIDTH = 620;
const CHART_HEIGHT = 210;
const CHART_PADDING = { top: 24, right: 24, bottom: 30, left: 24 };

function monthLabel(month: string): string {
  const [year, monthNumber] = month.split('-');
  const date = new Date(Number(year), Number(monthNumber) - 1, 1);
  return date.toLocaleDateString('es-ES', { month: 'short', year: '2-digit' });
}

function PriceTrendChart({ series }: { series: MonthlyPricePoint[] }) {
  const values = series.map((point) => point.averagePricePerM2);
  const minValue = Math.min(...values);
  const maxValue = Math.max(...values);
  const valueRange = maxValue - minValue || 1;

  const plotWidth = CHART_WIDTH - CHART_PADDING.left - CHART_PADDING.right;
  const plotHeight = CHART_HEIGHT - CHART_PADDING.top - CHART_PADDING.bottom;
  const baselineY = CHART_PADDING.top + plotHeight;

  const points = series.map((point, index) => {
    const x =
      CHART_PADDING.left +
      (series.length === 1 ? plotWidth / 2 : (index / (series.length - 1)) * plotWidth);
    const y =
      CHART_PADDING.top +
      plotHeight -
      ((point.averagePricePerM2 - minValue) / valueRange) * plotHeight;
    return { x, y, point };
  });

  const linePath = points
    .map(({ x, y }, index) => `${index === 0 ? 'M' : 'L'}${x},${y}`)
    .join(' ');
  const areaPath =
    points.length > 1
      ? `${linePath} L${points[points.length - 1].x},${baselineY} L${points[0].x},${baselineY} Z`
      : '';

  return (
    <div className="price-trend-chart-wrap">
      <svg
        viewBox={`0 0 ${CHART_WIDTH} ${CHART_HEIGHT}`}
        role="img"
        aria-label="Evolución del precio medio por metro cuadrado en la zona"
        style={{ width: '100%', height: 'auto', display: 'block' }}
      >
        <defs>
          <linearGradient id="editorialGoldArea" x1="0" y1="0" x2="0" y2="1">
            <stop offset="0%" stopColor="#beaf87" stopOpacity="0.42" />
            <stop offset="100%" stopColor="#beaf87" stopOpacity="0.02" />
          </linearGradient>
        </defs>

        {[0, 0.5, 1].map((ratio) => {
          const y = CHART_PADDING.top + plotHeight * ratio;
          return (
            <line
              key={ratio}
              x1={CHART_PADDING.left}
              y1={y}
              x2={CHART_WIDTH - CHART_PADDING.right}
              y2={y}
              stroke="rgba(17, 17, 16, 0.08)"
              strokeDasharray="4 4"
            />
          );
        })}

        {areaPath && <path d={areaPath} fill="url(#editorialGoldArea)" />}
        <path
          d={linePath}
          fill="none"
          stroke="var(--color-accent, #7a6845)"
          strokeWidth={2.5}
          strokeLinecap="round"
          strokeLinejoin="round"
        />

        {points.map(({ x, y, point }) => (
          <g key={point.month}>
            <circle
              cx={x}
              cy={y}
              r={4.5}
              fill="#ffffff"
              stroke="var(--color-obsidian, #111110)"
              strokeWidth={2}
            />
            <text
              x={x}
              y={y - 10}
              fontSize={10}
              fontWeight={600}
              textAnchor="middle"
              fill="#5c5850"
            >
              {formatPrice(point.averagePricePerM2)}
            </text>
            <text
              x={x}
              y={CHART_HEIGHT - 8}
              fontSize={10.5}
              textAnchor="middle"
              fill="#5c5850"
            >
              {monthLabel(point.month)}
            </text>
          </g>
        ))}
      </svg>
    </div>
  );
}

export function PriceTrendSection({ propertyId }: PriceTrendSectionProps) {
  const [result, setResult] = useState<PriceTrendResult | null>(null);
  const [isLoading, setIsLoading] = useState(true);

  useEffect(() => {
    let cancelled = false;
    setIsLoading(true);

    getPriceTrend(propertyId)
      .then((data) => {
        if (!cancelled) setResult(data);
      })
      .catch(() => {
        if (!cancelled) setResult({ available: false, reason: 'insufficient-data' });
      })
      .finally(() => {
        if (!cancelled) setIsLoading(false);
      });

    return () => {
      cancelled = true;
    };
  }, [propertyId]);

  let deltaPct: number | null = null;
  if (result?.available && result.series.length >= 2) {
    const first = result.series[0].averagePricePerM2;
    const last = result.series[result.series.length - 1].averagePricePerM2;
    if (first > 0) {
      deltaPct = ((last - first) / first) * 100;
    }
  }

  return (
    <div className="section">
      <div className="price-trend-head">
        <h2>Evolución de precio en la zona</h2>
        {deltaPct !== null && (
          <span className={`price-trend-delta${deltaPct >= 0 ? ' is-up' : ''}`}>
            {deltaPct >= 0 ? '+' : ''}
            {deltaPct.toFixed(1)}% período
          </span>
        )}
      </div>

      {isLoading && <div className="skeleton" style={{ height: '180px' }} />}

      {!isLoading && result?.available && (
        <>
          <PriceTrendChart series={result.series} />
          <dl className="spec-grid">
            {result.series.map((point) => (
              <div className="spec-item" key={point.month}>
                <dt>{monthLabel(point.month)}</dt>
                <dd className="price-trend-value">{formatPrice(point.averagePricePerM2)}/m²</dd>
              </div>
            ))}
          </dl>
        </>
      )}

      {!isLoading && result && !result.available && (
        <p className="soft-empty-notice">
          {result.reason === 'no-zone'
            ? 'Esta propiedad no tiene ciudad y zona postal registradas para calcular la tendencia de su zona.'
            : 'Todavía no hay suficientes registros mensuales para graficar una tendencia fiable en esta zona.'}
        </p>
      )}
    </div>
  );
}

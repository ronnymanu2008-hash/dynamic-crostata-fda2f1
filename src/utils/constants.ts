import type { Importance } from '../types';

export const CATEGORY_COLORS = [
  { hex: '#6366f1', label: 'Study' },
  { hex: '#0ea5e9', label: 'Work' },
  { hex: '#ec4899', label: 'Personal' },
  { hex: '#14b8a6', label: 'Health' },
  { hex: '#f59e0b', label: 'Finance' },
  { hex: '#64748b', label: 'Other' },
];
export const DEFAULT_COLOR = CATEGORY_COLORS[0].hex;

export const IMPORTANCE: Record<Importance, { label: string; rank: number; badge: string }> = {
  low: { label: 'Low', rank: 0, badge: 'bg-slate-100 text-slate-600' },
  medium: { label: 'Medium', rank: 1, badge: 'bg-blue-100 text-blue-700' },
  high: { label: 'High', rank: 2, badge: 'bg-orange-100 text-orange-700' },
  critical: { label: 'Critical', rank: 3, badge: 'bg-red-100 text-red-700' },
};

export const IMPORTANCE_ORDER: Importance[] = ['low', 'medium', 'high', 'critical'];

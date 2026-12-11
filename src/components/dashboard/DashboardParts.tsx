import React from 'react';

interface CardProps {
  title: string;
  subtitle?: string;
  children: React.ReactNode;
}

export const Card: React.FC<CardProps> = ({ title, subtitle, children }) => (
  <section className="overflow-hidden rounded-xl border border-slate-200 bg-white">
    <header className="flex items-start justify-between gap-3 border-b border-slate-100 p-4">
      <h3 className="text-sm font-bold text-slate-900">{title}</h3>
      {subtitle && <span className="text-xs text-slate-500">{subtitle}</span>}
    </header>
    <div className="p-4">{children}</div>
  </section>
);

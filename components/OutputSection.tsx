'use client'

import { useEffect, useRef, useState } from 'react'

const COLOR_MAP = {
  violet:  { border: 'border-violet-400', bg: 'bg-violet-50',  badge: 'bg-violet-100 text-violet-600', bar: 'bg-violet-400' },
  blue:    { border: 'border-blue-400',   bg: 'bg-blue-50',    badge: 'bg-blue-100 text-blue-600',     bar: 'bg-blue-400' },
  orange:  { border: 'border-orange-400', bg: 'bg-orange-50',  badge: 'bg-orange-100 text-orange-600', bar: 'bg-orange-400' },
  emerald: { border: 'border-emerald-400',bg: 'bg-emerald-50', badge: 'bg-emerald-100 text-emerald-600',bar: 'bg-emerald-400' },
}

interface Props {
  title: string
  icon: string
  content: string
  color: keyof typeof COLOR_MAP
  revealDelay?: number
  wordCount?: number
}

export default function OutputSection({ title, icon, content, color, revealDelay = 0, wordCount }: Props) {
  const [copied, setCopied] = useState(false)
  const [flashing, setFlashing] = useState(false)
  const cardRef = useRef<HTMLDivElement>(null)
  const c = COLOR_MAP[color]

  async function copy() {
    await navigator.clipboard.writeText(content)
    setCopied(true)
    setFlashing(true)
    setTimeout(() => setCopied(false), 2000)
    setTimeout(() => setFlashing(false), 600)
  }

  const wordPct   = wordCount ? Math.min((wordCount / 150) * 100, 100) : 0
  const barColor  = wordCount
    ? wordCount > 150 ? 'bg-red-400'
    : wordCount > 130 ? 'bg-yellow-400'
    : c.bar
    : c.bar

  return (
    <div
      ref={cardRef}
      className={`animate-slide-up rounded-2xl overflow-hidden border border-gray-100 shadow-sm bg-white ${flashing ? 'copy-flash' : ''}`}
      style={{ animationDelay: `${revealDelay}ms`, animationFillMode: 'both' }}
    >
      {/* colored top bar */}
      <div className={`h-1 w-full ${c.bar}`} />

      {/* header */}
      <div className={`flex items-center justify-between px-5 py-3 ${c.bg}`}>
        <div className="flex items-center gap-2">
          <span className="text-base">{icon}</span>
          <span className="text-sm font-bold text-gray-800">{title}</span>
          {wordCount !== undefined && (
            <span className={`text-xs font-semibold px-2 py-0.5 rounded-full ${wordCount > 150 ? 'bg-red-100 text-red-600' : c.badge}`}>
              {wordCount} / 150 words
            </span>
          )}
        </div>
        <button
          onClick={copy}
          className={`text-xs font-semibold px-3 py-1.5 rounded-full transition-all duration-200 active:scale-90 ${
            copied
              ? 'bg-emerald-100 text-emerald-600 scale-105'
              : 'bg-white text-gray-500 hover:bg-gray-100 hover:scale-105 shadow-sm'
          }`}
        >
          {copied ? '✓ Copied!' : 'Copy'}
        </button>
      </div>

      {/* word count bar (script only) */}
      {wordCount !== undefined && (
        <div className="px-5 pt-3 pb-0">
          <div className="h-1.5 bg-gray-100 rounded-full overflow-hidden">
            <div
              className={`h-full rounded-full transition-all duration-1000 ${barColor}`}
              style={{ width: `${wordPct}%`, animation: 'progressFill 1s ease-out' }}
            />
          </div>
        </div>
      )}

      {/* content */}
      <div className="px-5 py-4">
        <p className="text-sm text-gray-700 whitespace-pre-wrap leading-relaxed">
          {content}
        </p>
      </div>
    </div>
  )
}

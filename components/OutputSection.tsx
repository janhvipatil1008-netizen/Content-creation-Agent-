'use client'

import { useState } from 'react'

interface Props {
  title: string
  content: string
  wordCount?: number
}

export default function OutputSection({ title, content, wordCount }: Props) {
  const [copied, setCopied] = useState(false)

  async function copy() {
    await navigator.clipboard.writeText(content)
    setCopied(true)
    setTimeout(() => setCopied(false), 2000)
  }

  return (
    <div className="border border-stone-100 rounded-2xl overflow-hidden">
      <div className="flex items-center justify-between px-5 py-3 bg-stone-50 border-b border-stone-100">
        <div className="flex items-center gap-3">
          <span className="text-xs font-semibold uppercase tracking-widest text-stone-500">
            {title}
          </span>
          {wordCount !== undefined && (
            <span className={`text-xs ${wordCount > 150 ? 'text-red-400' : 'text-stone-400'}`}>
              {wordCount} words{wordCount > 150 ? ' — over limit' : ''}
            </span>
          )}
        </div>
        <button
          onClick={copy}
          className="text-xs text-stone-400 hover:text-stone-700 transition-colors"
        >
          {copied ? 'Copied ✓' : 'Copy'}
        </button>
      </div>
      <div className="px-5 py-4">
        <p className="text-sm text-stone-700 whitespace-pre-wrap leading-relaxed">
          {content}
        </p>
      </div>
    </div>
  )
}

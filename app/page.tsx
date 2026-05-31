'use client'

import { useState } from 'react'
import OutputSection from '@/components/OutputSection'

interface ContentPackage {
  script: string
  videoDirection: string
  cards: string
  caption: string
  voiceCheck: string
}

function countWords(text: string): number {
  return text.trim().split(/\s+/).filter(Boolean).length
}

function parseOutput(text: string): ContentPackage | null {
  const scriptMatch = text.match(/###\s*1\.\s*SCRIPT\s*\n+([\s\S]*?)(?=\n+###\s*2\.|$)/)
  const videoMatch = text.match(/###\s*2\.\s*VIDEO DIRECTION\s*\n+([\s\S]*?)(?=\n+###\s*3\.|$)/)
  const cardsMatch = text.match(/###\s*3\.\s*ON-SCREEN CARDS\s*\n+([\s\S]*?)(?=\n+###\s*4\.|$)/)
  const captionMatch = text.match(/###\s*4\.\s*CAPTION[^#\n]*\n+([\s\S]*?)(?=\n+VOICE CHECK:|$)/)
  const voiceMatch = text.match(/VOICE CHECK:.*/)

  if (!scriptMatch) return null

  return {
    script: scriptMatch[1].trim(),
    videoDirection: videoMatch?.[1].trim() ?? '',
    cards: cardsMatch?.[1].trim() ?? '',
    caption: captionMatch?.[1].trim() ?? '',
    voiceCheck: voiceMatch?.[0] ?? '',
  }
}

export default function Home() {
  const [topic, setTopic] = useState('')
  const [streamText, setStreamText] = useState('')
  const [parsed, setParsed] = useState<ContentPackage | null>(null)
  const [isGenerating, setIsGenerating] = useState(false)
  const [error, setError] = useState('')

  async function handleGenerate() {
    if (!topic.trim() || isGenerating) return

    setIsGenerating(true)
    setStreamText('')
    setParsed(null)
    setError('')

    try {
      const res = await fetch('/api/generate', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ topic }),
      })

      if (!res.ok) throw new Error('Generation failed')

      const reader = res.body!.getReader()
      const decoder = new TextDecoder()
      let fullText = ''

      while (true) {
        const { done, value } = await reader.read()
        if (done) break
        const chunk = decoder.decode(value, { stream: true })
        fullText += chunk
        setStreamText(fullText)
      }

      const result = parseOutput(fullText)
      if (result) {
        setParsed(result)
      } else {
        setParsed({
          script: fullText,
          videoDirection: '',
          cards: '',
          caption: '',
          voiceCheck: '',
        })
      }
    } catch {
      setError('Something went wrong. Check that your API key is set and try again.')
    } finally {
      setIsGenerating(false)
    }
  }

  function handleKeyDown(e: React.KeyboardEvent<HTMLTextAreaElement>) {
    if ((e.metaKey || e.ctrlKey) && e.key === 'Enter') {
      handleGenerate()
    }
  }

  const scriptWordCount = parsed ? countWords(parsed.script) : 0

  return (
    <main className="min-h-screen bg-white">
      <div className="max-w-2xl mx-auto px-6 py-16">

        <header className="mb-12">
          <h1 className="text-3xl font-light tracking-tight text-stone-900">
            Sounds Like Me
          </h1>
          <p className="mt-2 text-stone-400 text-sm">
            Paste a topic. Get a ready-to-shoot content package for Shorts & Reels.
          </p>
        </header>

        <div className="space-y-3">
          <textarea
            value={topic}
            onChange={(e) => setTopic(e.target.value)}
            onKeyDown={handleKeyDown}
            placeholder="What's your topic? e.g. 'I tried using Claude Projects for a week — here's what actually changed'"
            rows={3}
            className="w-full px-4 py-3 text-stone-900 text-sm bg-stone-50 border border-stone-200 rounded-2xl resize-none focus:outline-none focus:ring-2 focus:ring-stone-300 placeholder:text-stone-400 transition-shadow"
            disabled={isGenerating}
          />
          <button
            onClick={handleGenerate}
            disabled={!topic.trim() || isGenerating}
            className="w-full py-3 bg-stone-900 text-white text-sm font-medium rounded-2xl hover:bg-stone-800 disabled:opacity-40 disabled:cursor-not-allowed transition-colors"
          >
            {isGenerating ? 'Writing your package...' : 'Generate Content Package'}
          </button>
          <p className="text-center text-xs text-stone-400">⌘ + Enter to generate</p>
        </div>

        {error && (
          <div className="mt-6 px-4 py-3 bg-red-50 border border-red-100 rounded-2xl">
            <p className="text-sm text-red-600">{error}</p>
          </div>
        )}

        {isGenerating && !parsed && (
          <div className="mt-10">
            <div className="flex items-center gap-2 mb-4">
              <span className="text-xs uppercase tracking-widest text-stone-400">Writing</span>
              <span className="flex gap-1">
                <span className="w-1 h-1 bg-stone-300 rounded-full animate-bounce [animation-delay:0ms]" />
                <span className="w-1 h-1 bg-stone-300 rounded-full animate-bounce [animation-delay:150ms]" />
                <span className="w-1 h-1 bg-stone-300 rounded-full animate-bounce [animation-delay:300ms]" />
              </span>
            </div>
            <pre className="text-xs text-stone-400 whitespace-pre-wrap font-mono leading-relaxed">
              {streamText}
            </pre>
          </div>
        )}

        {parsed && (
          <div className="mt-10 space-y-4">
            <div className="flex items-center gap-3 pb-2 border-b border-stone-100">
              <span className="text-xs uppercase tracking-widest text-stone-400">Your package</span>
              <button
                onClick={() => {
                  setParsed(null)
                  setStreamText('')
                  setTopic('')
                }}
                className="ml-auto text-xs text-stone-400 hover:text-stone-600 transition-colors"
              >
                Start over
              </button>
            </div>

            <OutputSection title="Script" content={parsed.script} wordCount={scriptWordCount} />
            <OutputSection title="Video Direction" content={parsed.videoDirection} />
            <OutputSection title="On-Screen Cards" content={parsed.cards} />
            <OutputSection title="Caption + Hashtags" content={parsed.caption} />

            {parsed.voiceCheck && (
              <p className="text-xs text-stone-400 italic pt-2 border-t border-stone-100">
                {parsed.voiceCheck}
              </p>
            )}
          </div>
        )}

      </div>
    </main>
  )
}

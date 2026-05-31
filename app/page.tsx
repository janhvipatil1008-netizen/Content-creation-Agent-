'use client'

import { useEffect, useRef, useState } from 'react'
import confetti from 'canvas-confetti'
import OutputSection from '@/components/OutputSection'
import ProgressStepper from '@/components/ProgressStepper'

interface ContentPackage {
  script: string
  videoDirection: string
  cards: string
  caption: string
  voiceCheck: string
}

interface Stats {
  packagesTotal: number
  streakDays: number
  lastGeneratedDate: string
}

function countWords(text: string): number {
  return text.trim().split(/\s+/).filter(Boolean).length
}

function parseOutput(text: string): ContentPackage | null {
  const scriptMatch  = text.match(/###\s*1\.\s*SCRIPT\s*\n+([\s\S]*?)(?=\n+###\s*2\.|$)/)
  const videoMatch   = text.match(/###\s*2\.\s*VIDEO DIRECTION\s*\n+([\s\S]*?)(?=\n+###\s*3\.|$)/)
  const cardsMatch   = text.match(/###\s*3\.\s*ON-SCREEN CARDS\s*\n+([\s\S]*?)(?=\n+###\s*4\.|$)/)
  const captionMatch = text.match(/###\s*4\.\s*CAPTION[^#\n]*\n+([\s\S]*?)(?=\n+VOICE CHECK:|$)/)
  const voiceMatch   = text.match(/VOICE CHECK:.*/)
  if (!scriptMatch) return null
  return {
    script:         scriptMatch[1].trim(),
    videoDirection: videoMatch?.[1].trim() ?? '',
    cards:          cardsMatch?.[1].trim() ?? '',
    caption:        captionMatch?.[1].trim() ?? '',
    voiceCheck:     voiceMatch?.[0] ?? '',
  }
}

function getActiveStep(text: string): number {
  if (text.match(/###\s*4\.\s*CAPTION/)) return 4
  if (text.match(/###\s*3\.\s*ON-SCREEN/)) return 3
  if (text.match(/###\s*2\.\s*VIDEO/)) return 2
  if (text.match(/###\s*1\.\s*SCRIPT/)) return 1
  if (text.length > 0) return 1
  return 0
}

function loadStats(): Stats {
  if (typeof window === 'undefined') return { packagesTotal: 0, streakDays: 0, lastGeneratedDate: '' }
  try {
    return JSON.parse(localStorage.getItem('slm-stats') || 'null') ?? { packagesTotal: 0, streakDays: 0, lastGeneratedDate: '' }
  } catch {
    return { packagesTotal: 0, streakDays: 0, lastGeneratedDate: '' }
  }
}

function saveStats(stats: Stats) {
  localStorage.setItem('slm-stats', JSON.stringify(stats))
}

function updateStats(prev: Stats): Stats {
  const today = new Date().toISOString().slice(0, 10)
  const yesterday = new Date(Date.now() - 86400000).toISOString().slice(0, 10)
  let { streakDays, lastGeneratedDate, packagesTotal } = prev
  if (lastGeneratedDate === today) {
    // already counted today — just increment total
  } else if (lastGeneratedDate === yesterday) {
    streakDays += 1
  } else {
    streakDays = 1
  }
  return { packagesTotal: packagesTotal + 1, streakDays, lastGeneratedDate: today }
}

export default function Home() {
  const [topic, setTopic]           = useState('')
  const [streamText, setStreamText] = useState('')
  const [parsed, setParsed]         = useState<ContentPackage | null>(null)
  const [isGenerating, setIsGenerating] = useState(false)
  const [error, setError]           = useState('')
  const [stats, setStats]           = useState<Stats>({ packagesTotal: 0, streakDays: 0, lastGeneratedDate: '' })
  const btnRef = useRef<HTMLButtonElement>(null)

  useEffect(() => { setStats(loadStats()) }, [])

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

      const reader  = res.body!.getReader()
      const decoder = new TextDecoder()
      let fullText  = ''

      while (true) {
        const { done, value } = await reader.read()
        if (done) break
        fullText += decoder.decode(value, { stream: true })
        setStreamText(fullText)
      }

      const result = parseOutput(fullText)
      setParsed(result ?? { script: fullText, videoDirection: '', cards: '', caption: '', voiceCheck: '' })

      // gamification: update stats + confetti
      const newStats = updateStats(loadStats())
      setStats(newStats)
      saveStats(newStats)
      fireConfetti()
    } catch {
      setError('Something went wrong. Check your API key and try again.')
    } finally {
      setIsGenerating(false)
    }
  }

  function fireConfetti() {
    confetti({ particleCount: 120, spread: 80, origin: { y: 0.55 }, colors: ['#f43f5e', '#fb923c', '#8b5cf6', '#3b82f6', '#10b981'] })
    setTimeout(() => confetti({ particleCount: 60, spread: 55, origin: { y: 0.5, x: 0.2 }, colors: ['#f43f5e', '#fb923c'] }), 250)
    setTimeout(() => confetti({ particleCount: 60, spread: 55, origin: { y: 0.5, x: 0.8 }, colors: ['#8b5cf6', '#10b981'] }), 400)
  }

  function handleKeyDown(e: React.KeyboardEvent<HTMLTextAreaElement>) {
    if ((e.metaKey || e.ctrlKey) && e.key === 'Enter') handleGenerate()
  }

  async function copyAll() {
    if (!parsed) return
    const all = [
      `SCRIPT\n${parsed.script}`,
      `VIDEO DIRECTION\n${parsed.videoDirection}`,
      `ON-SCREEN CARDS\n${parsed.cards}`,
      `CAPTION + HASHTAGS\n${parsed.caption}`,
    ].join('\n\n---\n\n')
    await navigator.clipboard.writeText(all)
  }

  const activeStep     = isGenerating ? getActiveStep(streamText) : 0
  const scriptWordCount = parsed ? countWords(parsed.script) : 0

  return (
    <main className="min-h-screen bg-[#fafafa]">
      {/* gradient top strip */}
      <div className="h-1 w-full bg-gradient-to-r from-rose-500 via-orange-400 to-violet-500" />

      <div className="max-w-2xl mx-auto px-5 py-12">

        {/* ── HEADER ── */}
        <header className="mb-10">
          <div className="flex items-start justify-between flex-wrap gap-3">
            <div>
              <h1 className="text-3xl font-extrabold tracking-tight text-gray-900">
                ✨ Sounds Like Me
              </h1>
              <p className="mt-1 text-gray-500 text-sm">
                Paste a topic. Get a ready-to-shoot Shorts & Reels package.
              </p>
            </div>
            {/* stats pills */}
            <div className="flex gap-2 flex-wrap">
              <span className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-full text-xs font-bold bg-gradient-to-r from-rose-100 to-orange-100 text-rose-600 shadow-sm">
                🏆 {stats.packagesTotal} package{stats.packagesTotal !== 1 ? 's' : ''}
              </span>
              <span className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-full text-xs font-bold bg-orange-50 text-orange-500 shadow-sm">
                🔥 {stats.streakDays} day streak
              </span>
            </div>
          </div>
        </header>

        {/* ── INPUT CARD ── */}
        <div className="bg-white rounded-3xl shadow-sm border border-gray-100 p-5 space-y-3">
          <textarea
            value={topic}
            onChange={(e) => setTopic(e.target.value)}
            onKeyDown={handleKeyDown}
            placeholder="What's your topic? e.g. 'I tried Claude Projects for a week — here's what actually changed'"
            rows={3}
            disabled={isGenerating}
            className="w-full px-4 py-3 text-gray-900 text-sm bg-gray-50 border-2 border-transparent rounded-2xl resize-none focus:outline-none focus:border-rose-300 focus:bg-white placeholder:text-gray-400 transition-all"
          />
          <button
            ref={btnRef}
            onClick={handleGenerate}
            disabled={!topic.trim() || isGenerating}
            className={`
              relative w-full py-3.5 rounded-2xl text-white text-sm font-bold tracking-wide
              transition-all duration-200 active:scale-95 overflow-hidden
              disabled:opacity-50 disabled:cursor-not-allowed disabled:animate-none
              ${isGenerating ? 'pulse-ring' : 'hover:scale-[1.02] hover:shadow-lg'}
              ${!topic.trim() || isGenerating ? 'bg-gray-300' : 'shimmer-btn shadow-md'}
            `}
          >
            {isGenerating ? (
              <span className="flex items-center justify-center gap-2">
                <span className="w-4 h-4 border-2 border-white border-t-transparent rounded-full animate-spin" />
                Writing your package...
              </span>
            ) : (
              '🚀 Generate Content Package'
            )}
          </button>
          <p className="text-center text-xs text-gray-400">⌘ + Enter to generate</p>
        </div>

        {/* ── ERROR ── */}
        {error && (
          <div className="mt-5 px-4 py-3 bg-red-50 border border-red-200 rounded-2xl">
            <p className="text-sm text-red-600">⚠️ {error}</p>
          </div>
        )}

        {/* ── LOADING: progress stepper ── */}
        {isGenerating && (
          <div className="mt-6 bg-white rounded-3xl border border-gray-100 shadow-sm p-6">
            <ProgressStepper activeStep={activeStep} />
          </div>
        )}

        {/* ── OUTPUT ── */}
        {parsed && !isGenerating && (
          <div className="mt-8 space-y-4">

            {/* achievement banner */}
            <div className="animate-bounce-in flex items-center justify-between bg-gradient-to-r from-rose-50 to-orange-50 border border-rose-200 rounded-2xl px-5 py-3">
              <div>
                <p className="font-bold text-rose-600 text-sm">🎉 Package Complete!</p>
                <p className="text-xs text-gray-500 mt-0.5">Review each section below, then approve voice match.</p>
              </div>
              <div className="flex gap-2">
                <button
                  onClick={copyAll}
                  className="text-xs font-bold px-3 py-2 bg-white border border-rose-200 text-rose-500 rounded-xl hover:bg-rose-50 transition-colors shadow-sm"
                >
                  Copy All
                </button>
                <button
                  onClick={() => { setParsed(null); setStreamText(''); setTopic('') }}
                  className="text-xs font-bold px-3 py-2 bg-white border border-gray-200 text-gray-500 rounded-xl hover:bg-gray-50 transition-colors shadow-sm"
                >
                  New Topic
                </button>
              </div>
            </div>

            <OutputSection
              title="Script"
              icon="🎬"
              content={parsed.script}
              color="violet"
              revealDelay={0}
              wordCount={scriptWordCount}
            />
            <OutputSection
              title="Video Direction"
              icon="🎥"
              content={parsed.videoDirection}
              color="blue"
              revealDelay={100}
            />
            <OutputSection
              title="On-Screen Cards"
              icon="🃏"
              content={parsed.cards}
              color="orange"
              revealDelay={200}
            />
            <OutputSection
              title="Caption + Hashtags"
              icon="✍️"
              content={parsed.caption}
              color="emerald"
              revealDelay={300}
            />

            {parsed.voiceCheck && (
              <p className="text-xs text-gray-400 italic px-1 animate-slide-up delay-400">
                {parsed.voiceCheck}
              </p>
            )}
          </div>
        )}

      </div>
    </main>
  )
}

'use client'

const STEPS = [
  { label: 'Script',    icon: '🎬' },
  { label: 'Video',     icon: '🎥' },
  { label: 'Cards',     icon: '🃏' },
  { label: 'Caption',   icon: '✍️' },
]

interface Props {
  activeStep: number  // 0 = not started, 1-4 = which step is live, 5 = all done
}

export default function ProgressStepper({ activeStep }: Props) {
  return (
    <div className="mt-8">
      <p className="text-xs font-semibold uppercase tracking-widest text-rose-400 mb-5">
        Crafting your package...
      </p>
      <div className="flex items-start gap-0">
        {STEPS.map((step, i) => {
          const stepNum = i + 1
          const done = activeStep > stepNum
          const active = activeStep === stepNum
          const pending = activeStep < stepNum

          return (
            <div key={step.label} className="flex-1 flex flex-col items-center">
              <div className="flex items-center w-full">
                {/* connector left */}
                <div className={`flex-1 h-0.5 transition-all duration-500 ${i === 0 ? 'invisible' : done || active ? 'bg-gradient-to-r from-rose-400 to-orange-400' : 'bg-gray-200'}`} />
                {/* circle */}
                <div className={`
                  w-9 h-9 rounded-full flex items-center justify-center text-sm font-bold transition-all duration-500 flex-shrink-0
                  ${done  ? 'bg-gradient-to-br from-rose-500 to-orange-400 text-white shadow-md' : ''}
                  ${active ? 'bg-white border-2 border-rose-400 text-rose-500 shadow-lg pulse-ring scale-110' : ''}
                  ${pending ? 'bg-white border-2 border-gray-200 text-gray-300' : ''}
                `}>
                  {done ? '✓' : step.icon}
                </div>
                {/* connector right */}
                <div className={`flex-1 h-0.5 transition-all duration-500 ${i === STEPS.length - 1 ? 'invisible' : done ? 'bg-gradient-to-r from-rose-400 to-orange-400' : 'bg-gray-200'}`} />
              </div>
              <span className={`mt-2 text-xs font-medium transition-colors duration-300 ${active ? 'text-rose-500' : done ? 'text-orange-400' : 'text-gray-300'}`}>
                {step.label}
              </span>
            </div>
          )
        })}
      </div>
    </div>
  )
}

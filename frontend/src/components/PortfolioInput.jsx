import { useState } from 'react'

const DEFAULT_PORTFOLIO = JSON.stringify(
  [
    { ticker: 'AAPL', weight: 0.25 },
    { ticker: 'GOOG', weight: 0.20 },
    { ticker: 'MSFT', weight: 0.20 },
    { ticker: 'JPM',  weight: 0.20 },
    { ticker: 'GS',   weight: 0.15 },
  ],
  null,
  2
)

export default function PortfolioInput({ onSubmit, loading }) {
  const [raw, setRaw]           = useState(DEFAULT_PORTFOLIO)
  const [error, setError]       = useState(null)
  const [scenario, setScenario] = useState('2008_crash')
  const [useQuantum, setUseQuantum] = useState(true)

  const SCENARIOS = [
    { id: '2008_crash',  label: '2008 Financial Crisis' },
    { id: 'covid_crash', label: 'COVID-19 Crash' },
    { id: 'rate_hike',   label: 'Fed Rate Hike Cycle' },
    { id: 'dot_com',     label: 'Dot-com Bust' },
  ]

  function handleSubmit() {
    setError(null)
    let parsed
    try {
      parsed = JSON.parse(raw)
      if (!Array.isArray(parsed)) throw new Error('Must be a JSON array')
      if (parsed.some(x => typeof x.ticker !== 'string' || typeof x.weight !== 'number'))
        throw new Error('Each item needs { ticker: string, weight: number }')
      const total = parsed.reduce((s, x) => s + x.weight, 0)
      if (Math.abs(total - 1) > 0.01) throw new Error(`Weights must sum to 1 (got ${total.toFixed(3)})`)
    } catch (e) {
      setError(e.message)
      return
    }
    onSubmit({ portfolio: parsed, scenario, useQuantum })
  }

  return (
    <div className="glass-card p-6 space-y-5">
      <div className="flex items-center gap-3">
        <div className="w-2 h-2 rounded-full bg-quantum-500 animate-pulse" />
        <h2 className="text-lg font-semibold text-white">Portfolio Configuration</h2>
      </div>

      {/* JSON editor */}
      <div>
        <label className="block text-xs font-medium text-gray-400 mb-2">
          Portfolio JSON <span className="text-quantum-400">(ticker + weight)</span>
        </label>
        <textarea
          id="portfolio-json-input"
          rows={9}
          value={raw}
          onChange={e => setRaw(e.target.value)}
          spellCheck={false}
          className="w-full bg-[#0d1117] border border-[rgba(92,124,250,0.2)] rounded-xl p-4
                     font-mono text-sm text-emerald-300 focus:outline-none
                     focus:border-quantum-500 focus:ring-1 focus:ring-quantum-500/30
                     resize-none transition-colors"
        />
        {error && (
          <p className="mt-2 text-red-400 text-xs flex items-center gap-1">
            <span>⚠</span> {error}
          </p>
        )}
      </div>

      {/* Stress scenario */}
      <div>
        <label className="block text-xs font-medium text-gray-400 mb-2">Stress-Test Scenario</label>
        <div className="grid grid-cols-2 gap-2">
          {SCENARIOS.map(s => (
            <button
              key={s.id}
              id={`scenario-${s.id}`}
              onClick={() => setScenario(s.id)}
              className={`text-left px-3 py-2 rounded-lg text-xs font-medium border transition-all
                ${scenario === s.id
                  ? 'bg-quantum-600/20 border-quantum-500/50 text-quantum-300'
                  : 'bg-[#161b27] border-transparent text-gray-400 hover:border-quantum-500/30 hover:text-gray-200'}`}
            >
              {s.label}
            </button>
          ))}
        </div>
      </div>

      {/* Quantum toggle */}
      <label className="flex items-center gap-3 cursor-pointer select-none">
        <div className="relative">
          <input
            id="quantum-toggle"
            type="checkbox"
            className="sr-only"
            checked={useQuantum}
            onChange={e => setUseQuantum(e.target.checked)}
          />
          <div className={`w-10 h-5 rounded-full transition-colors ${useQuantum ? 'bg-quantum-600' : 'bg-gray-700'}`} />
          <div className={`absolute top-0.5 left-0.5 w-4 h-4 rounded-full bg-white transition-transform
            ${useQuantum ? 'translate-x-5' : 'translate-x-0'}`} />
        </div>
        <span className="text-sm text-gray-300">
          Use Quantum Engine
          {useQuantum && <span className="ml-2 badge badge-quantum">QAE enabled</span>}
        </span>
      </label>

      <button
        id="run-analysis-btn"
        onClick={handleSubmit}
        disabled={loading}
        className="btn-quantum w-full flex items-center justify-center gap-2 py-3"
      >
        {loading ? (
          <>
            <span className="spinner" />
            <span>Analysing…</span>
          </>
        ) : (
          <>
            <svg className="w-4 h-4" fill="none" viewBox="0 0 24 24" stroke="currentColor">
              <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2}
                d="M13 10V3L4 14h7v7l9-11h-7z" />
            </svg>
            Run Quantum Risk Analysis
          </>
        )}
      </button>
    </div>
  )
}

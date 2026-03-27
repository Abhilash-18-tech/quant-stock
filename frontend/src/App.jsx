import { useState, useCallback } from 'react'
import PortfolioInput from './components/PortfolioInput'
import VaRGauge from './components/VaRGauge'
import RiskHeatmap from './components/RiskHeatmap'
import RebalanceTable from './components/RebalanceTable'
import StressPanel from './components/StressPanel'
import { fetchVaR, fetchStressTest, fetchRebalance } from './api/client'

// Build a correlation matrix from portfolio (simplified demo: random correlated)
function buildCorrelationMatrix(n) {
  const mat = Array.from({ length: n }, (_, i) =>
    Array.from({ length: n }, (_, j) => {
      if (i === j) return 1
      const seed = (i * 7 + j * 13) % 17
      return parseFloat((0.2 + (seed / 17) * 0.5).toFixed(3))
    })
  )
  // Symmetrize
  for (let i = 0; i < n; i++)
    for (let j = 0; j < n; j++)
      mat[j][i] = mat[i][j]
  return mat
}

export default function App() {
  const [tab, setTab]                 = useState('risk')
  const [loading, setLoading]         = useState({ var: false, stress: false, rebalance: false })
  const [varData, setVarData]         = useState(null)
  const [stressData, setStressData]   = useState(null)
  const [rebalData, setRebalData]     = useState(null)
  const [portfolio, setPortfolio]     = useState(null)
  const [correlMatrix, setCorrelMatrix] = useState(null)
  const [error, setError]             = useState(null)

  const handleSubmit = useCallback(async ({ portfolio: pf, scenario, useQuantum }) => {
    setPortfolio(pf)
    setError(null)

    const assets  = pf.map(x => x.ticker)
    const weights = pf.map(x => x.weight)

    // Build correlation matrix for heatmap
    setCorrelMatrix(buildCorrelationMatrix(assets.length))

    // 1. VaR
    setLoading(l => ({ ...l, var: true }))
    try {
      const vr = await fetchVaR({ assets, weights, confidence: 0.95, lookback_days: 252, use_quantum: useQuantum })
      setVarData(vr)
    } catch (e) {
      setError(`VaR error: ${e.message}`)
    } finally {
      setLoading(l => ({ ...l, var: false }))
    }

    // 2. Stress test
    setLoading(l => ({ ...l, stress: true }))
    try {
      const st = await fetchStressTest({ assets, weights, scenario })
      setStressData(st)
    } catch (e) {
      setError(err => err ?? `Stress test error: ${e.message}`)
    } finally {
      setLoading(l => ({ ...l, stress: false }))
    }

    // 3. Rebalance
    setLoading(l => ({ ...l, rebalance: true }))
    try {
      const rb = await fetchRebalance({ assets, current_weights: weights, risk_aversion: 0.5 })
      setRebalData(rb)
    } catch (e) {
      setError(err => err ?? `Rebalance error: ${e.message}`)
    } finally {
      setLoading(l => ({ ...l, rebalance: false }))
    }
  }, [])

  const anyLoading = Object.values(loading).some(Boolean)
  const assets = portfolio?.map(x => x.ticker) ?? []
  const weights = portfolio?.map(x => x.weight) ?? []

  const TABS = [
    { id: 'risk',      label: '⚛ Risk & VaR' },
    { id: 'stress',    label: '💥 Stress Test' },
    { id: 'rebalance', label: '⚖ Rebalance' },
  ]

  return (
    <div className="min-h-screen bg-[#060810] text-white">
      {/* ── Header ──────────────────────────────────────────────── */}
      <header className="border-b border-[rgba(92,124,250,0.12)] bg-[#0d1117]/80 backdrop-blur sticky top-0 z-40">
        <div className="max-w-7xl mx-auto px-6 h-16 flex items-center justify-between">
          <div className="flex items-center gap-3">
            <div className="w-8 h-8 rounded-lg bg-gradient-to-br from-quantum-500 to-purple-600 flex items-center justify-center text-sm font-bold">
              ⚛
            </div>
            <div>
              <span className="font-bold text-white text-lg tracking-tight">Antigravity</span>
              <span className="ml-2 text-xs text-quantum-400 font-medium">Quantum Risk Engine</span>
            </div>
          </div>
          <div className="flex items-center gap-2">
            {anyLoading
              ? <><span className="spinner w-3 h-3" /><span className="text-xs text-gray-400">Computing…</span></>
              : <><div className="pulse-dot" /><span className="text-xs text-emerald-400">Ready</span></>
            }
          </div>
        </div>
      </header>

      {/* ── Body ────────────────────────────────────────────────── */}
      <main className="max-w-7xl mx-auto px-6 py-8 space-y-8">

        {/* Hero tagline */}
        <div className="text-center space-y-2">
          <h1 className="text-3xl md:text-4xl font-extrabold bg-gradient-to-r from-quantum-300 via-white to-purple-300 bg-clip-text text-transparent">
            Quantum-Powered Portfolio Risk
          </h1>
          <p className="text-gray-400 text-sm max-w-xl mx-auto">
            Amplitude estimation · QAOA rebalancing · Classical vs quantum timing — live in your browser
          </p>
        </div>

        {/* Error banner */}
        {error && (
          <div className="bg-red-500/10 border border-red-500/30 rounded-xl px-4 py-3 text-red-300 text-sm flex items-start gap-2">
            <span className="mt-0.5">⚠</span>
            <div>
              <strong>API Error — </strong>{error}
              <br />
              <span className="text-xs text-red-400/70">Make sure the FastAPI backend is running on port 8000.</span>
            </div>
          </div>
        )}

        {/* Two-column layout */}
        <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
          {/* Left: Input */}
          <div className="lg:col-span-1">
            <PortfolioInput onSubmit={handleSubmit} loading={anyLoading} />
          </div>

          {/* Right: Results */}
          <div className="lg:col-span-2 space-y-4">
            {/* Tab bar */}
            <div className="tab-bar">
              {TABS.map(t => (
                <button
                  key={t.id}
                  id={`tab-${t.id}`}
                  className={`tab-btn ${tab === t.id ? 'active' : ''}`}
                  onClick={() => setTab(t.id)}
                >
                  {t.label}
                </button>
              ))}
            </div>

            {/* Tab content */}
            {tab === 'risk' && (
              <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                <VaRGauge varData={varData} loading={loading.var} />
                <RiskHeatmap assets={assets} correlationMatrix={correlMatrix} loading={loading.var} />
              </div>
            )}

            {tab === 'stress' && (
              <StressPanel data={stressData} loading={loading.stress} />
            )}

            {tab === 'rebalance' && (
              <RebalanceTable
                data={rebalData}
                assets={assets}
                currentWeights={weights}
                loading={loading.rebalance}
              />
            )}
          </div>
        </div>

        {/* Comparison strip when results done */}
        {varData && !anyLoading && (
          <div className="glass-card px-6 py-4 flex flex-wrap gap-6 items-center">
            <span className="text-sm text-gray-400 font-medium">Compute comparison</span>
            <div className="flex items-center gap-2">
              <span className="badge badge-quantum">⚛ Quantum {varData.quantum_ms ?? '—'}ms</span>
              <span className="text-gray-600">vs</span>
              <span className="badge badge-classical">⚙ Classical {varData.classical_ms}ms</span>
            </div>
            {varData.speedup_label && (
              <span className="text-xs text-quantum-300 italic flex-1">{varData.speedup_label}</span>
            )}
          </div>
        )}
      </main>

      {/* ── Footer ──────────────────────────────────────────────── */}
      <footer className="border-t border-[rgba(92,124,250,0.08)] py-6 mt-12">
        <div className="max-w-7xl mx-auto px-6 text-center text-xs text-gray-600">
          Antigravity MVP · Quantum Monte Carlo (Qiskit Aer) · QAOA (PennyLane) · For demo purposes only
        </div>
      </footer>
    </div>
  )
}

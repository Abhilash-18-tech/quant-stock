const SCENARIO_LABELS = {
  '2008_crash':  '2008 Financial Crisis',
  'covid_crash': 'COVID-19 Crash',
  'rate_hike':   'Fed Rate Hike Cycle',
  'dot_com':     'Dot-com Bust',
}

export default function StressPanel({ data, loading }) {
  if (loading) {
    return (
      <div className="glass-card p-6">
        <h2 className="text-lg font-semibold text-white mb-4">Stress Test</h2>
        <div className="flex items-center gap-3 py-10 justify-center">
          <span className="spinner" />
          <span className="text-sm text-gray-400">Simulating scenario…</span>
        </div>
      </div>
    )
  }

  if (!data) {
    return (
      <div className="glass-card p-6">
        <h2 className="text-lg font-semibold text-white mb-4">Stress Test</h2>
        <div className="py-10 text-center text-gray-500 text-sm">
          Run analysis to see stress-test results
        </div>
      </div>
    )
  }

  const { scenario, portfolio_loss_pct, worst_asset, worst_asset_loss_pct, recovery_days_estimate } = data
  const loss = portfolio_loss_pct  // negative number
  const absLoss = Math.abs(loss)
  const worstLossAbs = Math.abs(worst_asset_loss_pct)

  // Gradient width of loss bar: 0-60% range
  const barWidth = Math.min(absLoss / 60 * 100, 100)
  const worstBarWidth = Math.min(worstLossAbs / 60 * 100, 100)

  return (
    <div className="glass-card p-6 space-y-5">
      <div className="flex items-center justify-between flex-wrap gap-2">
        <h2 className="text-lg font-semibold text-white">Stress Test</h2>
        <span className="badge badge-classical">
          {SCENARIO_LABELS[scenario] ?? scenario}
        </span>
      </div>

      {/* Big loss number */}
      <div className="text-center py-4">
        <div id="portfolio-loss-pct" className="text-5xl font-extrabold text-red-400">
          {loss.toFixed(1)}%
        </div>
        <div className="text-sm text-gray-400 mt-1">Estimated Portfolio Loss</div>
      </div>

      {/* Portfolio loss bar */}
      <div>
        <div className="flex justify-between text-xs text-gray-400 mb-1">
          <span>Portfolio</span>
          <span className="text-red-400 font-semibold">{loss.toFixed(2)}%</span>
        </div>
        <div className="h-2.5 bg-[#1e2535] rounded-full overflow-hidden">
          <div
            id="portfolio-loss-bar"
            className="h-full rounded-full transition-all duration-700"
            style={{ width: `${barWidth}%`, background: 'linear-gradient(90deg, #f59f00, #fa5252)' }}
          />
        </div>
      </div>

      {/* Worst asset */}
      <div>
        <div className="flex justify-between text-xs text-gray-400 mb-1">
          <span id="worst-asset-label">Worst Asset: <span className="font-semibold text-white">{worst_asset}</span></span>
          <span className="text-red-400 font-semibold">{worst_asset_loss_pct.toFixed(2)}%</span>
        </div>
        <div className="h-2.5 bg-[#1e2535] rounded-full overflow-hidden">
          <div
            id="worst-asset-bar"
            className="h-full rounded-full transition-all duration-700"
            style={{ width: `${worstBarWidth}%`, background: 'linear-gradient(90deg, #fa5252, #c92a2a)' }}
          />
        </div>
      </div>

      {/* Recovery estimate */}
      <div className="flex items-center gap-3 bg-[#161b27] rounded-xl p-4 border border-[rgba(255,255,255,0.04)]">
        <div className="text-3xl">📅</div>
        <div>
          <div id="recovery-days" className="text-xl font-bold text-amber-400">{recovery_days_estimate} days</div>
          <div className="text-xs text-gray-400">Estimated portfolio recovery</div>
        </div>
      </div>
    </div>
  )
}

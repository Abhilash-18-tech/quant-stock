export default function RebalanceTable({ data, assets, currentWeights, loading }) {
  if (loading) {
    return (
      <div className="glass-card p-6">
        <h2 className="text-lg font-semibold text-white mb-4">Portfolio Rebalancing</h2>
        <div className="flex items-center gap-3 py-10 justify-center">
          <span className="spinner" />
          <span className="text-sm text-gray-400">Running QAOA optimiser…</span>
        </div>
      </div>
    )
  }

  if (!data) {
    return (
      <div className="glass-card p-6">
        <h2 className="text-lg font-semibold text-white mb-4">Portfolio Rebalancing</h2>
        <div className="py-10 text-center text-gray-500 text-sm">
          Run analysis to see QAOA-optimised weights
        </div>
      </div>
    )
  }

  const { optimal_weights, expected_annual_return, expected_annual_volatility, sharpe_ratio, trades, qaoa_ms } = data

  const actionColor = (action) => {
    if (action === 'BUY')  return 'text-emerald-400'
    if (action === 'SELL') return 'text-red-400'
    return 'text-gray-400'
  }
  const actionBg = (action) => {
    if (action === 'BUY')  return 'bg-emerald-400/10 border-emerald-400/30'
    if (action === 'SELL') return 'bg-red-400/10 border-red-400/30'
    return 'bg-gray-700/20 border-gray-600/30'
  }

  return (
    <div className="glass-card p-6 space-y-5">
      <div className="flex items-center justify-between flex-wrap gap-2">
        <h2 className="text-lg font-semibold text-white">QAOA-Optimised Rebalancing</h2>
        <span id="qaoa-ms-badge" className="badge badge-quantum">⚛ QAOA {qaoa_ms}ms</span>
      </div>

      {/* Summary metrics */}
      <div className="grid grid-cols-3 gap-3">
        {[
          { label: 'Expected Return', value: `${(expected_annual_return * 100).toFixed(2)}%`, id: 'exp-return' },
          { label: 'Expected Vol',    value: `${(expected_annual_volatility * 100).toFixed(2)}%`, id: 'exp-vol' },
          { label: 'Sharpe Ratio',   value: sharpe_ratio.toFixed(3), id: 'sharpe-ratio' },
        ].map(m => (
          <div key={m.label} className="bg-[#161b27] rounded-xl p-3 text-center border border-[rgba(255,255,255,0.04)]">
            <div id={m.id} className="text-base font-bold text-white">{m.value}</div>
            <div className="text-xs text-gray-500 mt-0.5">{m.label}</div>
          </div>
        ))}
      </div>

      {/* Trade table */}
      <div className="overflow-x-auto rounded-xl border border-[rgba(255,255,255,0.04)]">
        <table id="rebalance-table" className="w-full text-sm">
          <thead>
            <tr className="border-b border-[rgba(255,255,255,0.05)] bg-[#161b27]">
              {['Asset', 'Current %', 'Optimal %', 'Action', 'Δ %'].map(h => (
                <th key={h} className="px-4 py-3 text-left text-xs font-semibold text-gray-400 uppercase tracking-wider">
                  {h}
                </th>
              ))}
            </tr>
          </thead>
          <tbody>
            {trades.map((trade, idx) => {
              const curPct  = ((currentWeights?.[idx] ?? 0) * 100).toFixed(1)
              const optPct  = ((optimal_weights?.[idx] ?? 0) * 100).toFixed(1)
              return (
                <tr
                  key={trade.asset}
                  id={`trade-row-${trade.asset}`}
                  className="border-b border-[rgba(255,255,255,0.03)] hover:bg-[#161b27]/60 transition-colors"
                >
                  <td className="px-4 py-3 font-semibold text-white">{trade.asset}</td>
                  <td className="px-4 py-3 text-gray-300">{curPct}%</td>
                  <td className="px-4 py-3 text-white font-medium">{optPct}%</td>
                  <td className="px-4 py-3">
                    <span className={`inline-flex items-center px-2 py-0.5 rounded-full text-xs font-bold border ${actionBg(trade.action)} ${actionColor(trade.action)}`}>
                      {trade.action}
                    </span>
                  </td>
                  <td className={`px-4 py-3 font-semibold ${actionColor(trade.action)}`}>
                    {trade.delta_pct > 0 ? '+' : ''}{trade.delta_pct}%
                  </td>
                </tr>
              )
            })}
          </tbody>
        </table>
      </div>
    </div>
  )
}

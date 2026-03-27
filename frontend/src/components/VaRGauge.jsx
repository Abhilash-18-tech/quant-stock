import { useEffect, useRef } from 'react'
import * as d3 from 'd3'

const W = 320, H = 200, R = 120, r = 70

function arcPath(startAngle, endAngle, radius) {
  const arc = d3.arc()
    .innerRadius(r)
    .outerRadius(radius)
    .startAngle(startAngle)
    .endAngle(endAngle)
    .cornerRadius(4)
  return arc()
}

function getColor(var95) {
  if (var95 <= 0.02) return '#20c997'
  if (var95 <= 0.05) return '#f59f00'
  return '#fa5252'
}

function getRiskLabel(var95) {
  if (var95 <= 0.02) return 'LOW RISK'
  if (var95 <= 0.05) return 'MODERATE'
  return 'HIGH RISK'
}

export default function VaRGauge({ varData, loading }) {
  const svgRef = useRef(null)

  const var95   = varData?.var_95   ?? 0
  const var99   = varData?.var_99   ?? 0
  const cvar95  = varData?.cvar_95  ?? 0
  const color   = getColor(var95)
  const qMs     = varData?.quantum_ms
  const cMs     = varData?.classical_ms

  // Gauge range: 0% → 10% loss
  const MIN = 0, MAX = 0.10
  const toAngle = v => ((Math.min(v, MAX) - MIN) / (MAX - MIN)) * Math.PI - Math.PI / 2

  useEffect(() => {
    if (!svgRef.current) return
    const svg = d3.select(svgRef.current)
    svg.selectAll('*').remove()

    const g = svg.append('g').attr('transform', `translate(${W / 2},${H - 20})`)

    // Background arc
    g.append('path')
      .attr('d', arcPath(-Math.PI / 2, Math.PI / 2, R))
      .attr('fill', '#1e2535')

    // Coloured segments: green → amber → red
    const cx = W / 2
    const segments = [
      { start: -Math.PI / 2, end: -Math.PI / 2 + Math.PI * 0.2,  color: '#20c997' },
      { start: -Math.PI / 2 + Math.PI * 0.2, end: -Math.PI / 2 + Math.PI * 0.5, color: '#f59f00' },
      { start: -Math.PI / 2 + Math.PI * 0.5, end:  Math.PI / 2,   color: '#fa5252' },
    ]
    segments.forEach(seg => {
      g.append('path')
        .attr('d', arcPath(seg.start, seg.end, R - 2))
        .attr('fill', seg.color)
        .attr('opacity', 0.25)
    })

    // Filled VaR arc
    const varAngle = toAngle(var95)
    g.append('path')
      .attr('d', arcPath(-Math.PI / 2, varAngle, R))
      .attr('fill', color)
      .attr('opacity', 0.8)

    // Needle
    const needleAngle = varAngle + Math.PI / 2  // offset to match gauge orientation
    g.append('line')
      .attr('x1', 0).attr('y1', 0)
      .attr('x2', Math.cos(varAngle - Math.PI / 2) * (R - 10))
      .attr('y2', Math.sin(varAngle - Math.PI / 2) * (R - 10))
      .attr('stroke', '#fff').attr('stroke-width', 2.5).attr('stroke-linecap', 'round')

    // Center circle
    g.append('circle').attr('r', 6).attr('fill', '#fff')

    // Tick labels
    const ticks = [0, 0.025, 0.05, 0.075, 0.10]
    ticks.forEach(t => {
      const angle = toAngle(t) - Math.PI / 2
      const lx = Math.cos(angle) * (R + 14)
      const ly = Math.sin(angle) * (R + 14)
      g.append('text')
        .attr('x', lx).attr('y', ly)
        .attr('text-anchor', 'middle').attr('dominant-baseline', 'middle')
        .attr('fill', '#8b95aa').attr('font-size', '10px')
        .text(`${(t * 100).toFixed(1)}%`)
    })

  }, [var95, color])

  return (
    <div className="glass-card p-6 space-y-4">
      <div className="flex items-center justify-between">
        <h2 className="text-lg font-semibold text-white">Value at Risk (VaR)</h2>
        {varData && (
          <span className={`badge ${varData.source === 'quantum' ? 'badge-quantum' : 'badge-classical'}`}>
            {varData.source === 'quantum' ? '⚛ Quantum' : '⚙ Classical'}
          </span>
        )}
      </div>

      {loading && (
        <div className="flex items-center gap-3 py-8 justify-center">
          <span className="spinner" />
          <span className="text-sm text-gray-400">Running quantum amplitude estimation…</span>
        </div>
      )}

      {!loading && (
        <>
          {/* Gauge SVG */}
          <div className="flex justify-center">
            <svg ref={svgRef} width={W} height={H} />
          </div>

          {/* Risk label */}
          <div className="text-center">
            <span className="text-2xl font-bold" style={{ color }}>
              {getRiskLabel(var95)}
            </span>
          </div>

          {/* Metrics row */}
          <div className="grid grid-cols-3 gap-3">
            {[
              { label: 'VaR 95%', value: `${(var95 * 100).toFixed(2)}%`, id: 'var95-value' },
              { label: 'VaR 99%', value: `${(var99 * 100).toFixed(2)}%`, id: 'var99-value' },
              { label: 'CVaR 95%', value: `${(cvar95 * 100).toFixed(2)}%`, id: 'cvar95-value' },
            ].map(m => (
              <div key={m.label} className="bg-[#161b27] rounded-xl p-3 text-center border border-[rgba(255,255,255,0.04)]">
                <div id={m.id} className="text-base font-bold text-white">{m.value}</div>
                <div className="text-xs text-gray-500 mt-0.5">{m.label}</div>
              </div>
            ))}
          </div>

          {/* Timing badges */}
          {(qMs !== undefined || cMs !== undefined) && (
            <div className="flex flex-wrap gap-2 pt-1">
              {qMs !== undefined && (
                <span id="quantum-ms-badge" className="badge badge-quantum">⚛ Quantum {qMs}ms</span>
              )}
              {cMs !== undefined && (
                <span id="classical-ms-badge" className="badge badge-classical">⚙ Classical {cMs}ms</span>
              )}
            </div>
          )}

          {varData?.speedup_label && (
            <p className="text-xs text-quantum-300 bg-quantum-900/20 rounded-lg px-3 py-2 border border-quantum-800/30">
              {varData.speedup_label}
            </p>
          )}
        </>
      )}

      {!loading && !varData && (
        <div className="py-12 text-center text-gray-500 text-sm">
          Run analysis to see VaR gauge
        </div>
      )}
    </div>
  )
}

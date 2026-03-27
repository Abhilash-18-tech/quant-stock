import { useEffect, useRef, useState } from 'react'
import * as d3 from 'd3'

export default function RiskHeatmap({ assets, correlationMatrix, loading }) {
  const svgRef  = useRef(null)
  const [tooltip, setTooltip] = useState(null)

  // If no real correlation matrix provided, generate a dummy one for display
  const n = assets?.length ?? 0

  useEffect(() => {
    if (!svgRef.current || n === 0 || !correlationMatrix) return

    const margin = { top: 40, right: 20, bottom: 20, left: 60 }
    const size = Math.min(480, n * 70)
    const cellSize = size / n

    const svg = d3.select(svgRef.current)
    svg.selectAll('*').remove()
    svg.attr('width', size + margin.left + margin.right)
       .attr('height', size + margin.top + margin.bottom)

    const g = svg.append('g').attr('transform', `translate(${margin.left},${margin.top})`)

    const color = d3.scaleSequential(d3.interpolateRdBu).domain([1, -1])

    // Draw cells
    for (let i = 0; i < n; i++) {
      for (let j = 0; j < n; j++) {
        const val = correlationMatrix[i][j]
        g.append('rect')
          .attr('id', `heatmap-cell-${i}-${j}`)
          .attr('x', j * cellSize).attr('y', i * cellSize)
          .attr('width', cellSize - 2).attr('height', cellSize - 2)
          .attr('rx', 4).attr('ry', 4)
          .attr('fill', color(val))
          .attr('opacity', 0.85)
          .attr('cursor', 'pointer')
          .on('mouseenter', (event) => {
            setTooltip({ i, j, val, x: event.clientX, y: event.clientY })
          })
          .on('mouseleave', () => setTooltip(null))

        // Correlation value text
        g.append('text')
          .attr('x', j * cellSize + cellSize / 2)
          .attr('y', i * cellSize + cellSize / 2)
          .attr('text-anchor', 'middle').attr('dominant-baseline', 'middle')
          .attr('font-size', Math.max(9, cellSize * 0.25))
          .attr('fill', Math.abs(val) > 0.5 ? '#fff' : '#333')
          .attr('pointer-events', 'none')
          .text(val.toFixed(2))
      }
    }

    // Row labels
    assets.forEach((a, i) => {
      g.append('text')
        .attr('x', -8).attr('y', i * cellSize + cellSize / 2)
        .attr('text-anchor', 'end').attr('dominant-baseline', 'middle')
        .attr('fill', '#8b95aa').attr('font-size', 11)
        .text(a)
    })

    // Column labels
    assets.forEach((a, j) => {
      g.append('text')
        .attr('x', j * cellSize + cellSize / 2).attr('y', -8)
        .attr('text-anchor', 'middle').attr('dominant-baseline', 'auto')
        .attr('fill', '#8b95aa').attr('font-size', 11)
        .text(a)
    })

    // Color legend
    const legendW = size, legendH = 8
    const legendScale = d3.scaleLinear().domain([-1, 1]).range([0, legendW])
    const defs = svg.append('defs')
    const grad = defs.append('linearGradient').attr('id', 'heatmap-grad')
    for (let t = 0; t <= 10; t++) {
      grad.append('stop')
        .attr('offset', `${t * 10}%`)
        .attr('stop-color', color(-1 + t * 0.2))
    }
    const legend = svg.append('g').attr('transform', `translate(${margin.left},${margin.top + size + 6})`)
    legend.append('rect').attr('width', legendW).attr('height', legendH).attr('fill', 'url(#heatmap-grad)').attr('rx', 3)
    legend.append('text').attr('x', 0).attr('y', legendH + 12).attr('font-size', 9).attr('fill', '#8b95aa').text('-1')
    legend.append('text').attr('x', legendW / 2).attr('y', legendH + 12).attr('text-anchor', 'middle').attr('font-size', 9).attr('fill', '#8b95aa').text('0')
    legend.append('text').attr('x', legendW).attr('y', legendH + 12).attr('text-anchor', 'end').attr('font-size', 9).attr('fill', '#8b95aa').text('+1')

  }, [assets, correlationMatrix, n])

  return (
    <div className="glass-card p-6 relative overflow-hidden">
      <div className="flex items-center gap-3 mb-4">
        <h2 className="text-lg font-semibold text-white">Asset Correlation Heatmap</h2>
        <span className="text-xs text-gray-500">hover cell for details</span>
      </div>

      {loading && (
        <div className="flex items-center gap-3 py-12 justify-center">
          <span className="spinner" />
          <span className="text-sm text-gray-400">Computing correlation matrix…</span>
        </div>
      )}

      {!loading && correlationMatrix && (
        <div className="overflow-x-auto">
          <svg ref={svgRef} />
        </div>
      )}

      {!loading && !correlationMatrix && (
        <div className="py-12 text-center text-gray-500 text-sm">
          Run analysis to see correlation heatmap
        </div>
      )}

      {/* Tooltip */}
      {tooltip && (
        <div
          className="fixed z-50 pointer-events-none bg-[#161b27] border border-[rgba(92,124,250,0.3)]
                     rounded-lg px-3 py-2 text-xs shadow-2xl"
          style={{ left: tooltip.x + 12, top: tooltip.y - 36 }}
        >
          <span className="font-semibold text-white">{assets[tooltip.i]} ↔ {assets[tooltip.j]}</span>
          <br />
          <span className="text-quantum-300">ρ = {tooltip.val.toFixed(4)}</span>
        </div>
      )}
    </div>
  )
}

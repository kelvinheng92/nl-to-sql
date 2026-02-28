import {
  ResponsiveContainer,
  BarChart,
  Bar,
  LineChart,
  Line,
  PieChart,
  Pie,
  Cell,
  XAxis,
  YAxis,
  CartesianGrid,
  Tooltip,
  Legend,
} from 'recharts'

const COLORS = ['#6366f1', '#22c55e', '#f59e0b', '#ef4444', '#3b82f6', '#a855f7']

function buildChartData(columns, rows) {
  return rows.map((row) => ({
    name: row[0] === null ? 'NULL' : String(row[0]),
    value: typeof row[1] === 'number' ? row[1] : parseFloat(row[1]) || 0,
  }))
}

function formatValue(value) {
  if (typeof value === 'number') return value.toLocaleString()
  return value
}

export default function ResultsChart({ columns, rows, vizType }) {
  if (!columns.length || columns.length < 2) {
    return (
      <p className="text-gray-500 text-sm">
        Chart requires exactly 2 columns (label + numeric value).
      </p>
    )
  }

  const data = buildChartData(columns, rows)
  const labelKey = columns[0]
  const valueKey = columns[1]

  if (vizType === 'bar') {
    return (
      <div className="bg-gray-900 border border-gray-700 rounded-lg p-4">
        <ResponsiveContainer width="100%" height={360}>
          <BarChart data={data} margin={{ top: 10, right: 20, left: 0, bottom: 60 }}>
            <CartesianGrid strokeDasharray="3 3" stroke="#374151" />
            <XAxis
              dataKey="name"
              tick={{ fill: '#9ca3af', fontSize: 12 }}
              angle={-40}
              textAnchor="end"
              interval={0}
            />
            <YAxis
              tick={{ fill: '#9ca3af', fontSize: 12 }}
              tickFormatter={formatValue}
            />
            <Tooltip
              contentStyle={{ backgroundColor: '#1f2937', border: '1px solid #374151', borderRadius: 6 }}
              labelStyle={{ color: '#e5e7eb' }}
              itemStyle={{ color: '#6366f1' }}
              formatter={formatValue}
            />
            <Bar dataKey="value" name={valueKey} fill={COLORS[0]} radius={[4, 4, 0, 0]} />
          </BarChart>
        </ResponsiveContainer>
      </div>
    )
  }

  if (vizType === 'line') {
    return (
      <div className="bg-gray-900 border border-gray-700 rounded-lg p-4">
        <ResponsiveContainer width="100%" height={360}>
          <LineChart data={data} margin={{ top: 10, right: 20, left: 0, bottom: 60 }}>
            <CartesianGrid strokeDasharray="3 3" stroke="#374151" />
            <XAxis
              dataKey="name"
              tick={{ fill: '#9ca3af', fontSize: 12 }}
              angle={-40}
              textAnchor="end"
              interval={0}
            />
            <YAxis
              tick={{ fill: '#9ca3af', fontSize: 12 }}
              tickFormatter={formatValue}
            />
            <Tooltip
              contentStyle={{ backgroundColor: '#1f2937', border: '1px solid #374151', borderRadius: 6 }}
              labelStyle={{ color: '#e5e7eb' }}
              itemStyle={{ color: '#6366f1' }}
              formatter={formatValue}
            />
            <Legend wrapperStyle={{ color: '#9ca3af' }} />
            <Line
              type="monotone"
              dataKey="value"
              name={valueKey}
              stroke={COLORS[0]}
              strokeWidth={2}
              dot={{ fill: COLORS[0], r: 4 }}
              activeDot={{ r: 6 }}
            />
          </LineChart>
        </ResponsiveContainer>
      </div>
    )
  }

  if (vizType === 'pie') {
    return (
      <div className="bg-gray-900 border border-gray-700 rounded-lg p-4">
        <ResponsiveContainer width="100%" height={360}>
          <PieChart>
            <Pie
              data={data}
              dataKey="value"
              nameKey="name"
              cx="50%"
              cy="50%"
              outerRadius={130}
              label={({ name, percent }) =>
                `${name} (${(percent * 100).toFixed(1)}%)`
              }
              labelLine={{ stroke: '#6b7280' }}
            >
              {data.map((_, i) => (
                <Cell key={i} fill={COLORS[i % COLORS.length]} />
              ))}
            </Pie>
            <Tooltip
              contentStyle={{ backgroundColor: '#1f2937', border: '1px solid #374151', borderRadius: 6 }}
              itemStyle={{ color: '#e5e7eb' }}
              formatter={formatValue}
            />
            <Legend wrapperStyle={{ color: '#9ca3af' }} />
          </PieChart>
        </ResponsiveContainer>
      </div>
    )
  }

  return <p className="text-gray-500 text-sm">Unknown chart type: {vizType}</p>
}

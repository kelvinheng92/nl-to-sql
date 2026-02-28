import { useState } from 'react'
import QueryInput from './components/QueryInput'
import SqlDisplay from './components/SqlDisplay'
import ResultsTable from './components/ResultsTable'
import ResultsChart from './components/ResultsChart'

export default function App() {
  const [isLoading, setIsLoading] = useState(false)
  const [result, setResult] = useState(null)
  const [activeVizType, setActiveVizType] = useState('table')
  const [networkError, setNetworkError] = useState(null)

  const API_BASE = import.meta.env.VITE_API_URL ?? ''

  async function handleQuery(question, vizPreference) {
    setIsLoading(true)
    setNetworkError(null)
    setResult(null)

    try {
      const res = await fetch(`${API_BASE}/api/query`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ question, viz_preference: vizPreference }),
      })

      if (!res.ok) {
        throw new Error(`Server error: ${res.status}`)
      }

      const data = await res.json()
      setResult(data)
      setActiveVizType(data.viz_type)
    } catch (err) {
      setNetworkError(err.message)
    } finally {
      setIsLoading(false)
    }
  }

  const vizTabs = ['table', 'bar', 'line', 'pie']

  return (
    <div className="min-h-screen bg-gray-950 text-gray-100">
      <div className="max-w-5xl mx-auto px-4 py-10">
        <h1 className="text-3xl font-bold mb-2 text-indigo-400">NL to SQL</h1>
        <p className="text-gray-400 mb-8 text-sm">
          Ask questions in plain English — get SQL and results instantly.
        </p>

        <QueryInput onSubmit={handleQuery} isLoading={isLoading} />

        {networkError && (
          <div className="mt-6 p-4 bg-red-900/40 border border-red-700 rounded-lg text-red-300 text-sm">
            Network error: {networkError}
          </div>
        )}

        {result && (
          <div className="mt-8 space-y-6">
            <SqlDisplay sql={result.sql} />

            {result.error ? (
              <div className="p-4 bg-red-900/40 border border-red-700 rounded-lg text-red-300 text-sm">
                {result.error}
              </div>
            ) : (
              <>
                <div className="flex items-center justify-between">
                  <span className="text-gray-400 text-sm">
                    {result.row_count} row{result.row_count !== 1 ? 's' : ''}
                  </span>
                  <div className="flex gap-1">
                    {vizTabs.map((tab) => (
                      <button
                        key={tab}
                        onClick={() => setActiveVizType(tab)}
                        className={`px-3 py-1 rounded text-sm capitalize transition-colors ${
                          activeVizType === tab
                            ? 'bg-indigo-600 text-white'
                            : 'bg-gray-800 text-gray-400 hover:bg-gray-700'
                        }`}
                      >
                        {tab}
                      </button>
                    ))}
                  </div>
                </div>

                {activeVizType === 'table' ? (
                  <ResultsTable columns={result.columns} rows={result.rows} />
                ) : (
                  <ResultsChart
                    columns={result.columns}
                    rows={result.rows}
                    vizType={activeVizType}
                  />
                )}
              </>
            )}
          </div>
        )}
      </div>
    </div>
  )
}

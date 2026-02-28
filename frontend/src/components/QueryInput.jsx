import { useState, useRef } from 'react'

const VIZ_OPTIONS = [
  { value: 'auto', label: 'Auto' },
  { value: 'table', label: 'Table' },
  { value: 'bar', label: 'Bar Chart' },
  { value: 'line', label: 'Line Chart' },
  { value: 'pie', label: 'Pie Chart' },
]

export default function QueryInput({ onSubmit, isLoading }) {
  const [question, setQuestion] = useState('')
  const [vizPreference, setVizPreference] = useState('auto')
  const textareaRef = useRef(null)

  function handleKeyDown(e) {
    if (e.key === 'Enter' && (e.ctrlKey || e.metaKey)) {
      e.preventDefault()
      submit()
    }
  }

  function submit() {
    const q = question.trim()
    if (!q || isLoading) return
    onSubmit(q, vizPreference === 'auto' ? null : vizPreference)
  }

  return (
    <div className="space-y-3">
      <textarea
        ref={textareaRef}
        value={question}
        onChange={(e) => setQuestion(e.target.value)}
        onKeyDown={handleKeyDown}
        placeholder="Ask a question about your data... (Ctrl+Enter to submit)"
        rows={3}
        className="w-full bg-gray-900 border border-gray-700 rounded-lg px-4 py-3 text-gray-100 placeholder-gray-500 focus:outline-none focus:border-indigo-500 resize-none text-sm"
      />
      <div className="flex items-center gap-3">
        <select
          value={vizPreference}
          onChange={(e) => setVizPreference(e.target.value)}
          className="bg-gray-800 border border-gray-700 rounded px-3 py-2 text-sm text-gray-300 focus:outline-none focus:border-indigo-500"
        >
          {VIZ_OPTIONS.map((opt) => (
            <option key={opt.value} value={opt.value}>
              {opt.label}
            </option>
          ))}
        </select>

        <button
          onClick={submit}
          disabled={isLoading || !question.trim()}
          className="flex items-center gap-2 px-5 py-2 bg-indigo-600 hover:bg-indigo-500 disabled:opacity-50 disabled:cursor-not-allowed rounded text-sm font-medium transition-colors"
        >
          {isLoading ? (
            <>
              <svg
                className="animate-spin h-4 w-4"
                xmlns="http://www.w3.org/2000/svg"
                fill="none"
                viewBox="0 0 24 24"
              >
                <circle
                  className="opacity-25"
                  cx="12"
                  cy="12"
                  r="10"
                  stroke="currentColor"
                  strokeWidth="4"
                />
                <path
                  className="opacity-75"
                  fill="currentColor"
                  d="M4 12a8 8 0 018-8V0C5.373 0 0 5.373 0 12h4z"
                />
              </svg>
              Running…
            </>
          ) : (
            'Run Query'
          )}
        </button>
      </div>
    </div>
  )
}

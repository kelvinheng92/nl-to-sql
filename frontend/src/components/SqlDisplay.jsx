import { useState } from 'react'

const KEYWORDS = new Set([
  'SELECT', 'FROM', 'WHERE', 'JOIN', 'LEFT', 'RIGHT', 'INNER', 'OUTER', 'FULL',
  'CROSS', 'ON', 'AND', 'OR', 'NOT', 'IN', 'LIKE', 'ILIKE', 'IS', 'NULL',
  'GROUP', 'BY', 'ORDER', 'HAVING', 'LIMIT', 'OFFSET', 'DISTINCT',
  'COUNT', 'SUM', 'AVG', 'MIN', 'MAX', 'AS', 'CASE', 'WHEN', 'THEN',
  'ELSE', 'END', 'WITH', 'UNION', 'ALL', 'EXCEPT', 'INTERSECT',
  'ASC', 'DESC', 'BETWEEN', 'EXISTS', 'COALESCE', 'NULLIF',
  'INSERT', 'UPDATE', 'DELETE', 'CREATE', 'DROP', 'ALTER',
])

// Split SQL into typed tokens without injecting any HTML
function tokenize(sql) {
  const tokens = []
  // Matches: string literals | numbers | word tokens | any single non-word char
  const pattern = /'[^']*'|\d+(?:\.\d+)?|\w+|[^\w]/g
  let match
  while ((match = pattern.exec(sql)) !== null) {
    const val = match[0]
    if (val.startsWith("'")) {
      tokens.push({ type: 'string', value: val })
    } else if (/^\d+(\.\d+)?$/.test(val)) {
      tokens.push({ type: 'number', value: val })
    } else if (KEYWORDS.has(val.toUpperCase())) {
      tokens.push({ type: 'keyword', value: val })
    } else {
      tokens.push({ type: 'plain', value: val })
    }
  }
  return tokens
}

function HighlightedSQL({ sql }) {
  const tokens = tokenize(sql)
  return (
    <>
      {tokens.map((token, i) => {
        if (token.type === 'keyword') {
          return <span key={i} className="text-indigo-400 font-semibold">{token.value}</span>
        }
        if (token.type === 'string') {
          return <span key={i} className="text-green-400">{token.value}</span>
        }
        if (token.type === 'number') {
          return <span key={i} className="text-yellow-400">{token.value}</span>
        }
        return token.value
      })}
    </>
  )
}

export default function SqlDisplay({ sql }) {
  const [copied, setCopied] = useState(false)

  function copy() {
    navigator.clipboard.writeText(sql).then(() => {
      setCopied(true)
      setTimeout(() => setCopied(false), 2000)
    })
  }

  return (
    <div className="rounded-lg border border-gray-700 overflow-hidden">
      <div className="flex items-center justify-between px-4 py-2 bg-gray-800 border-b border-gray-700">
        <span className="text-xs font-medium text-gray-400 uppercase tracking-wide">
          Generated SQL
        </span>
        <button
          onClick={copy}
          className="text-xs text-gray-400 hover:text-gray-200 transition-colors"
        >
          {copied ? 'Copied!' : 'Copy'}
        </button>
      </div>
      <pre className="bg-gray-900 px-4 py-4 text-sm text-gray-300 overflow-x-auto whitespace-pre-wrap leading-relaxed">
        <HighlightedSQL sql={sql} />
      </pre>
    </div>
  )
}

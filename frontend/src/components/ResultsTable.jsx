function isNumeric(value) {
  return typeof value === 'number' && !isNaN(value)
}

export default function ResultsTable({ columns, rows }) {
  if (!columns.length) {
    return <p className="text-gray-500 text-sm">No results.</p>
  }

  return (
    <div className="overflow-x-auto rounded-lg border border-gray-700">
      <table className="w-full text-sm">
        <thead>
          <tr className="bg-gray-800 sticky top-0">
            {columns.map((col) => (
              <th
                key={col}
                className="px-4 py-2 text-left text-gray-400 font-medium whitespace-nowrap border-b border-gray-700"
              >
                {col}
              </th>
            ))}
          </tr>
        </thead>
        <tbody>
          {rows.map((row, ri) => (
            <tr
              key={ri}
              className={ri % 2 === 0 ? 'bg-gray-900' : 'bg-gray-950'}
            >
              {row.map((cell, ci) => (
                <td
                  key={ci}
                  className={`px-4 py-2 whitespace-nowrap border-b border-gray-800 ${
                    isNumeric(cell) ? 'text-right tabular-nums' : 'text-left'
                  }`}
                >
                  {cell === null || cell === undefined ? (
                    <span className="inline-block px-2 py-0.5 text-xs bg-gray-700 text-gray-400 rounded">
                      NULL
                    </span>
                  ) : isNumeric(cell) ? (
                    cell.toLocaleString()
                  ) : (
                    String(cell)
                  )}
                </td>
              ))}
            </tr>
          ))}
        </tbody>
      </table>
    </div>
  )
}

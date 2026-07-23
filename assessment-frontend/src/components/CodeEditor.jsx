import { useState } from 'react'
import { codeApi } from '../api/codeApi'

const LANGUAGES = [
  { value: 'python',     label: 'Python 3'   },
  { value: 'java',       label: 'Java'       },
  { value: 'javascript', label: 'JavaScript' },
  { value: 'cpp',        label: 'C++'        },
  { value: 'c',          label: 'C'          },
  { value: 'go',         label: 'Go'         },
]

const STARTERS = {
  python:     '# Write your Python solution here\n\n',
  java:       'public class Solution {\n    public static void main(String[] args) {\n        // Write your solution here\n    }\n}\n',
  javascript: '// Write your JavaScript solution here\n\n',
  cpp:        '#include <iostream>\nusing namespace std;\n\nint main() {\n    // Write your solution here\n    return 0;\n}\n',
  c:          '#include <stdio.h>\n\nint main() {\n    // Write your solution here\n    return 0;\n}\n',
  go:         'package main\n\nimport "fmt"\n\nfunc main() {\n    // Write your solution here\n    _ = fmt.Println\n}\n',
}

export default function CodeEditor({ value, onChange, codeTemplate }) {
  const [language,  setLanguage]  = useState('python')
  const [stdin,     setStdin]     = useState('')
  const [output,    setOutput]    = useState(null)
  const [running,   setRunning]   = useState(false)
  const [showStdin, setShowStdin] = useState(false)

  const code = value || codeTemplate || STARTERS[language] || ''

  function handleLanguageChange(lang) {
    setLanguage(lang)
    if (!value || value === STARTERS[language]) onChange(STARTERS[lang] || '')
    setOutput(null)
  }

  async function runCode() {
    if (!code.trim()) return
    setRunning(true)
    setOutput(null)
    try {
      const res = await codeApi.execute({ language, code, stdin })
      setOutput(res.data.data)
    } catch {
      setOutput({ success: false, error: 'Execution service unavailable.' })
    } finally { setRunning(false) }
  }

  return (
    <div className="space-y-3">

      {/* Toolbar */}
      <div className="flex items-center gap-2 flex-wrap">
        <select value={language} onChange={e => handleLanguageChange(e.target.value)}
          className="input-field w-36 text-sm py-1.5">
          {LANGUAGES.map(l => <option key={l.value} value={l.value}>{l.label}</option>)}
        </select>

        <button type="button" onClick={() => setShowStdin(s => !s)}
          className={`text-xs px-3 py-1.5 rounded-lg border font-medium transition ${
            showStdin
              ? 'border-primary-400 bg-primary-50 text-primary-700'
              : 'border-gray-200 text-gray-500 hover:bg-gray-50'
          }`}>
          📥 {showStdin ? 'Hide input' : 'Add input'}
        </button>

        <button type="button" onClick={runCode} disabled={running || !code.trim()}
          className="flex items-center gap-1.5 px-4 py-1.5 rounded-lg bg-green-600
                     hover:bg-green-700 text-white text-sm font-medium transition
                     disabled:opacity-50 ml-auto">
          {running
            ? <><span className="w-3 h-3 border-2 border-white border-t-transparent rounded-full animate-spin" /> Running…</>
            : <>▶ Run</>}
        </button>
      </div>

      {/* stdin */}
      {showStdin && (
        <div>
          <label className="block text-xs font-medium text-gray-500 mb-1">Input (stdin)</label>
          <textarea value={stdin} onChange={e => setStdin(e.target.value)}
            className="input-field h-16 resize-none font-mono text-sm"
            placeholder="5" />
        </div>
      )}

      {/* Code area */}
      <div className="relative">
        <div className="absolute top-0 left-0 right-0 h-8 bg-gray-800 rounded-t-xl
                        flex items-center px-4 gap-2 z-10">
          <span className="w-3 h-3 rounded-full bg-red-500" />
          <span className="w-3 h-3 rounded-full bg-yellow-500" />
          <span className="w-3 h-3 rounded-full bg-green-500" />
          <span className="text-gray-400 text-xs ml-2">{language}</span>
        </div>
        <textarea value={code} onChange={e => onChange(e.target.value)}
          className="w-full pt-10 pb-4 px-4 bg-gray-900 text-green-300 font-mono
                     text-sm rounded-xl border border-gray-700 focus:outline-none
                     focus:ring-2 focus:ring-green-500 resize-y min-h-[200px] leading-relaxed"
          placeholder="// Write your code here…"
          spellCheck={false} autoCapitalize="none" autoCorrect="off" />
      </div>

      {/* Output */}
      {output && (
        <div className="rounded-xl border overflow-hidden">
          <div className={`px-4 py-2 text-xs font-semibold flex items-center gap-2 ${
            output.error    ? 'bg-red-50 border-b border-red-200 text-red-700'
            : output.success ? 'bg-green-50 border-b border-green-200 text-green-700'
            :                  'bg-yellow-50 border-b border-yellow-200 text-yellow-700'
          }`}>
            {output.error ? '❌ Error' : output.success ? '✅ Output' : '⚠️ Runtime Error'}
          </div>
          <div className="bg-gray-950 p-4">
            {output.error ? (
              <p className="text-red-400 font-mono text-sm">{output.error}</p>
            ) : (
              <>
                {output.stdout && (
                  <pre className="text-green-300 font-mono text-sm whitespace-pre-wrap">{output.stdout}</pre>
                )}
                {output.stderr && (
                  <pre className="text-red-400 font-mono text-sm whitespace-pre-wrap mt-2">{output.stderr}</pre>
                )}
                {!output.stdout && !output.stderr && (
                  <p className="text-gray-500 font-mono text-sm italic">No output</p>
                )}
              </>
            )}
          </div>
        </div>
      )}
    </div>
  )
}

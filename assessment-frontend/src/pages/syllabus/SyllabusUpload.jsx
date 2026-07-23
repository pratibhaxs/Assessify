import { useEffect, useRef, useState } from 'react'
import { useNavigate }   from 'react-router-dom'
import { syllabusApi }   from '../../api/syllabusApi'
import Loader            from '../../components/Loader'
import toast             from 'react-hot-toast'

const DIFFICULTIES = ['BEGINNER', 'INTERMEDIATE', 'ADVANCED']
const diffStyle = {
  BEGINNER:     'border-green-400 bg-green-50 text-green-700',
  INTERMEDIATE: 'border-yellow-400 bg-yellow-50 text-yellow-700',
  ADVANCED:     'border-red-400 bg-red-50 text-red-700',
}
const statusBadge = {
  PENDING:    'bg-gray-100 text-gray-600',
  PROCESSING: 'bg-yellow-100 text-yellow-700',
  PROCESSED:  'bg-green-100 text-green-700',
  FAILED:     'bg-red-100 text-red-600',
}

export default function SyllabusUpload() {
  const navigate = useNavigate()

  const [uploadTab,      setUploadTab]      = useState('pdf')
  const [title,          setTitle]          = useState('')
  const [university,     setUniversity]     = useState('')
  const [pastedText,     setPastedText]     = useState('')
  const [selectedFile,   setSelectedFile]   = useState(null)
  const [uploading,      setUploading]      = useState(false)
  const [syllabi,        setSyllabi]        = useState([])
  const [loadingSyllabi, setLoadingSyllabi] = useState(true)
  const [activeSyllabus, setActiveSyllabus] = useState(null)
  const [selectedTopics, setSelectedTopics] = useState([])
  const [difficulty,     setDifficulty]     = useState('INTERMEDIATE')
  const [qPerTopic,      setQPerTopic]      = useState(3)
  const [generating,     setGenerating]     = useState(false)
  const fileInputRef = useRef()

  useEffect(() => { loadSyllabi() }, [])

  async function loadSyllabi() {
    setLoadingSyllabi(true)
    try {
      const res = await syllabusApi.getMySyllabi()
      setSyllabi(res.data.data || [])
    } finally { setLoadingSyllabi(false) }
  }

  async function handleUpload() {
    setUploading(true)
    try {
      let res
      if (uploadTab === 'text') {
        if (!pastedText.trim()) { toast.error('Paste your syllabus text'); return }
        res = await syllabusApi.uploadText(pastedText, title, university)
      } else {
        if (!selectedFile) { toast.error('Select a file first'); return }
        const fd = new FormData()
        fd.append('file', selectedFile)
        if (title)      fd.append('title',      title)
        if (university) fd.append('university', university)
        res = uploadTab === 'pdf'
          ? await syllabusApi.uploadPdf(fd)
          : await syllabusApi.uploadImage(fd)
      }
      const syl = res.data.data
      toast.success(syl.status === 'PROCESSED' ? 'Topics extracted!' : 'Upload failed')
      setTitle(''); setUniversity(''); setPastedText(''); setSelectedFile(null)
      if (fileInputRef.current) fileInputRef.current.value = ''
      loadSyllabi()
    } catch (err) {
      toast.error(err.response?.data?.message || 'Upload failed')
    } finally { setUploading(false) }
  }

  function toggleTopic(t) {
    setSelectedTopics(prev => prev.includes(t) ? prev.filter(x => x !== t) : [...prev, t])
  }

  async function handleGenerate() {
    if (!activeSyllabus) return
    setGenerating(true)
    try {
      const res = await syllabusApi.generateTest(activeSyllabus.id, {
        difficulty, questionsPerTopic: qPerTopic, selectedTopics,
      })
      toast.success('Test generated!')
      navigate(`/quiz/${res.data.data.testId}`, { state: { test: res.data.data } })
    } catch (err) {
      toast.error(err.response?.data?.message || 'Generation failed')
    } finally { setGenerating(false) }
  }

  function getAllTopics(s) {
    return s?.extractedUnits?.flatMap(u => u.topics || []) || []
  }

  return (
    <div className="max-w-4xl mx-auto px-4 sm:px-6 py-6 sm:py-8">

      <div className="flex items-center gap-3 mb-6">
        <div className="w-10 h-10 rounded-xl bg-gradient-to-br from-orange-500 to-rose-500
                        flex items-center justify-center text-white text-lg flex-shrink-0">
          📄
        </div>
        <div>
          <h1 className="text-xl sm:text-2xl font-bold text-gray-900">Syllabus Assessment</h1>
          <p className="text-sm text-gray-500">Upload your syllabus — AI extracts topics and generates a test</p>
        </div>
      </div>

      <div className="grid lg:grid-cols-[1fr_320px] gap-5">

        {/* Left */}
        <div>
          {/* Upload card */}
          <div className="card p-4 sm:p-5 mb-5">
            <h2 className="font-semibold text-gray-900 text-sm mb-4">Upload new syllabus</h2>

            {/* Tab toggle */}
            <div className="flex gap-1 bg-gray-100 rounded-lg p-1 mb-4 w-fit">
              {[
                { key: 'pdf',   icon: '📄', label: 'PDF'   },
                { key: 'image', icon: '🖼',  label: 'Image' },
                { key: 'text',  icon: '📝', label: 'Text'  },
              ].map(t => (
                <button key={t.key} onClick={() => setUploadTab(t.key)}
                  className={`px-3 sm:px-4 py-1.5 rounded-md text-xs font-medium transition ${
                    uploadTab === t.key ? 'bg-white shadow text-gray-900' : 'text-gray-500'
                  }`}>
                  {t.icon} {t.label}
                </button>
              ))}
            </div>

            <div className="grid sm:grid-cols-2 gap-3 mb-3">
              <div>
                <label className="block text-xs text-gray-500 mb-1">Title (optional)</label>
                <input value={title} onChange={e => setTitle(e.target.value)}
                  className="input-field" placeholder="e.g. MCA Sem 3" />
              </div>
              <div>
                <label className="block text-xs text-gray-500 mb-1">University (optional)</label>
                <input value={university} onChange={e => setUniversity(e.target.value)}
                  className="input-field" placeholder="e.g. IGNOU, DU" />
              </div>
            </div>

            {uploadTab !== 'text' ? (
              <div className="border-2 border-dashed border-gray-200 rounded-xl p-5 text-center
                              hover:border-primary-300 transition cursor-pointer"
                onClick={() => fileInputRef.current?.click()}>
                <input ref={fileInputRef} type="file"
                  accept={uploadTab === 'pdf' ? '.pdf' : 'image/*'}
                  className="hidden"
                  onChange={e => setSelectedFile(e.target.files[0] || null)} />
                {selectedFile ? (
                  <div>
                    <p className="text-sm font-medium text-gray-800">{selectedFile.name}</p>
                    <p className="text-xs text-gray-400 mt-0.5">
                      {(selectedFile.size / 1024).toFixed(0)} KB
                    </p>
                    <button className="text-xs text-red-500 mt-1"
                      onClick={e => { e.stopPropagation(); setSelectedFile(null) }}>
                      Remove
                    </button>
                  </div>
                ) : (
                  <div>
                    <p className="text-2xl mb-1">{uploadTab === 'pdf' ? '📄' : '🖼'}</p>
                    <p className="text-sm text-gray-600">
                      Tap to select {uploadTab === 'pdf' ? 'a PDF' : 'an image'}
                    </p>
                    <p className="text-xs text-gray-400 mt-1">Max 10MB</p>
                  </div>
                )}
              </div>
            ) : (
              <textarea value={pastedText} onChange={e => setPastedText(e.target.value)}
                className="input-field min-h-[140px] resize-y text-sm"
                placeholder="Paste your syllabus text here…" />
            )}

            <button onClick={handleUpload}
              disabled={uploading || (uploadTab !== 'text' && !selectedFile)}
              className="btn-primary w-full mt-4 py-2.5 text-sm disabled:opacity-50">
              {uploading ? (
                <span className="flex items-center justify-center gap-2">
                  <span className="w-4 h-4 border-2 border-white border-t-transparent
                                   rounded-full animate-spin" />
                  Processing…
                </span>
              ) : 'Upload & extract topics'}
            </button>
          </div>

          {/* Syllabi list */}
          <div className="card p-4 sm:p-5">
            <h2 className="font-semibold text-gray-900 text-sm mb-3">My syllabi</h2>
            {loadingSyllabi ? <Loader /> : syllabi.length === 0 ? (
              <p className="text-sm text-gray-400">No syllabi uploaded yet.</p>
            ) : (
              <div className="space-y-2">
                {syllabi.map(s => (
                  <button key={s.id}
                    onClick={() => { setActiveSyllabus(s === activeSyllabus ? null : s); setSelectedTopics([]) }}
                    className={`w-full text-left p-3 rounded-xl border transition ${
                      activeSyllabus?.id === s.id
                        ? 'border-primary-400 bg-primary-50'
                        : 'border-gray-200 hover:border-primary-200'
                    }`}>
                    <div className="flex items-center justify-between gap-2">
                      <div className="min-w-0">
                        <p className="text-sm font-medium text-gray-800 truncate">
                          {s.title || 'Untitled'}
                        </p>
                        <p className="text-xs text-gray-400 mt-0.5">
                          {s.university && `${s.university} · `}
                          {new Date(s.createdAt).toLocaleDateString()}
                        </p>
                      </div>
                      <span className={`badge text-xs flex-shrink-0 ${statusBadge[s.status]}`}>
                        {s.status}
                      </span>
                    </div>
                    {s.status === 'PROCESSED' && s.extractedUnits?.length > 0 && (
                      <p className="text-xs text-gray-400 mt-1">
                        {s.extractedUnits.length} unit{s.extractedUnits.length !== 1 ? 's' : ''} ·{' '}
                        {getAllTopics(s).length} topics
                      </p>
                    )}
                  </button>
                ))}
              </div>
            )}
          </div>
        </div>

        {/* Right — Generate panel */}
        <div>
          {activeSyllabus && activeSyllabus.status === 'PROCESSED' ? (
            <div className="card p-4 sm:p-5 lg:sticky lg:top-20">
              <h2 className="font-semibold text-gray-900 text-sm mb-1">
                {activeSyllabus.title || 'Topics'}
              </h2>
              <p className="text-xs text-gray-400 mb-4">
                Select topics to include (empty = all)
              </p>

              <div className="space-y-3 max-h-56 overflow-y-auto mb-4 pr-1">
                {(activeSyllabus.extractedUnits || []).map((unit, ui) => (
                  <div key={ui}>
                    <p className="text-xs font-semibold text-gray-600 mb-1.5 uppercase tracking-wide">
                      {unit.unitName}
                    </p>
                    <div className="flex flex-wrap gap-1.5 pl-2">
                      {(unit.topics || []).map((topic, ti) => (
                        <button key={ti} onClick={() => toggleTopic(topic)}
                          className={`px-2.5 py-1 rounded-full border text-xs transition ${
                            selectedTopics.includes(topic)
                              ? 'bg-primary-600 border-primary-600 text-white'
                              : 'bg-white border-gray-200 text-gray-600'
                          }`}>
                          {selectedTopics.includes(topic) && '✓ '}{topic}
                        </button>
                      ))}
                    </div>
                  </div>
                ))}
              </div>

              <p className="text-xs text-gray-400 mb-3">
                {selectedTopics.length > 0
                  ? `${selectedTopics.length} topic(s) selected`
                  : 'All topics will be included'}
              </p>

              <div className="border-t border-gray-100 pt-3 mb-3">
                <p className="text-xs text-gray-500 mb-2 font-medium">Difficulty</p>
                <div className="flex gap-1.5">
                  {DIFFICULTIES.map(d => (
                    <button key={d} onClick={() => setDifficulty(d)}
                      className={`flex-1 py-1.5 rounded-lg border text-xs font-medium transition ${
                        difficulty === d ? diffStyle[d] : 'border-gray-200 text-gray-500'
                      }`}>
                      {d.charAt(0) + d.slice(1).toLowerCase()}
                    </button>
                  ))}
                </div>
              </div>

              <div className="mb-4">
                <p className="text-xs text-gray-500 mb-2 font-medium">
                  Questions per topic: {qPerTopic}
                </p>
                <input type="range" min="1" max="5" value={qPerTopic}
                  onChange={e => setQPerTopic(Number(e.target.value))}
                  className="w-full accent-primary-600" />
              </div>

              <div className="bg-gray-50 rounded-lg p-2.5 mb-4 text-xs text-gray-500">
                Est. questions:{' '}
                <b className="text-gray-800">
                  {(selectedTopics.length > 0
                    ? selectedTopics.length
                    : getAllTopics(activeSyllabus).length) * qPerTopic}
                </b> (max 30)
              </div>

              <button onClick={handleGenerate} disabled={generating}
                className="w-full py-3 rounded-xl bg-gradient-to-r from-orange-500 to-rose-500
                           text-white font-semibold text-sm hover:from-orange-600 hover:to-rose-600
                           transition disabled:opacity-50">
                {generating ? (
                  <span className="flex items-center justify-center gap-2">
                    <span className="w-4 h-4 border-2 border-white border-t-transparent
                                     rounded-full animate-spin" />
                    Generating…
                  </span>
                ) : '🚀 Generate & start test'}
              </button>
            </div>
          ) : (
            <div className="card p-8 text-center text-gray-400">
              <p className="text-3xl mb-2">👆</p>
              <p className="text-sm">Select a processed syllabus to generate a test</p>
            </div>
          )}
        </div>
      </div>
    </div>
  )
}

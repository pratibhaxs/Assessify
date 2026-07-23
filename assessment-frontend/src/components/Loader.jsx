export default function Loader({ fullscreen = false }) {
  const spinner = (
    <div className="flex items-center justify-center gap-2">
      <div className="w-6 h-6 border-2 border-primary-600 border-t-transparent rounded-full animate-spin" />
      <span className="text-sm text-gray-500">Loading…</span>
    </div>
  )

  if (fullscreen) {
    return (
      <div className="min-h-screen flex items-center justify-center bg-gray-50">
        {spinner}
      </div>
    )
  }

  return <div className="py-12 flex justify-center">{spinner}</div>
}

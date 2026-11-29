// Static dot-matrix + glow layers. Decorative only. (Animated canvas grid = Phase 4.)
export default function GridBackground({ top, bottom, full, topH = 'h-[220px]', bottomH = 'h-[240px]', fullOpacity = 'opacity-40', glow }) {
  return (
    <div aria-hidden="true" className="absolute inset-0 pointer-events-none overflow-hidden">
      {full && <div className={`absolute inset-0 dot-matrix-full ${fullOpacity}`} />}
      {top && <div className={`absolute top-0 left-0 right-0 ${topH} dot-matrix-top opacity-50`} />}
      {bottom && <div className={`absolute bottom-0 left-0 right-0 ${bottomH} dot-matrix-bottom opacity-50`} />}
      {glow && (
        <div className="absolute top-1/2 left-1/2 -translate-x-1/2 -translate-y-1/2 w-[min(800px,100vw)] h-[500px] rounded-full bg-[radial-gradient(circle,rgba(123,92,250,0.14)_0%,transparent_70%)] blur-3xl" />
      )}
    </div>
  )
}

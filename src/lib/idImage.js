// Draws the registration ID card as a PNG. Contains only event name, participant name and ID.
function fitText(ctx, text, maxWidth, startSize, weight, family) {
  let size = startSize
  do {
    ctx.font = `${weight} ${size}px ${family}`
    size -= 2
  } while (ctx.measureText(text).width > maxWidth && size > 16)
}

export function makeIdImage({ name, id }) {
  const W = 1200
  const H = 630
  const c = document.createElement('canvas')
  c.width = W
  c.height = H
  const ctx = c.getContext('2d')

  ctx.fillStyle = '#06050C'
  ctx.fillRect(0, 0, W, H)
  const glow = ctx.createRadialGradient(900, 120, 20, 900, 120, 620)
  glow.addColorStop(0, 'rgba(123,92,250,0.35)')
  glow.addColorStop(1, 'rgba(123,92,250,0)')
  ctx.fillStyle = glow
  ctx.fillRect(0, 0, W, H)

  ctx.fillStyle = '#0D0A1C'
  ctx.strokeStyle = 'rgba(201,165,92,0.6)'
  ctx.lineWidth = 2
  ctx.beginPath()
  ctx.roundRect(40, 40, W - 80, H - 80, 28)
  ctx.fill()
  ctx.stroke()

  ctx.textAlign = 'left'
  ctx.textBaseline = 'alphabetic'
  ctx.fillStyle = '#C9A55C'
  ctx.font = '500 26px "DM Sans", sans-serif'
  ctx.fillText('REGISTRATION ID', 90, 130)

  ctx.fillStyle = '#F6F4F9'
  ctx.font = '500 40px "Cinzel", serif'
  ctx.fillText('LEAD SPRING 2.0', 90, 195)

  ctx.fillStyle = '#F59A1F'
  fitText(ctx, id, W - 180, 130, 600, '"Cormorant Garamond", serif')
  ctx.fillText(id, 90, 355)

  ctx.fillStyle = '#B4AFCE'
  ctx.font = '400 24px "DM Sans", sans-serif'
  ctx.fillText('PARTICIPANT', 90, 440)
  ctx.fillStyle = '#F6F4F9'
  fitText(ctx, name, W - 180, 48, 500, '"DM Sans", sans-serif')
  ctx.fillText(name, 90, 498)

  ctx.fillStyle = '#B4AFCE'
  ctx.font = '400 22px "DM Sans", sans-serif'
  ctx.fillText('Keep this ID. You will need it at the event.', 90, 556)
  return c
}

function toBlob(canvas) {
  return new Promise((resolve) => canvas.toBlob(resolve, 'image/png'))
}

// Tries a normal download; if the browser blocks it (e.g. iOS Safari), opens the image
// in a new tab so the user can long-press to save. Returns 'downloaded' | 'opened' | 'failed'.
export async function downloadIdImage({ name, id }) {
  try {
    if (document.fonts && document.fonts.ready) {
      // Don't hang if web fonts are slow or blocked; fall back to system fonts.
      await Promise.race([document.fonts.ready, new Promise((r) => setTimeout(r, 1500))])
    }
    const canvas = makeIdImage({ name, id })
    const blob = await toBlob(canvas)
    if (!blob) return 'failed'
    const url = URL.createObjectURL(blob)
    const isIos = /iP(hone|ad|od)/.test(navigator.userAgent) || (navigator.userAgent.includes('Mac') && navigator.maxTouchPoints > 1)
    if (isIos) {
      const w = window.open(url, '_blank')
      if (w) return 'opened'
    }
    const a = document.createElement('a')
    a.href = url
    a.download = `${id}.png`
    document.body.appendChild(a)
    a.click()
    a.remove()
    setTimeout(() => URL.revokeObjectURL(url), 30000)
    return 'downloaded'
  } catch {
    return 'failed'
  }
}

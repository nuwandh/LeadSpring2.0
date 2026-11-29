const base =
  'inline-flex items-center justify-center rounded-full font-body text-sm tracking-[0.05em] transition-all duration-200 active:scale-[0.98]'
const variants = {
  primary:
    'bg-cta text-page font-semibold hover:scale-105 hover:bg-[#ffaa3b] shadow-[0_0_32px_rgba(245,154,31,0.35)] px-7 sm:px-9 py-4',
  small:
    'bg-cta text-page font-semibold text-[15px] hover:scale-105 hover:bg-[#ffaa3b] shadow-[0_0_24px_rgba(245,154,31,0.3)] px-5 sm:px-7 py-3',
  ghost:
    'bg-[#120D26]/70 backdrop-blur-md border border-violet/30 text-heading font-normal hover:border-gold hover:bg-violet/15 hover:shadow-[0_0_20px_rgba(123,92,250,0.25)] px-6 sm:px-9 py-4',
}

export default function Button({ href, variant = 'primary', className = '', children, ...rest }) {
  return (
    <a href={href} className={`${base} ${variants[variant]} ${className}`} {...rest}>
      {children}
    </a>
  )
}

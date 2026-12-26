import { useEffect, useRef, useState, type ReactNode } from 'react'
import { Link, useLocation } from 'react-router-dom'
import GJobLogo from '../brand/GJobLogo'
import type { LegalLang } from './useLegalLang'

export interface LegalTocItem {
  id: string
  label: string
}

export interface LegalMetaItem {
  label: string
  value: string
  href?: string
}

interface LegalDocumentLayoutProps {
  activeDoc: 'privacy' | 'terms'
  lang: LegalLang
  onChangeLang: (lang: LegalLang) => void
  eyebrow: string
  title: string
  subtitle: string
  meta: LegalMetaItem[]
  toc: LegalTocItem[]
  documentTitle: string
  children: ReactNode
}

export function LegalCallout({
  title,
  children,
}: {
  title?: string
  children: ReactNode
}) {
  return (
    <div className="my-4 rounded-xl border border-teal-200/80 bg-teal-50/70 px-4 py-3.5 text-sm leading-relaxed text-slate-700 transition-colors duration-200 hover:border-teal-300/80 sm:px-5 sm:py-4">
      {title && <p className="mb-1 font-semibold text-teal-900">{title}</p>}
      <div>{children}</div>
    </div>
  )
}

export function LegalContactCard({
  rows,
}: {
  rows: Array<{ label: string; value: string; href?: string }>
}) {
  return (
    <div className="mt-4 overflow-hidden rounded-xl border border-slate-200/90 bg-slate-50/80">
      <dl className="divide-y divide-slate-200/70">
        {rows.map((row) => (
          <div
            key={row.label}
            className="grid grid-cols-1 gap-1 px-4 py-3 text-sm transition-colors duration-150 hover:bg-white/70 sm:grid-cols-3 sm:gap-4 sm:px-5"
          >
            <dt className="font-semibold text-slate-700">{row.label}</dt>
            <dd className="text-slate-600 sm:col-span-2">
              {row.href ? (
                <a
                  href={row.href}
                  className="font-medium text-teal-700 transition-colors duration-150 hover:text-teal-900 hover:underline"
                >
                  {row.value}
                </a>
              ) : (
                row.value
              )}
            </dd>
          </div>
        ))}
      </dl>
    </div>
  )
}

export default function LegalDocumentLayout({
  activeDoc,
  lang,
  onChangeLang,
  eyebrow,
  title,
  subtitle,
  meta,
  toc,
  documentTitle,
  children,
}: LegalDocumentLayoutProps) {
  const { pathname, hash } = useLocation()
  const [activeId, setActiveId] = useState<string>(toc[0]?.id ?? '')
  const [scrolled, setScrolled] = useState(false)
  const [readProgress, setReadProgress] = useState(0)
  const programmaticScrollUntilRef = useRef<number>(0)

  const currentActiveId = toc.some((item) => item.id === activeId) ? activeId : (toc[0]?.id ?? '')
  const langSuffix = lang === 'en' ? '?lang=en' : ''
  const transitionKey = `${activeDoc}-${lang}`

  useEffect(() => {
    document.title = documentTitle
  }, [documentTitle])

  useEffect(() => {
    if (hash) {
      const target = document.getElementById(hash.slice(1))
      if (target) {
        target.scrollIntoView({ behavior: 'auto' })
        return
      }
    }
    window.scrollTo({ top: 0, behavior: 'auto' })
  }, [pathname, hash])

  useEffect(() => {
    if (!toc.length) return

    const elements = toc
      .map((item) => document.getElementById(item.id))
      .filter((el): el is HTMLElement => el !== null)

    let rafId = 0

    const updateOnScroll = () => {
      rafId = 0
      const y = window.scrollY
      setScrolled(y > 12)

      const maxScroll = document.documentElement.scrollHeight - window.innerHeight
      const progress = maxScroll > 0 ? Math.min(1, Math.max(0, y / maxScroll)) : 0
      setReadProgress(progress)

      if (!elements.length || Date.now() < programmaticScrollUntilRef.current) return

      const scrollMarker = y + 136
      let current = elements[0].id
      for (const el of elements) {
        if (el.offsetTop <= scrollMarker) {
          current = el.id
        } else {
          break
        }
      }
      setActiveId(current)
    }

    const handleScroll = () => {
      if (!rafId) {
        rafId = window.requestAnimationFrame(updateOnScroll)
      }
    }

    handleScroll()
    window.addEventListener('scroll', handleScroll, { passive: true })
    window.addEventListener('resize', handleScroll, { passive: true })
    return () => {
      if (rafId) window.cancelAnimationFrame(rafId)
      window.removeEventListener('scroll', handleScroll)
      window.removeEventListener('resize', handleScroll)
    }
  }, [toc])

  const navItems: Array<{ key: 'privacy' | 'terms'; to: string; label: string }> = [
    {
      key: 'privacy',
      to: `/privacy${langSuffix}`,
      label: lang === 'en' ? 'Privacy Policy' : 'Chính sách bảo mật',
    },
    {
      key: 'terms',
      to: `/terms${langSuffix}`,
      label: lang === 'en' ? 'Terms of Service' : 'Điều khoản sử dụng',
    },
  ]

  return (
    <div className="flex min-h-screen flex-col bg-slate-50 text-slate-800">
      {/* ── Dedicated Sticky Legal Header ── */}
      <header
        className={`sticky top-0 z-40 border-b border-slate-200/80 bg-white/95 backdrop-blur-md transition-shadow duration-200 ${
          scrolled ? 'shadow-[0_6px_24px_-12px_rgba(15,23,42,0.12)]' : 'shadow-none'
        }`}
      >
        <div className="mx-auto flex h-16 max-w-6xl items-center justify-between gap-4 px-4 sm:px-6 lg:px-8">
          <div className="flex items-center gap-8">
            <Link
              to="/"
              className="group inline-flex items-center gap-2 rounded-lg focus:outline-none focus-visible:ring-2 focus-visible:ring-teal-500"
              aria-label="GJob - Trang chủ"
            >
              <GJobLogo className="h-8 w-auto transition-transform duration-200 ease-[cubic-bezier(0.16,1,0.3,1)] group-hover:scale-[1.03]" />
            </Link>

            <nav
              aria-label={lang === 'en' ? 'Legal navigation' : 'Điều hướng trang pháp lý'}
              className="hidden h-16 items-center gap-6 md:flex"
            >
              {navItems.map((item) => {
                const isActive = item.key === activeDoc
                return (
                  <Link
                    key={item.key}
                    to={item.to}
                    aria-current={isActive ? 'page' : undefined}
                    className={`relative flex h-full items-center text-sm font-medium transition-colors duration-200 ${
                      isActive ? 'text-teal-700' : 'text-slate-500 hover:text-slate-900'
                    }`}
                  >
                    {item.label}
                    <span
                      aria-hidden="true"
                      className={`absolute inset-x-0 bottom-0 h-0.5 origin-center rounded-full bg-teal-600 transition-transform duration-300 ease-[cubic-bezier(0.16,1,0.3,1)] ${
                        isActive ? 'scale-x-100' : 'scale-x-0'
                      }`}
                    />
                  </Link>
                )
              })}
            </nav>
          </div>

          {/* Sliding Language Switcher Pill */}
          <div
            role="group"
            aria-label={lang === 'en' ? 'Language selector' : 'Chọn ngôn ngữ'}
            className="relative grid grid-cols-2 items-center rounded-full border border-slate-200/90 bg-slate-100/90 p-0.5 text-xs font-semibold"
          >
            <span
              aria-hidden="true"
              className="pointer-events-none absolute top-0.5 bottom-0.5 left-0.5 w-[calc(50%-2px)] rounded-full bg-white shadow-xs transition-transform duration-300 ease-[cubic-bezier(0.16,1,0.3,1)]"
              style={{
                transform: lang === 'en' ? 'translate3d(100%, 0, 0)' : 'translate3d(0, 0, 0)',
              }}
            />
            <button
              type="button"
              onClick={() => onChangeLang('vi')}
              className={`relative z-10 min-w-[84px] cursor-pointer rounded-full px-3 py-1.5 text-center transition-colors duration-200 ${
                lang === 'vi' ? 'text-teal-700' : 'text-slate-500 hover:text-slate-800'
              }`}
            >
              Tiếng Việt
            </button>
            <button
              type="button"
              onClick={() => onChangeLang('en')}
              className={`relative z-10 min-w-[84px] cursor-pointer rounded-full px-3 py-1.5 text-center transition-colors duration-200 ${
                lang === 'en' ? 'text-teal-700' : 'text-slate-500 hover:text-slate-800'
              }`}
            >
              English
            </button>
          </div>
        </div>

        {/* Mobile Legal Tab Strip */}
        <div className="border-t border-slate-100 bg-white px-4 md:hidden">
          <nav
            aria-label={lang === 'en' ? 'Legal navigation mobile' : 'Điều hướng pháp lý di động'}
            className="mx-auto flex max-w-6xl items-center gap-5"
          >
            {navItems.map((item) => {
              const isActive = item.key === activeDoc
              return (
                <Link
                  key={item.key}
                  to={item.to}
                  aria-current={isActive ? 'page' : undefined}
                  className={`relative py-2.5 text-xs font-semibold transition-colors duration-200 ${
                    isActive ? 'text-teal-700' : 'text-slate-500 hover:text-slate-800'
                  }`}
                >
                  {item.label}
                  <span
                    aria-hidden="true"
                    className={`absolute inset-x-0 bottom-0 h-0.5 origin-center rounded-full bg-teal-600 transition-transform duration-300 ease-[cubic-bezier(0.16,1,0.3,1)] ${
                      isActive ? 'scale-x-100' : 'scale-x-0'
                    }`}
                  />
                </Link>
              )
            })}
          </nav>
        </div>

        {/* Hairline Reading Progress Bar (GPU-only scaleX) */}
        <div
          aria-hidden="true"
          className="pointer-events-none absolute inset-x-0 bottom-0 h-[2px] overflow-hidden bg-transparent"
        >
          <div
            className="h-full w-full origin-left bg-gradient-to-r from-teal-500 to-emerald-500 transition-transform duration-100 ease-out"
            style={{ transform: `scaleX(${readProgress})` }}
          />
        </div>
      </header>

      {/* ── Crisp White Editorial Hero Band ── */}
      <section className="border-b border-slate-200/80 bg-white">
        <div
          key={`hero-${transitionKey}`}
          className="motion-legal-enter mx-auto max-w-6xl px-4 py-9 sm:px-6 sm:py-12 lg:px-8"
        >
          <div className="inline-flex items-center rounded-full bg-teal-50 px-3 py-1 text-[11px] font-bold uppercase tracking-wider text-teal-700 ring-1 ring-inset ring-teal-200/70">
            {eyebrow}
          </div>
          <h1 className="mt-4 text-3xl font-semibold tracking-tight text-slate-900 sm:text-4xl">
            {title}
          </h1>
          <p className="mt-3 max-w-3xl text-sm leading-relaxed text-slate-600 sm:text-base">
            {subtitle}
          </p>

          <dl className="mt-6 flex flex-wrap items-center gap-x-8 gap-y-2 border-t border-slate-100 pt-5 text-xs sm:text-sm">
            {meta.map((item) => (
              <div key={item.label} className="flex items-center gap-1.5">
                <dt className="font-semibold text-slate-800">{item.label}:</dt>
                <dd className="text-slate-500">
                  {item.href ? (
                    <a
                      href={item.href}
                      className="font-medium text-teal-700 transition-colors duration-150 hover:text-teal-900 hover:underline"
                    >
                      {item.value}
                    </a>
                  ) : (
                    item.value
                  )}
                </dd>
              </div>
            ))}
          </dl>
        </div>
      </section>

      {/* ── Two-Column Document Body ── */}
      <main className="mx-auto w-full max-w-6xl flex-1 px-4 py-8 sm:px-6 sm:py-10 lg:px-8">
        <div className="flex flex-col gap-6 lg:flex-row lg:items-start lg:gap-8">
          {/* Left Column: Sticky Quick TOC */}
          <aside className="lg:sticky lg:top-24 lg:w-64 lg:shrink-0">
            <div className="rounded-2xl border border-slate-200/80 bg-white p-4 shadow-[0_1px_2px_rgba(15,23,42,0.03)] sm:p-5">
              <p className="mb-3 text-[11px] font-bold uppercase tracking-wider text-slate-400">
                {lang === 'en' ? 'On this page' : 'Mục lục nhanh'}
              </p>
              <nav aria-label={lang === 'en' ? 'Table of contents' : 'Mục lục nhanh'}>
                <ul key={`toc-${transitionKey}`} className="motion-legal-toc-enter space-y-1">
                  {toc.map((item) => {
                    const isActive = currentActiveId === item.id
                    return (
                      <li key={item.id}>
                        <a
                          href={`#${item.id}`}
                          onClick={(e) => {
                            e.preventDefault()
                            const target = document.getElementById(item.id)
                            if (target) {
                              programmaticScrollUntilRef.current = Date.now() + 650
                              setActiveId(item.id)
                              target.scrollIntoView({ behavior: 'smooth', block: 'start' })
                              window.history.replaceState(null, '', `#${item.id}`)
                            }
                          }}
                          className={`block rounded-lg border-l-2 px-3 py-1.5 text-[13px] leading-snug transition-[background-color,color,border-color,transform] duration-200 ease-[cubic-bezier(0.16,1,0.3,1)] ${
                            isActive
                              ? 'translate-x-0.5 border-teal-600 bg-teal-50/85 font-semibold text-teal-800'
                              : 'border-transparent text-slate-600 hover:translate-x-0.5 hover:bg-slate-50 hover:text-slate-900'
                          }`}
                        >
                          {item.label}
                        </a>
                      </li>
                    )
                  })}
                </ul>
              </nav>
            </div>
          </aside>

          {/* Right Column: Main Legal Content Card */}
          <article className="min-w-0 flex-1 rounded-2xl border border-slate-200/80 bg-white px-6 py-7 shadow-[0_1px_2px_rgba(15,23,42,0.03)] sm:px-10 sm:py-9">
            <div
              key={`body-${transitionKey}`}
              className="motion-legal-enter divide-y divide-slate-100 text-[15px] leading-[1.7] text-slate-700"
            >
              {children}
            </div>
          </article>
        </div>
      </main>

      {/* ── Minimalist Legal Footer ── */}
      <footer className="border-t border-slate-200/80 bg-white">
        <div className="mx-auto flex max-w-6xl flex-col items-center justify-between gap-3 px-4 py-6 text-xs text-slate-500 sm:flex-row sm:px-6 lg:px-8">
          <p>&copy; {new Date().getFullYear()} GJob Platform.</p>
          <div className="flex flex-wrap items-center justify-center gap-x-5 gap-y-2">
            <Link to="/" className="transition-colors duration-150 hover:text-slate-900">
              {lang === 'en' ? 'Home' : 'Trang chủ'}
            </Link>
            <Link to={`/privacy${langSuffix}`} className="transition-colors duration-150 hover:text-slate-900">
              {lang === 'en' ? 'Privacy Policy' : 'Chính sách bảo mật'}
            </Link>
            <Link to={`/terms${langSuffix}`} className="transition-colors duration-150 hover:text-slate-900">
              {lang === 'en' ? 'Terms of Service' : 'Điều khoản sử dụng'}
            </Link>
            <a
              href="mailto:hiepbosv2@gmail.com"
              className="font-medium text-teal-700 transition-colors duration-150 hover:text-teal-900 hover:underline"
            >
              hiepbosv2@gmail.com
            </a>
          </div>
        </div>
      </footer>
    </div>
  )
}

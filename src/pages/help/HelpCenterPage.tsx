import {
  ArrowRight,
  ChevronRight,
  Search,
  X,
} from 'lucide-react'
import { useMemo, useState } from 'react'
import { Link, useSearchParams } from 'react-router-dom'
import GJobLogo from '../../components/brand/GJobLogo'
import {
  getDefaultCategorySlug,
  getHelpCategoriesByAudience,
  searchHelpArticles,
  type HelpArticle,
  type HelpAudience,
} from '../../data/helpCenterData'

export type HelpCenterPageProps = {
  audience?: HelpAudience
}

export default function HelpCenterPage({ audience = 'candidate' }: HelpCenterPageProps) {
  const [searchParams, setSearchParams] = useSearchParams()
  const categoryParam = searchParams.get('category')
  const searchQuery = searchParams.get('q') || ''

  const isRecruiter = audience === 'recruiter'
  const activeCategories = useMemo(() => {
    return getHelpCategoriesByAudience(audience)
  }, [audience])

  const defaultSlug = getDefaultCategorySlug(audience)
  const selectedCategorySlug =
    categoryParam && activeCategories.some((c) => c.slug === categoryParam)
      ? categoryParam
      : defaultSlug

  const [expandedArticleId, setExpandedArticleId] = useState<string | null>(null)

  const selectedCategory = useMemo(() => {
    return activeCategories.find((c) => c.slug === selectedCategorySlug) || activeCategories[0]
  }, [activeCategories, selectedCategorySlug])

  const searchResults = useMemo(() => {
    return searchHelpArticles(searchQuery, audience)
  }, [searchQuery, audience])

  const handleSelectCategory = (slug: string) => {
    setExpandedArticleId(null)
    setSearchParams(
      (prev) => {
        const next = new URLSearchParams(prev)
        next.set('category', slug)
        next.delete('q')
        return next
      },
      { replace: true }
    )
  }

  const handleSearchChange = (value: string) => {
    setSearchParams(
      (prev) => {
        const next = new URLSearchParams(prev)
        if (value.trim()) {
          next.set('q', value.trim())
        } else {
          next.delete('q')
        }
        return next
      },
      { replace: true }
    )
  }

  const handleClearSearch = () => {
    setSearchParams(
      (prev) => {
        const next = new URLSearchParams(prev)
        next.delete('q')
        return next
      },
      { replace: true }
    )
  }

  const toggleArticle = (id: string) => {
    setExpandedArticleId((current) => (current === id ? null : id))
  }

  const isSearching = searchQuery.trim().length > 0

  return (
    <div className="flex min-h-screen flex-col bg-[#f4f5f5]">
      {/* Standalone Minimalist Logo Header */}
      <header className="border-b border-gray-200/80 bg-white">
        <div className="mx-auto flex h-16 max-w-6xl items-center px-4 sm:px-6 lg:px-8">
          <Link
            to={isRecruiter ? '/recruiter' : '/'}
            aria-label={isRecruiter ? 'Recruiter Center GJob' : 'Trang chủ GJob'}
            className="inline-flex items-center gap-2.5"
          >
            <GJobLogo palette={isRecruiter ? 'monochrome' : 'brand'} className="h-9 w-auto" />
          </Link>
        </div>
      </header>

      <div className="mx-auto w-full max-w-6xl flex-1 px-4 pb-16 pt-6 sm:px-6 sm:pb-20 sm:pt-8 lg:px-8">
        {/* Mobile Horizontal Category Tabs */}
        <div className="lg:hidden mb-5">
          <div className="flex gap-2 overflow-x-auto pb-2 scrollbar-none">
            {activeCategories.map((cat) => {
              const isActive = !isSearching && selectedCategorySlug === cat.slug
              return (
                <button
                  key={cat.id}
                  type="button"
                  onClick={() => handleSelectCategory(cat.slug)}
                  className={`shrink-0 rounded-md px-3.5 py-2 text-xs font-medium transition-all ${
                    isActive
                      ? isRecruiter
                        ? 'bg-[#1C1C1C] text-white shadow-xs'
                        : 'bg-[#15999B] text-white shadow-xs'
                      : 'bg-white text-gray-700 border border-gray-200/80 hover:bg-gray-50'
                  }`}
                >
                  {cat.title}
                </button>
              )
            })}
          </div>
        </div>

        {/* Main 2-Column Minimalist Grid (100% pure TopCV layout) */}
        <div className="grid grid-cols-12 gap-6 lg:gap-8 items-start">
          {/* Left Column: Categories Sidebar (Desktop) */}
          <aside className="hidden lg:block lg:col-span-4 xl:col-span-3">
            <div className="rounded-xl bg-white shadow-2xs border border-gray-100/90 overflow-hidden">
              <div className="px-6 pt-5 pb-3">
                <h2
                  className={`text-base sm:text-lg font-bold ${
                    isRecruiter ? 'text-[#1C1C1C]' : 'text-[#15999B]'
                  }`}
                >
                  Chuyên mục
                </h2>
              </div>
              <nav aria-label="Chuyên mục hỗ trợ" className="flex flex-col pb-3">
                {activeCategories.map((cat) => {
                  const isActive = !isSearching && selectedCategorySlug === cat.slug
                  return (
                    <button
                      key={cat.id}
                      type="button"
                      onClick={() => handleSelectCategory(cat.slug)}
                      className={`w-full text-left px-6 py-3.5 text-sm sm:text-[15px] transition-colors cursor-pointer ${
                        isActive
                          ? isRecruiter
                            ? 'bg-slate-100 text-[#1C1C1C] font-semibold border-l-4 border-[#1C1C1C]'
                            : 'bg-teal-50/90 text-[#15999B] font-semibold border-l-4 border-[#15999B]'
                          : isRecruiter
                            ? 'text-gray-700 hover:text-[#1C1C1C] hover:bg-gray-50/70 font-normal border-l-4 border-transparent'
                            : 'text-gray-700 hover:text-[#15999B] hover:bg-gray-50/70 font-normal border-l-4 border-transparent'
                      }`}
                    >
                      {cat.title}
                    </button>
                  )
                })}
              </nav>
            </div>
          </aside>

          {/* Right Column: Search + Content */}
          <main className="col-span-12 lg:col-span-8 xl:col-span-9 space-y-5">
            {/* Real-time Search Box */}
            <div className="relative w-full">
              <Search
                size={18}
                className="pointer-events-none absolute left-4 top-1/2 -translate-y-1/2 text-gray-400"
                aria-hidden="true"
              />
              <input
                type="text"
                value={searchQuery}
                onChange={(e) => handleSearchChange(e.target.value)}
                placeholder="Tìm kiếm câu hỏi..."
                className={`w-full rounded-xl border border-gray-200/90 bg-white py-3.5 pl-11 pr-10 text-sm text-gray-800 placeholder-gray-400 shadow-2xs focus:outline-none focus:ring-1 transition-all ${
                  isRecruiter
                    ? 'focus:border-[#1C1C1C] focus:ring-[#1C1C1C]'
                    : 'focus:border-[#15999B] focus:ring-[#15999B]'
                }`}
              />
              {searchQuery && (
                <button
                  type="button"
                  onClick={handleClearSearch}
                  aria-label="Xóa từ khóa tìm kiếm"
                  className="absolute right-3 top-1/2 -translate-y-1/2 rounded-full p-1 text-gray-400 hover:bg-gray-100 hover:text-gray-700 transition-colors"
                >
                  <X size={16} />
                </button>
              )}
            </div>

            {/* Title */}
            <div className="pt-1 pb-1">
              <h1 className="text-xl sm:text-2xl font-bold text-slate-800 tracking-tight font-[Plus_Jakarta_Sans,sans-serif]">
                {isSearching ? `Kết quả tìm kiếm cho: "${searchQuery}"` : selectedCategory.title}
              </h1>
            </div>

            {/* Articles List / Search Results */}
            {isSearching ? (
              <div className="space-y-3">
                {searchResults.length === 0 ? (
                  <div className="rounded-xl bg-white border border-dashed border-gray-200 p-8 text-center space-y-3">
                    <p className="text-sm font-semibold text-gray-800">Không tìm thấy câu hỏi phù hợp</p>
                    <p className="text-xs text-gray-500 max-w-md mx-auto">
                      {isRecruiter
                        ? 'Vui lòng thử lại với từ khóa khác như "đăng tin", "kiểm duyệt", "hồ sơ công ty", "gói dịch vụ", hoặc chọn chuyên mục bên trái.'
                        : 'Vui lòng thử lại với từ khóa khác như "tìm việc", "tạo cv", "an toàn", hoặc chọn chuyên mục bên trái.'}
                    </p>
                    <button
                      type="button"
                      onClick={handleClearSearch}
                      className={`inline-flex items-center gap-1.5 rounded-md px-4 py-2 text-xs font-semibold text-white shadow-2xs transition-colors ${
                        isRecruiter ? 'bg-[#1C1C1C] hover:bg-black' : 'bg-[#15999B] hover:bg-[#117D7F]'
                      }`}
                    >
                      Xem tất cả chuyên mục
                    </button>
                  </div>
                ) : (
                  searchResults.map(({ article, category }) => (
                    <ArticleAccordionItem
                      key={article.id}
                      article={article}
                      isRecruiter={isRecruiter}
                      categoryName={category.title}
                      isExpanded={expandedArticleId === article.id}
                      onToggle={() => toggleArticle(article.id)}
                    />
                  ))
                )}
              </div>
            ) : (
              <div className="space-y-3">
                {selectedCategory.articles.map((article) => (
                  <ArticleAccordionItem
                    key={article.id}
                    article={article}
                    isRecruiter={isRecruiter}
                    isExpanded={expandedArticleId === article.id}
                    onToggle={() => toggleArticle(article.id)}
                  />
                ))}
              </div>
            )}
          </main>
        </div>
      </div>

      {/* Minimalist Copyright Footer */}
      <footer className="bg-[#1e293b] py-4 text-center text-xs text-slate-300">
        &copy; {new Date().getFullYear()} GJob Platform. Bản quyền được bảo lưu.
      </footer>
    </div>
  )
}

function ArticleAccordionItem({
  article,
  isRecruiter,
  categoryName,
  isExpanded,
  onToggle,
}: {
  article: HelpArticle
  isRecruiter: boolean
  categoryName?: string
  isExpanded: boolean
  onToggle: () => void
}) {
  const contentId = `help-article-${article.id}`
  const triggerId = `help-trigger-${article.id}`

  return (
    <div className="rounded-xl border border-gray-100/90 bg-white shadow-2xs hover:border-gray-200 transition-colors overflow-hidden">
      <button
        type="button"
        id={triggerId}
        aria-expanded={isExpanded}
        aria-controls={contentId}
        onClick={onToggle}
        className={`flex w-full items-center justify-between gap-4 px-5 py-4 text-left transition-colors hover:bg-gray-50/50 cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-inset ${
          isRecruiter ? 'focus-visible:ring-[#1C1C1C]' : 'focus-visible:ring-[#49BBBD]'
        }`}
      >
        <div className="flex-1">
          {categoryName && (
            <span
              className={`inline-block text-[11px] font-semibold px-2 py-0.5 rounded mb-1 ${
                isRecruiter
                  ? 'text-[#1C1C1C] bg-slate-100'
                  : 'text-[#15999B] bg-teal-50'
              }`}
            >
              {categoryName}
            </span>
          )}
          <span className="text-[15px] text-slate-800 font-semibold leading-relaxed block">
            {article.title}
          </span>
        </div>
        <ChevronRight
          size={16}
          className={`shrink-0 text-gray-400 transition-transform duration-200 ${
            isExpanded ? (isRecruiter ? 'rotate-90 text-[#1C1C1C]' : 'rotate-90 text-[#15999B]') : ''
          }`}
          aria-hidden="true"
        />
      </button>

      <div
        id={contentId}
        role="region"
        aria-labelledby={triggerId}
        aria-hidden={!isExpanded}
        data-open={isExpanded ? 'true' : 'false'}
        className="motion-accordion-panel"
      >
        <div>
          <div className="border-t border-gray-100 bg-gray-50/30 px-5 py-4 space-y-3 text-sm text-gray-700 leading-relaxed">
            <p>{article.content}</p>

            {article.bullets && article.bullets.length > 0 && (
              <ul className="list-disc pl-5 space-y-1.5 text-gray-600">
                {article.bullets.map((bullet, idx) => (
                  <li key={idx}>{bullet}</li>
                ))}
              </ul>
            )}

            {article.note && (
              <div className="p-3 bg-amber-50/90 border border-amber-200/60 text-amber-900 rounded-md text-xs font-medium">
                {article.note}
              </div>
            )}

            {article.actionLink && (
              <div className="pt-1">
                <Link
                  to={article.actionLink.url}
                  tabIndex={isExpanded ? undefined : -1}
                  className={`inline-flex items-center gap-1 text-xs font-semibold hover:underline ${
                    isRecruiter ? 'text-[#1C1C1C] hover:text-black' : 'text-[#15999B] hover:text-[#117D7F]'
                  }`}
                >
                  <span>{article.actionLink.text}</span>
                  <ArrowRight size={13} aria-hidden="true" />
                </Link>
              </div>
            )}
          </div>
        </div>
      </div>
    </div>
  )
}

import { useSearchParams } from 'react-router-dom'

export type LegalLang = 'vi' | 'en'

export function useLegalLang(): [LegalLang, (next: LegalLang) => void] {
  const [searchParams, setSearchParams] = useSearchParams()
  const raw = searchParams.get('lang')
  const lang: LegalLang = raw === 'en' ? 'en' : 'vi'

  const setLang = (next: LegalLang) => {
    const nextParams = new URLSearchParams(searchParams)
    if (next === 'vi') {
      nextParams.delete('lang')
    } else {
      nextParams.set('lang', 'en')
    }
    setSearchParams(nextParams, { replace: true })
  }

  return [lang, setLang]
}

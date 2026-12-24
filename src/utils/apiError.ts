import axios from 'axios'
import { CVDateValidationError } from './cvDate'

export type NormalizedApiError = {
  isAxios: boolean
  isNetworkError: boolean
  isTimeout: boolean
  status: number | null
  code: string
  message: string
  detailLower: string
  feature: string | null
  retryAfterSeconds: number | null
}

/**
 * Single normalized extractor for FastAPI HTTP errors, structured DomainErrors
 * (`{"detail": {"code", "message", ...}}`), and network/timeout failures.
 */
export function normalizeApiError(error: unknown): NormalizedApiError {
  if (!axios.isAxiosError(error)) {
    return {
      isAxios: false,
      isNetworkError: false,
      isTimeout: false,
      status: null,
      code: '',
      message: error instanceof Error ? error.message : '',
      detailLower: '',
      feature: null,
      retryAfterSeconds: null,
    }
  }

  const isTimeout = error.code === 'ECONNABORTED'
  if (!error.response) {
    return {
      isAxios: true,
      isNetworkError: true,
      isTimeout,
      status: null,
      code: '',
      message: '',
      detailLower: '',
      feature: null,
      retryAfterSeconds: null,
    }
  }

  const status = error.response.status ?? null
  const data: unknown = error.response.data
  let code = ''
  let message = ''
  let feature: string | null = null
  let retryAfterSeconds: number | null = null

  if (data && typeof data === 'object' && 'detail' in data) {
    const detail = (data as { detail: unknown }).detail
    if (typeof detail === 'string') {
      message = detail.trim()
    } else if (detail && typeof detail === 'object') {
      const obj = detail as Record<string, unknown>
      if (typeof obj.code === 'string') code = obj.code
      if (typeof obj.message === 'string') message = obj.message.trim()
      if (typeof obj.feature === 'string') feature = obj.feature
      if (typeof obj.retry_after_seconds === 'number') {
        retryAfterSeconds = obj.retry_after_seconds
      }
    }
  }

  const retryHeader = error.response.headers?.['retry-after']
  if (retryAfterSeconds === null && typeof retryHeader === 'string') {
    const parsed = Number.parseInt(retryHeader, 10)
    if (Number.isFinite(parsed) && parsed > 0) retryAfterSeconds = parsed
  }

  return {
    isAxios: true,
    isNetworkError: false,
    isTimeout,
    status,
    code,
    message,
    detailLower: message.toLowerCase(),
    feature,
    retryAfterSeconds,
  }
}

export function getApiErrorStatus(error: unknown): number | null {
  return normalizeApiError(error).status
}

export function getApiErrorCode(error: unknown): string {
  return normalizeApiError(error).code
}

function getApiErrorDetail(error: unknown): string {
  return normalizeApiError(error).detailLower
}

export function getApiErrorMessage(error: unknown, fallback: string): string {
  const norm = normalizeApiError(error)
  if (!norm.isAxios) return fallback
  if (norm.isNetworkError) return 'Không thể kết nối tới máy chủ. Vui lòng thử lại.'
  if (norm.message) return norm.message
  if (norm.status === 429) return 'Bạn đang thao tác quá nhanh. Vui lòng thử lại sau ít giây.'
  return fallback
}

type StatusMessageMap = {
  network?: string
  unauthorized?: string
  forbidden?: string
  notFound?: string
  conflict?: string | ((norm: NormalizedApiError) => string)
  unprocessable?: string
  rateLimited?: string
  serviceUnavailable?: string
  serverError?: string
  fallback: string
}

function resolveMappedApiMessage(error: unknown, map: StatusMessageMap): string {
  const norm = normalizeApiError(error)
  if (!norm.isAxios || norm.isNetworkError || norm.status === null) {
    return map.network ?? 'Không thể kết nối tới máy chủ. Vui lòng thử lại.'
  }
  if (norm.status === 401) return map.unauthorized ?? 'Phiên đăng nhập đã hết hạn.'
  if (norm.status === 403) return map.forbidden ?? 'Bạn không có quyền thực hiện thao tác này.'
  if (norm.status === 404 && map.notFound) return map.notFound
  if (norm.status === 409 && map.conflict) {
    return typeof map.conflict === 'function' ? map.conflict(norm) : map.conflict
  }
  if (norm.status === 422 && map.unprocessable) return map.unprocessable
  if (norm.status === 429) {
    return (
      norm.message ||
      map.rateLimited ||
      'Bạn đang thao tác quá nhanh. Vui lòng thử lại sau ít giây.'
    )
  }
  if (norm.status === 503 && map.serviceUnavailable) return map.serviceUnavailable
  if (norm.status >= 500) return map.serverError ?? 'Máy chủ đang gặp sự cố. Vui lòng thử lại.'
  return map.fallback
}

export function recruiterErrorMessage(error: unknown): string {
  return resolveMappedApiMessage(error, {
    network: 'Không thể kết nối tới máy chủ.',
    forbidden: 'Bạn không có quyền truy cập trang này.',
    notFound: 'Không tìm thấy thông tin nhà tuyển dụng.',
    unprocessable: 'Thông tin hồ sơ không hợp lệ.',
    serverError: 'Đã xảy ra lỗi máy chủ.',
    fallback: 'Không thể tải thông tin. Vui lòng thử lại.',
  })
}

export function recruiterJobErrorMessage(error: unknown): string {
  const norm = normalizeApiError(error)
  if (norm.code === 'RECRUITER_PROFILE_INCOMPLETE') {
    return 'Hãy hoàn thiện hồ sơ công ty trước khi đăng tin tuyển dụng.'
  }
  return resolveMappedApiMessage(error, {
    network: 'Không thể kết nối tới máy chủ.',
    notFound: 'Không tìm thấy tin tuyển dụng.',
    conflict: 'Không thể thực hiện thao tác với trạng thái hiện tại.',
    unprocessable: 'Thông tin tin tuyển dụng không hợp lệ. Vui lòng kiểm tra lại các trường.',
    serverError: 'Máy chủ đang gặp sự cố.',
    fallback: 'Không thể xử lý yêu cầu. Vui lòng thử lại.',
  })
}

export function recruiterApplicationErrorMessage(
  error: unknown,
  context: 'list' | 'detail' | 'action',
): string {
  return resolveMappedApiMessage(error, {
    unauthorized: 'Phiên đăng nhập đã hết hạn. Vui lòng đăng nhập lại.',
    forbidden: 'Bạn không có quyền truy cập dữ liệu này.',
    notFound:
      context === 'detail'
        ? 'Không tìm thấy đơn ứng tuyển hoặc bạn không có quyền truy cập.'
        : 'Không tìm thấy dữ liệu ứng viên.',
    conflict: 'Trạng thái đơn ứng tuyển đã thay đổi.',
    unprocessable: 'Yêu cầu không hợp lệ. Vui lòng kiểm tra lại dữ liệu.',
    fallback:
      context === 'list'
        ? 'Không thể tải danh sách ứng viên.'
        : 'Không thể xử lý yêu cầu. Vui lòng thử lại.',
  })
}

export function adminDashboardErrorMessage(error: unknown): string {
  return resolveMappedApiMessage(error, {
    network: 'Không thể kết nối tới máy chủ.',
    forbidden: 'Bạn không có quyền truy cập dữ liệu tổng quan.',
    serverError: 'Máy chủ đang gặp sự cố.',
    fallback: 'Không thể tải dữ liệu tổng quan.',
  })
}

export function subscriptionErrorMessage(
  error: unknown,
  context: 'list' | 'plan' | 'grant' | 'revoke' | 'self',
): string {
  return resolveMappedApiMessage(error, {
    unauthorized: 'Phiên đăng nhập đã hết hạn. Vui lòng đăng nhập lại.',
    notFound:
      context === 'self'
        ? 'Không tìm thấy thông tin gói của tài khoản.'
        : 'Gói dịch vụ hoặc nhà tuyển dụng không còn tồn tại.',
    conflict: () => {
      if (context === 'revoke') return 'Gói của nhà tuyển dụng đã thay đổi hoặc đã được thu hồi. Hãy tải lại dữ liệu.'
      if (context === 'grant') return 'Không thể cấp gói do dữ liệu hiện tại đã thay đổi. Hãy tải lại và thử lại.'
      return 'Mã gói đã tồn tại hoặc dữ liệu gói đã thay đổi.'
    },
    unprocessable: 'Thông tin gói dịch vụ chưa hợp lệ. Vui lòng kiểm tra lại.',
    fallback:
      context === 'list'
        ? 'Không thể tải dữ liệu quản lý gói dịch vụ.'
        : context === 'self'
          ? 'Không thể tải thông tin gói hiện tại.'
          : 'Không thể hoàn tất thao tác với gói dịch vụ.',
  })
}

export function paymentErrorMessage(
  error: unknown,
  context: 'create' | 'read' | 'cancel',
): string {
  return resolveMappedApiMessage(error, {
    unauthorized: 'Phiên đăng nhập đã hết hạn. Vui lòng đăng nhập lại.',
    forbidden: 'Bạn không có quyền sử dụng chức năng thanh toán này.',
    notFound:
      context === 'create'
        ? 'Gói dịch vụ không còn tồn tại.'
        : 'Không tìm thấy đơn thanh toán này.',
    conflict:
      context === 'cancel'
        ? 'Đơn không còn ở trạng thái chờ nên không thể hủy.'
        : 'Gói hiện tại hoặc đơn thanh toán đã thay đổi. Vui lòng tải lại và thử lại.',
    unprocessable: 'Gói này hiện không thể đăng ký trực tuyến.',
    serviceUnavailable: 'Kênh thanh toán chưa được cấu hình. Vui lòng liên hệ quản trị viên.',
    serverError: 'Hệ thống thanh toán đang gặp sự cố. Vui lòng thử lại sau.',
    fallback: 'Không thể hoàn tất yêu cầu thanh toán.',
  })
}

export function isFeatureNotIncludedError(error: unknown, feature: string): boolean {
  const norm = normalizeApiError(error)
  return norm.status === 403 && norm.code === 'FEATURE_NOT_INCLUDED' && norm.feature === feature
}

export function adminJobErrorMessage(
  error: unknown,
  context: 'list' | 'detail' | 'action',
): string {
  return resolveMappedApiMessage(error, {
    notFound: context === 'detail' ? 'Tin tuyển dụng không còn tồn tại.' : undefined,
    conflict: 'Tin tuyển dụng đã thay đổi trạng thái. Vui lòng tải lại dữ liệu.',
    fallback:
      context === 'list'
        ? 'Không thể tải danh sách tin tuyển dụng.'
        : 'Không thể tải dữ liệu tin tuyển dụng.',
  })
}

export function adminUserErrorMessage(
  error: unknown,
  context: 'list' | 'detail' | 'activate' | 'deactivate',
): string {
  return resolveMappedApiMessage(error, {
    notFound: 'Người dùng không còn tồn tại.',
    conflict: ({ detailLower }) => {
      if (detailLower.includes('last active admin')) {
        return 'Không thể vô hiệu hóa quản trị viên hoạt động cuối cùng.'
      }
      if (detailLower.includes('chính mình')) {
        return 'Bạn không thể vô hiệu hóa tài khoản của chính mình.'
      }
      if (context === 'activate') return 'Tài khoản đã ở trạng thái hoạt động.'
      if (context === 'deactivate') return 'Tài khoản đã bị vô hiệu hóa.'
      return 'Trạng thái tài khoản đã thay đổi. Vui lòng tải lại dữ liệu.'
    },
    fallback:
      context === 'list'
        ? 'Không thể tải danh sách người dùng.'
        : 'Không thể tải thông tin người dùng.',
  })
}

export function adminCVTemplateErrorMessage(
  error: unknown,
  context: 'list' | 'detail' | 'form' | 'action',
): string {
  return resolveMappedApiMessage(error, {
    notFound: context === 'detail' ? 'Mẫu CV không còn tồn tại.' : 'Không tìm thấy mẫu CV.',
    conflict: ({ detailLower }) => {
      if (detailLower.includes('layout') || detailLower.includes('bố cục')) {
        return 'Mẫu CV đang được sử dụng nên không thể thay đổi bố cục.'
      }
      if (detailLower.includes('inactive') || detailLower.includes('không hoạt động')) {
        return 'Chỉ có thể đánh dấu nổi bật cho mẫu CV đang hoạt động.'
      }
      return 'Trạng thái mẫu CV đã thay đổi. Vui lòng tải lại dữ liệu.'
    },
    unprocessable: 'Thông tin mẫu CV không hợp lệ. Vui lòng kiểm tra lại các trường.',
    fallback:
      context === 'list'
        ? 'Không thể tải danh sách mẫu CV.'
        : 'Không thể xử lý yêu cầu mẫu CV.',
  })
}

export function adminAuditErrorMessage(
  error: unknown,
  context: 'list' | 'detail',
  resource: 'application' | 'cv',
): string {
  const label = resource === 'application' ? 'đơn ứng tuyển' : 'CV ứng viên'
  return resolveMappedApiMessage(error, {
    forbidden: 'Bạn không có quyền truy cập dữ liệu này.',
    notFound:
      context === 'detail'
        ? `${label.charAt(0).toUpperCase()}${label.slice(1)} không còn tồn tại.`
        : `Không tìm thấy ${label}.`,
    fallback:
      context === 'list'
        ? `Không thể tải danh sách ${label}.`
        : `Không thể tải thông tin ${label}.`,
  })
}

export function candidateApplicationErrorMessage(
  error: unknown,
  context: 'list' | 'detail' | 'withdraw',
): string {
  return resolveMappedApiMessage(error, {
    unauthorized: 'Phiên đăng nhập đã hết hạn. Vui lòng đăng nhập lại.',
    forbidden: 'Bạn không có quyền truy cập dữ liệu này.',
    notFound: context === 'detail' ? 'Đơn ứng tuyển không còn tồn tại.' : 'Không tìm thấy đơn ứng tuyển.',
    conflict:
      context === 'withdraw'
        ? 'Đơn ứng tuyển đã thay đổi trạng thái và không thể rút. Vui lòng tải lại dữ liệu mới nhất.'
        : 'Dữ liệu đơn ứng tuyển đã thay đổi. Vui lòng thử lại.',
    unprocessable: 'Yêu cầu không hợp lệ. Vui lòng kiểm tra lại dữ liệu.',
    fallback:
      context === 'list'
        ? 'Không thể tải danh sách đơn ứng tuyển.'
        : 'Không thể xử lý yêu cầu. Vui lòng thử lại.',
  })
}

export function savedJobErrorMessage(
  error: unknown,
  context: 'list' | 'status' | 'save' | 'unsave',
): string {
  return resolveMappedApiMessage(error, {
    unauthorized: 'Phiên đăng nhập đã hết hạn. Vui lòng đăng nhập lại.',
    forbidden: 'Chỉ ứng viên mới có thể lưu việc làm.',
    notFound: 'Tin tuyển dụng không còn tồn tại.',
    conflict: 'Tin tuyển dụng này hiện không thể lưu.',
    fallback:
      context === 'list'
        ? 'Không thể tải danh sách việc làm đã lưu.'
        : context === 'status'
          ? 'Không thể kiểm tra trạng thái lưu.'
          : context === 'save'
            ? 'Không thể lưu việc làm.'
            : 'Không thể bỏ lưu việc làm.',
  })
}

export type CVExtractionErrorKind =
  | 'not-found'
  | 'conflict'
  | 'invalid'
  | 'document'
  | 'rate-limit'
  | 'provider'
  | 'network'
  | 'unknown'

export function cvExtractionError(error: unknown): { kind: CVExtractionErrorKind; message: string } {
  if (error instanceof CVDateValidationError || error instanceof TypeError) {
    return {
      kind: 'invalid',
      message: 'Một số trường ngày tháng chưa đúng định dạng. Vui lòng kiểm tra lại.',
    }
  }
  const norm = normalizeApiError(error)
  if (!norm.isAxios) {
    return {
      kind: 'unknown',
      message: 'Không thể chuẩn bị dữ liệu CV để lưu. Nội dung bạn đang chỉnh sửa vẫn được giữ nguyên.',
    }
  }
  if (norm.isTimeout) {
    return {
      kind: 'network',
      message: 'Hệ thống vẫn có thể đang xử lý CV. Hãy mở lại CV để kiểm tra trạng thái mới nhất.',
    }
  }
  const status = norm.status
  const detail = getApiErrorDetail(error)
  const code = norm.code
  const extractionMessage = cvExtractionFailureMessage(code)
  if (extractionMessage) return { kind: 'provider', message: extractionMessage }
  if (status === 504) {
    return {
      kind: 'provider',
      message:
        'Quá trình phân tích CV mất quá nhiều thời gian. Tệp của bạn vẫn được lưu; hãy kiểm tra trạng thái trước khi thử lại.',
    }
  }
  if (status === 429 || code === 'RATE_LIMITED') {
    return {
      kind: 'rate-limit',
      message: norm.message || 'Bạn đang yêu cầu phân tích CV quá nhanh. Vui lòng thử lại sau ít giây.',
    }
  }
  if (code === 'AI_RATE_LIMITED' || (status === 503 && detail.includes('rate limited'))) {
    return { kind: 'rate-limit', message: 'Chưa thể xử lý CV lúc này. Bạn có thể thử lại sau.' }
  }
  if (status === 404) return { kind: 'not-found', message: 'CV chưa có thông tin sẵn sàng.' }
  if (status === 409) {
    return {
      kind: 'conflict',
      message: 'Thông tin CV đã thay đổi. Hãy tải bản mới nhất trước khi lưu.',
    }
  }
  if (status === 422) {
    const isDocumentError =
      detail.includes('document') ||
      detail.includes('extract') ||
      detail.includes('tệp') ||
      detail.includes('file')
    return isDocumentError
      ? {
          kind: 'document',
          message: 'Không thể đọc nội dung CV. Vui lòng kiểm tra tệp và thử lại.',
        }
      : {
          kind: 'invalid',
          message: 'Một số thông tin chưa hợp lệ. Hãy kiểm tra các phần được đánh dấu.',
        }
  }
  if (status === 502 || status === 503) {
    return { kind: 'provider', message: 'Chưa thể xử lý CV lúc này. Bạn có thể thử lại sau.' }
  }
  if (status === null) {
    return {
      kind: 'network',
      message: 'Không thể kết nối tới máy chủ. Nội dung đang hiển thị vẫn được giữ nguyên.',
    }
  }
  return {
    kind: 'unknown',
    message: status >= 500 ? 'Máy chủ đang gặp sự cố. Vui lòng thử lại.' : 'Không thể xử lý yêu cầu lúc này.',
  }
}

export function cvExtractionFailureMessage(code: string | null | undefined): string | undefined {
  if (code === 'AI_CONTEXT_BUDGET_EXCEEDED' || code === 'AI_CONTEXT_LIMIT_EXCEEDED') {
    return 'Nội dung CV vượt quá phạm vi xử lý an toàn hiện tại. Tệp của bạn vẫn được lưu.'
  }
  if (code === 'AI_PROVIDER_TIMEOUT' || code === 'AI_OPERATION_DEADLINE_EXCEEDED') {
    return 'Quá trình phân tích CV mất quá nhiều thời gian. Tệp của bạn vẫn được lưu; hãy kiểm tra trạng thái trước khi thử lại.'
  }
  if (code === 'AI_OUTPUT_BUDGET_EXCEEDED') {
    return 'AI chưa tạo được kết quả CV hoàn chỉnh trong giới hạn xử lý. Không có dữ liệu phân tích dở dang được sử dụng.'
  }
  if (['AI_JSON_INVALID', 'AI_SCHEMA_INVALID', 'AI_CORRECTION_FAILED'].includes(code ?? '')) {
    return 'AI trả về dữ liệu CV chưa hợp lệ. Tệp của bạn vẫn được lưu an toàn.'
  }
  if (code === 'AI_TOKEN_ACCOUNTING_UNAVAILABLE') {
    return 'Dịch vụ phân tích CV chưa sẵn sàng để xử lý an toàn. Vui lòng thử lại sau.'
  }
  return undefined
}

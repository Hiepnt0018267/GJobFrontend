import { Link } from 'react-router-dom'
import { ArrowRight, CheckCircle2, Lock, Sparkles, UserSearch } from 'lucide-react'

export default function RecruiterTalentUpgradeGate() {
  return (
    <div className="mx-auto max-w-3xl">
      <div className="rounded-2xl border border-slate-200 bg-white p-8 shadow-sm">
        <div className="flex flex-col gap-5 sm:flex-row sm:items-start">
          <div className="flex h-12 w-12 shrink-0 items-center justify-center rounded-xl bg-[#49BBBD] text-white">
            <Lock size={22} />
          </div>
          <div className="flex-1">
            <span className="inline-flex items-center gap-1.5 rounded-full bg-slate-100 px-3 py-1 text-xs font-semibold text-slate-700">
              <Sparkles size={13} />
              Tính năng dành riêng cho gói trả phí (PRO)
            </span>
            <h1 className="mt-3 text-xl font-bold tracking-tight text-slate-900">
              Chủ động tìm kiếm CV ứng viên công khai
            </h1>
            <p className="mt-2 text-sm leading-relaxed text-slate-600">
              Nâng cấp lên gói dịch vụ trả phí để mở khóa kho CV ứng viên đang bật công khai, lọc
              sâu theo kinh nghiệm, học vấn, kỹ năng và chủ động gửi lời mời trao đổi qua GJob
              Connect.
            </p>

            <ul className="mt-5 space-y-2.5 text-sm text-slate-700">
              <li className="flex items-start gap-2.5">
                <CheckCircle2 size={16} className="mt-0.5 shrink-0 text-[#49BBBD]" />
                <span>
                  <strong className="font-semibold text-slate-900">
                    Lọc sâu trực tiếp trên nội dung CV:
                  </strong>{' '}
                  tìm theo phạm vi (vị trí, kinh nghiệm, kỹ năng, học vấn), từ khóa bắt buộc/loại
                  trừ, trường học và công ty từng làm việc.
                </span>
              </li>
              <li className="flex items-start gap-2.5">
                <CheckCircle2 size={16} className="mt-0.5 shrink-0 text-[#49BBBD]" />
                <span>
                  <strong className="font-semibold text-slate-900">
                    Xem nhanh tóm tắt kinh nghiệm & học vấn:
                  </strong>{' '}
                  quét nhanh ứng viên phù hợp ngay trên danh sách và xem chi tiết CV công khai.
                </span>
              </li>
              <li className="flex items-start gap-2.5">
                <CheckCircle2 size={16} className="mt-0.5 shrink-0 text-[#49BBBD]" />
                <span>
                  <strong className="font-semibold text-slate-900">
                    Kết nối trực tiếp qua GJob Connect:
                  </strong>{' '}
                  gửi lời mời trao đổi và nhắn tin ngay khi ứng viên đồng ý.
                </span>
              </li>
            </ul>

            <div className="mt-6 flex flex-wrap items-center gap-3">
              <Link
                to="/recruiter/plans"
                className="inline-flex items-center gap-2 rounded-xl bg-[#49BBBD] px-5 py-2.5 text-sm font-semibold text-white transition hover:bg-[#35A7A9]"
              >
                Xem & nâng cấp gói dịch vụ
                <ArrowRight size={15} />
              </Link>
              <Link
                to="/recruiter/applications"
                className="inline-flex items-center gap-2 rounded-xl border border-slate-200 bg-white px-4 py-2.5 text-sm font-medium text-slate-700 transition hover:bg-slate-50"
              >
                <UserSearch size={15} />
                Xem ứng viên đã ứng tuyển
              </Link>
            </div>
          </div>
        </div>
      </div>
    </div>
  )
}

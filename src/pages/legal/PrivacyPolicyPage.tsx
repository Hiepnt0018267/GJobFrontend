import { Link } from 'react-router-dom'
import LegalDocumentLayout, {
  LegalCallout,
  LegalContactCard,
  type LegalTocItem,
} from '../../components/legal/LegalDocumentLayout'
import { useLegalLang } from '../../components/legal/useLegalLang'

const TOC_VI: LegalTocItem[] = [
  { id: 'pham-vi', label: '1. Phạm vi áp dụng' },
  { id: 'du-lieu-thu-thap', label: '2. Dữ liệu chúng tôi thu thập' },
  { id: 'muc-dich-su-dung', label: '3. Mục đích sử dụng & Google OAuth' },
  { id: 'chia-se-bao-mat', label: '4. Lưu trữ, bảo mật & chia sẻ' },
  { id: 'quyen-xoa-du-lieu', label: '5. Quyền người dùng & Xóa dữ liệu' },
  { id: 'lien-he', label: '6. Thông tin liên hệ' },
]

const TOC_EN: LegalTocItem[] = [
  { id: 'scope', label: '1. Scope of Policy' },
  { id: 'information-collected', label: '2. Information We Collect' },
  { id: 'how-we-use', label: '3. How We Use Data & Google OAuth' },
  { id: 'storage-security', label: '4. Storage, Security & Sharing' },
  { id: 'user-rights', label: '5. Your Rights & Data Deletion' },
  { id: 'contact', label: '6. Contact Information' },
]

export default function PrivacyPolicyPage() {
  const [lang, setLang] = useLegalLang()

  if (lang === 'en') {
    return (
      <LegalDocumentLayout
        activeDoc="privacy"
        lang={lang}
        onChangeLang={setLang}
        eyebrow="PRIVACY POLICY"
        title="Privacy Policy"
        subtitle="This policy explains how GJob collects, uses, stores, and protects personal data when you use the GJob recruitment and career platform at https://gjob.nthspace.click."
        meta={[
          { label: 'Application', value: 'GJob' },
          { label: 'Website', value: 'https://gjob.nthspace.click', href: 'https://gjob.nthspace.click' },
          { label: 'Effective date', value: 'December 25, 2026' },
        ]}
        toc={TOC_EN}
        documentTitle="Privacy Policy — GJob"
      >
        <section id="scope" className="scroll-mt-24 pb-7">
          <h2 className="mb-3 text-xl font-semibold text-slate-900">1. Scope of Policy</h2>
          <p>
            This Privacy Policy applies to all candidates, recruiters, and visitors accessing{' '}
            <strong className="text-slate-900">GJob</strong> at{' '}
            <a
              href="https://gjob.nthspace.click"
              className="font-medium text-teal-700 hover:underline"
            >
              https://gjob.nthspace.click
            </a>
            . By creating an account or signing in with Google, you acknowledge the data practices described in
            this policy and our{' '}
            <Link to="/terms?lang=en" className="font-medium text-teal-700 hover:underline">
              Terms of Service
            </Link>
            .
          </p>
        </section>

        <section id="information-collected" className="scroll-mt-24 py-7">
          <h2 className="mb-3 text-xl font-semibold text-slate-900">2. Information We Collect</h2>

          <h3 className="mt-4 mb-2 text-base font-semibold text-slate-800">
            2.1. Account &amp; Google Sign-In Information
          </h3>
          <ul className="list-disc space-y-2 pl-5">
            <li>
              <strong className="text-slate-900">Google Account basic profile:</strong> When you sign in using
              Google OAuth, GJob requests only basic non-sensitive profile scopes (<code>openid</code>,{' '}
              <code>email</code>, <code>profile</code>) to receive your <strong>full name</strong>,{' '}
              <strong>email address</strong>, and <strong>profile picture</strong>.
            </li>
            <li>
              <strong className="text-slate-900">Local registration data:</strong> Full name, email address,
              account role (Candidate or Recruiter), and securely hashed password.
            </li>
          </ul>

          <h3 className="mt-5 mb-2 text-base font-semibold text-slate-800">
            2.2. Candidate Profiles, CVs &amp; Applications
          </h3>
          <p>
            Information you voluntarily provide or upload, including work experience, education, skills, CV files
            (PDF/DOCX), profile photos, saved jobs, followed companies, and messages exchanged via GJob Connect.
          </p>

          <h3 className="mt-5 mb-2 text-base font-semibold text-slate-800">
            2.3. Recruiter Profiles &amp; Subscription Orders
          </h3>
          <p>
            Company name, logo, description, job postings, and SePay bank transfer order metadata (order code,
            amount, status).
          </p>
          <LegalCallout title="Payment Privacy Notice">
            GJob does <strong>not</strong> access your bank account, does <strong>not</strong> collect banking
            passwords or OTP codes, and only receives automated transfer confirmation webhooks from SePay to
            activate recruiter subscription plans.
          </LegalCallout>

          <h3 className="mt-5 mb-2 text-base font-semibold text-slate-800">
            2.4. Basic Technical Logs
          </h3>
          <p>
            IP address, request timestamps, and essential browser metadata strictly used for rate limiting,
            abuse prevention, and platform reliability.
          </p>
        </section>

        <section id="how-we-use" className="scroll-mt-24 py-7">
          <h2 className="mb-3 text-xl font-semibold text-slate-900">
            3. How We Use Data &amp; Google OAuth Compliance
          </h2>
          <ul className="list-disc space-y-2 pl-5">
            <li>
              <strong className="text-slate-900">Authentication &amp; account management:</strong> Create and
              sign you into your GJob account, verify emails, and handle password resets.
            </li>
            <li>
              <strong className="text-slate-900">CV building &amp; AI job matching:</strong> Render CV templates,
              parse uploaded CVs when you request extraction, and compute semantic job/candidate relevance.
            </li>
            <li>
              <strong className="text-slate-900">Recruitment workflow:</strong> Deliver applications, status
              notifications, and direct candidate-recruiter messaging through GJob Connect.
            </li>
          </ul>
          <LegalCallout title="Google API Services User Data Policy (Limited Use)">
            GJob&apos;s use of information received from Google APIs adheres to the{' '}
            <a
              href="https://developers.google.com/terms/api-services-user-data-policy"
              target="_blank"
              rel="noopener noreferrer"
              className="font-medium text-teal-800 underline hover:text-teal-950"
            >
              Google API Services User Data Policy
            </a>
            , including the Limited Use requirements. We do <strong>not</strong> sell personal data, do{' '}
            <strong>not</strong> use Google user data for targeted advertising, and do <strong>not</strong>{' '}
            transfer Google user data to unauthorized third parties.
          </LegalCallout>
        </section>

        <section id="storage-security" className="scroll-mt-24 py-7">
          <h2 className="mb-3 text-xl font-semibold text-slate-900">
            4. Storage, Security &amp; Data Sharing
          </h2>
          <ul className="list-disc space-y-2 pl-5">
            <li>
              <strong className="text-slate-900">Encryption in transit:</strong> All traffic between your browser
              and GJob is encrypted via HTTPS/TLS.
            </li>
            <li>
              <strong className="text-slate-900">Access control:</strong> Passwords are stored using modern
              one-way hashing; refresh tokens are rotated and revocable; uploaded CV files are served behind
              authorization checks.
            </li>
            <li>
              <strong className="text-slate-900">Controlled visibility:</strong> Candidate CVs are only visible
              to recruiters when you actively submit an application or explicitly enable public talent visibility.
            </li>
            <li>
              <strong className="text-slate-900">AI processing:</strong> Structured CV extraction uses Google
              Gemini API solely for the CV document you explicitly submit for parsing; semantic matching runs on
              our self-hosted embedding service.
            </li>
          </ul>
        </section>

        <section id="user-rights" className="scroll-mt-24 py-7">
          <h2 className="mb-3 text-xl font-semibold text-slate-900">
            5. Your Rights &amp; Data Deletion
          </h2>
          <p className="mb-3">
            You retain full control over your information on GJob at any time:
          </p>
          <ul className="list-disc space-y-2 pl-5">
            <li>
              <strong className="text-slate-900">Edit or remove content:</strong> Update your profile, disable
              public visibility, or delete uploaded/builder CVs directly in your account dashboard.
            </li>
            <li>
              <strong className="text-slate-900">Revoke Google access:</strong> You may revoke GJob&apos;s
              Google Sign-In access at any time in your Google Account security settings.
            </li>
            <li>
              <strong className="text-slate-900">Full account deletion:</strong> To request permanent deletion
              of your GJob account and associated personal data, email{' '}
              <a
                href="mailto:hiepbosv2@gmail.com"
                className="font-medium text-teal-700 hover:underline"
              >
                hiepbosv2@gmail.com
              </a>{' '}
              from your registered email address. Verified requests are processed within 7 business days.
            </li>
          </ul>
        </section>

        <section id="contact" className="scroll-mt-24 pt-7">
          <h2 className="mb-3 text-xl font-semibold text-slate-900">6. Contact Information</h2>
          <p>
            If you have questions about this Privacy Policy or wish to exercise your data rights, please contact
            the GJob team:
          </p>
          <LegalContactCard
            rows={[
              { label: 'Application', value: 'GJob' },
              { label: 'Publisher', value: 'GJob Platform Team' },
              { label: 'Support Email', value: 'hiepbosv2@gmail.com', href: 'mailto:hiepbosv2@gmail.com' },
              { label: 'Website', value: 'https://gjob.nthspace.click', href: 'https://gjob.nthspace.click' },
            ]}
          />
        </section>
      </LegalDocumentLayout>
    )
  }

  return (
    <LegalDocumentLayout
      activeDoc="privacy"
      lang={lang}
      onChangeLang={setLang}
      eyebrow="CHÍNH SÁCH BẢO MẬT"
      title="Chính sách bảo mật"
      subtitle="Chính sách này giải thích cách GJob thu thập, sử dụng, lưu trữ và bảo vệ dữ liệu cá nhân khi bạn sử dụng nền tảng tuyển dụng và tìm việc tại https://gjob.nthspace.click."
      meta={[
        { label: 'Ứng dụng', value: 'GJob' },
        { label: 'Website', value: 'https://gjob.nthspace.click', href: 'https://gjob.nthspace.click' },
        { label: 'Ngày hiệu lực', value: '25/12/2026' },
      ]}
      toc={TOC_VI}
      documentTitle="Chính sách bảo mật — GJob"
    >
      <section id="pham-vi" className="scroll-mt-24 pb-7">
        <h2 className="mb-3 text-xl font-semibold text-slate-900">1. Phạm vi áp dụng</h2>
        <p>
          Chính sách bảo mật này áp dụng cho toàn bộ ứng viên, nhà tuyển dụng và khách truy cập sử dụng nền tảng{' '}
          <strong className="text-slate-900">GJob</strong> tại địa chỉ{' '}
          <a
            href="https://gjob.nthspace.click"
            className="font-medium text-teal-700 hover:underline"
          >
            https://gjob.nthspace.click
          </a>
          . Khi đăng ký tài khoản hoặc đăng nhập bằng Google, bạn xác nhận đã đọc và hiểu các nguyên tắc xử lý dữ
          liệu trong tài liệu này cùng{' '}
          <Link to="/terms" className="font-medium text-teal-700 hover:underline">
            Điều khoản sử dụng
          </Link>
          .
        </p>
      </section>

      <section id="du-lieu-thu-thap" className="scroll-mt-24 py-7">
        <h2 className="mb-3 text-xl font-semibold text-slate-900">2. Dữ liệu chúng tôi thu thập</h2>

        <h3 className="mt-4 mb-2 text-base font-semibold text-slate-800">
          2.1. Thông tin tài khoản &amp; Đăng nhập Google
        </h3>
        <ul className="list-disc space-y-2 pl-5">
          <li>
            <strong className="text-slate-900">Đăng nhập bằng Google (Google Sign-In):</strong> GJob chỉ yêu cầu
            các quyền cơ bản không nhạy cảm (<code>openid</code>, <code>email</code>, <code>profile</code>) để
            nhận <strong>họ tên</strong>, <strong>địa chỉ email</strong> và <strong>ảnh đại diện cơ bản</strong>{' '}
            nhằm tạo và xác thực tài khoản của bạn.
          </li>
          <li>
            <strong className="text-slate-900">Đăng ký trực tiếp:</strong> Họ tên, email, vai trò tài khoản (Ứng
            viên hoặc Nhà tuyển dụng) và mật khẩu đã được băm an toàn.
          </li>
        </ul>

        <h3 className="mt-5 mb-2 text-base font-semibold text-slate-800">
          2.2. Hồ sơ ứng viên, CV &amp; Lịch sử ứng tuyển
        </h3>
        <p>
          Thông tin bạn chủ động nhập hoặc tải lên gồm học vấn, kinh nghiệm làm việc, kỹ năng, tệp CV (PDF/DOCX),
          ảnh đại diện, việc làm đã lưu, công ty đang theo dõi và nội dung trao đổi qua GJob Connect.
        </p>

        <h3 className="mt-5 mb-2 text-base font-semibold text-slate-800">
          2.3. Hồ sơ nhà tuyển dụng &amp; Đơn hàng thanh toán
        </h3>
        <p>
          Tên công ty, logo, mô tả doanh nghiệp, tin tuyển dụng và thông tin đơn thanh toán gói dịch vụ (mã đơn,
          số tiền, trạng thái kích hoạt qua SePay).
        </p>
        <LegalCallout title="Cam kết về dữ liệu thanh toán">
          GJob <strong>không truy cập tài khoản ngân hàng</strong>, <strong>không thu thập mật khẩu hay mã OTP</strong>{' '}
          của người dùng; hệ thống chỉ tiếp nhận thông báo xác nhận chuyển khoản tự động từ cổng SePay để kích
          hoạt gói dịch vụ nhà tuyển dụng.
        </LegalCallout>

        <h3 className="mt-5 mb-2 text-base font-semibold text-slate-800">
          2.4. Dữ liệu kỹ thuật cơ bản
        </h3>
        <p>
          Địa chỉ IP, thời điểm truy cập và thông tin trình duyệt cần thiết để giới hạn tần suất (rate limiting),
          chống lạm dụng và đảm bảo an toàn vận hành hệ thống.
        </p>
      </section>

      <section id="muc-dich-su-dung" className="scroll-mt-24 py-7">
        <h2 className="mb-3 text-xl font-semibold text-slate-900">
          3. Mục đích sử dụng &amp; Cam kết Google OAuth
        </h2>
        <ul className="list-disc space-y-2 pl-5">
          <li>
            <strong className="text-slate-900">Xác thực &amp; quản lý tài khoản:</strong> Tạo tài khoản, đăng
            nhập, gửi email xác minh và hỗ trợ đặt lại mật khẩu.
          </li>
          <li>
            <strong className="text-slate-900">Tạo CV &amp; gợi ý việc làm bằng AI:</strong> Hiển thị mẫu CV,
            trích xuất nội dung CV khi bạn yêu cầu và tính toán mức độ phù hợp giữa CV với tin tuyển dụng.
          </li>
          <li>
            <strong className="text-slate-900">Kết nối tuyển dụng:</strong> Chuyển hồ sơ ứng tuyển, cập nhật
            trạng thái và hỗ trợ nhắn tin trực tiếp qua GJob Connect.
          </li>
        </ul>
        <LegalCallout title="Cam kết bảo vệ quyền riêng tư & Google API Limited Use">
          GJob <strong>không bán</strong> dữ liệu cá nhân, <strong>không sử dụng</strong> dữ liệu đăng nhập
          Google cho mục đích quảng cáo và <strong>không chia sẻ trái phép</strong> cho bên thứ ba. Việc sử dụng
          dữ liệu từ Google API tuân thủ đầy đủ{' '}
          <a
            href="https://developers.google.com/terms/api-services-user-data-policy"
            target="_blank"
            rel="noopener noreferrer"
            className="font-medium text-teal-800 underline hover:text-teal-950"
          >
            Google API Services User Data Policy
          </a>{' '}
          (bao gồm yêu cầu Limited Use).
        </LegalCallout>
      </section>

      <section id="chia-se-bao-mat" className="scroll-mt-24 py-7">
        <h2 className="mb-3 text-xl font-semibold text-slate-900">
          4. Lưu trữ, bảo mật &amp; chia sẻ dữ liệu
        </h2>
        <ul className="list-disc space-y-2 pl-5">
          <li>
            <strong className="text-slate-900">Mã hóa truyền tải:</strong> Toàn bộ kết nối tới GJob đều được mã
            hóa qua giao thức HTTPS/TLS.
          </li>
          <li>
            <strong className="text-slate-900">Kiểm soát truy cập:</strong> Mật khẩu được băm một chiều; phiên
            đăng nhập dùng cơ chế cấp mới và thu hồi token; tệp CV tải lên được bảo vệ qua kiểm tra phân quyền.
          </li>
          <li>
            <strong className="text-slate-900">Hiển thị có kiểm soát:</strong> Hồ sơ và CV ứng viên chỉ hiển thị
            cho nhà tuyển dụng khi bạn chủ động nộp đơn ứng tuyển hoặc chủ động bật chế độ công khai hồ sơ tìm
            việc.
          </li>
          <li>
            <strong className="text-slate-900">Xử lý AI:</strong> Tính năng trích xuất cấu trúc CV sử dụng Google
            Gemini API chỉ cho tệp CV bạn chủ động yêu cầu phân tích; mô hình đối chiếu ngữ nghĩa chạy trực tiếp
            trên máy chủ của GJob.
          </li>
        </ul>
      </section>

      <section id="quyen-xoa-du-lieu" className="scroll-mt-24 py-7">
        <h2 className="mb-3 text-xl font-semibold text-slate-900">
          5. Quyền của người dùng &amp; Xóa dữ liệu
        </h2>
        <p className="mb-3">Bạn toàn quyền quản lý dữ liệu cá nhân của mình trên GJob:</p>
        <ul className="list-disc space-y-2 pl-5">
          <li>
            <strong className="text-slate-900">Chỉnh sửa hoặc xóa hồ sơ:</strong> Bạn có thể cập nhật thông tin
            cá nhân, tắt trạng thái công khai tìm việc hoặc xóa từng CV trực tiếp trong trang quản lý tài khoản.
          </li>
          <li>
            <strong className="text-slate-900">Thu hồi quyền Google Sign-In:</strong> Bạn có thể gỡ quyền truy
            cập của GJob bất cứ lúc nào trong phần cài đặt bảo mật tài khoản Google.
          </li>
          <li>
            <strong className="text-slate-900">Yêu cầu xóa toàn bộ tài khoản:</strong> Gửi email tới{' '}
            <a
              href="mailto:hiepbosv2@gmail.com"
              className="font-medium text-teal-700 hover:underline"
            >
              hiepbosv2@gmail.com
            </a>{' '}
            từ đúng địa chỉ email đã đăng ký; yêu cầu hợp lệ sẽ được xử lý trong vòng 7 ngày làm việc.
          </li>
        </ul>
      </section>

      <section id="lien-he" className="scroll-mt-24 pt-7">
        <h2 className="mb-3 text-xl font-semibold text-slate-900">6. Thông tin liên hệ</h2>
        <p>
          Nếu bạn có câu hỏi về Chính sách bảo mật hoặc cần hỗ trợ về dữ liệu cá nhân, vui lòng liên hệ đội ngũ
          GJob:
        </p>
        <LegalContactCard
          rows={[
            { label: 'Ứng dụng', value: 'GJob' },
            { label: 'Đơn vị vận hành', value: 'Đội ngũ phát triển GJob' },
            { label: 'Email hỗ trợ', value: 'hiepbosv2@gmail.com', href: 'mailto:hiepbosv2@gmail.com' },
            { label: 'Website', value: 'https://gjob.nthspace.click', href: 'https://gjob.nthspace.click' },
          ]}
        />
      </section>
    </LegalDocumentLayout>
  )
}

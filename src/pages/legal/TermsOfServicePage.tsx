import { Link } from 'react-router-dom'
import LegalDocumentLayout, {
  LegalCallout,
  LegalContactCard,
  type LegalTocItem,
} from '../../components/legal/LegalDocumentLayout'
import { useLegalLang } from '../../components/legal/useLegalLang'

const TOC_VI: LegalTocItem[] = [
  { id: 'gioi-thieu', label: '1. Chấp nhận điều khoản' },
  { id: 'tai-khoan', label: '2. Tài khoản & Bảo mật' },
  { id: 'hanh-vi-cam', label: '3. Quy tắc sử dụng & Hành vi cấm' },
  { id: 'tinh-nang-ai', label: '4. Tính năng hỗ trợ AI' },
  { id: 'goi-dich-vu', label: '5. Gói dịch vụ & Thanh toán' },
  { id: 'so-huu-tri-tue', label: '6. Quyền sở hữu trí tuệ & Giới hạn trách nhiệm' },
  { id: 'lien-he', label: '7. Liên hệ & Cập nhật' },
]

const TOC_EN: LegalTocItem[] = [
  { id: 'acceptance', label: '1. Acceptance of Terms' },
  { id: 'accounts', label: '2. Accounts & Security' },
  { id: 'acceptable-use', label: '3. Acceptable Use' },
  { id: 'ai-features', label: '4. AI-Assisted Features' },
  { id: 'subscriptions', label: '5. Recruiter Plans & Payments' },
  { id: 'ip-liability', label: '6. Intellectual Property & Liability' },
  { id: 'contact', label: '7. Contact & Updates' },
]

export default function TermsOfServicePage() {
  const [lang, setLang] = useLegalLang()

  if (lang === 'en') {
    return (
      <LegalDocumentLayout
        activeDoc="terms"
        lang={lang}
        onChangeLang={setLang}
        eyebrow="TERMS OF SERVICE"
        title="Terms of Service"
        subtitle="These Terms of Service govern your access to and use of the GJob recruitment platform, CV builder, AI matching tools, and GJob Connect at https://gjob.nthspace.click."
        meta={[
          { label: 'Application', value: 'GJob' },
          { label: 'Website', value: 'https://gjob.nthspace.click', href: 'https://gjob.nthspace.click' },
          { label: 'Effective date', value: 'December 25, 2026' },
        ]}
        toc={TOC_EN}
        documentTitle="Terms of Service — GJob"
      >
        <section id="acceptance" className="scroll-mt-24 pb-7">
          <h2 className="mb-3 text-xl font-semibold text-slate-900">1. Acceptance of Terms</h2>
          <p>
            By accessing or using <strong className="text-slate-900">GJob</strong> at{' '}
            <a
              href="https://gjob.nthspace.click"
              className="font-medium text-teal-700 hover:underline"
            >
              https://gjob.nthspace.click
            </a>
            , you agree to be bound by these Terms of Service and our{' '}
            <Link to="/privacy?lang=en" className="font-medium text-teal-700 hover:underline">
              Privacy Policy
            </Link>
            . If you do not agree with any part of these terms, please discontinue using the service.
          </p>
        </section>

        <section id="accounts" className="scroll-mt-24 py-7">
          <h2 className="mb-3 text-xl font-semibold text-slate-900">2. Accounts &amp; Security</h2>
          <ul className="list-disc space-y-2 pl-5">
            <li>
              <strong className="text-slate-900">Accurate information:</strong> Candidates and recruiters agree
              to provide truthful, up-to-date profile, CV, and company details.
            </li>
            <li>
              <strong className="text-slate-900">Account responsibility:</strong> You are responsible for
              safeguarding your login credentials and all activity conducted under your account.
            </li>
            <li>
              <strong className="text-slate-900">Moderation:</strong> GJob reserves the right to review,
              suspend, or terminate accounts that violate these terms or submit fraudulent job listings.
            </li>
          </ul>
        </section>

        <section id="acceptable-use" className="scroll-mt-24 py-7">
          <h2 className="mb-3 text-xl font-semibold text-slate-900">3. Acceptable Use</h2>
          <p className="mb-3">When using GJob, you must not:</p>
          <ul className="list-disc space-y-2 pl-5">
            <li>Post misleading, discriminatory, or unlawful job advertisements or impersonate any company.</li>
            <li>Upload malicious files, attempt unauthorized access, or bypass platform rate limits.</li>
            <li>Scrape, harvest, or redistribute candidate profiles or recruiter contacts without authorization.</li>
            <li>Abuse GJob Connect messaging for spam or off-topic solicitation.</li>
          </ul>
        </section>

        <section id="ai-features" className="scroll-mt-24 py-7">
          <h2 className="mb-3 text-xl font-semibold text-slate-900">4. AI-Assisted Features</h2>
          <p>
            GJob provides AI-powered CV extraction, template recommendation, job matching, and applicant ranking
            tools to assist your workflow.
          </p>
          <LegalCallout title="Human Review Disclaimer">
            AI outputs and relevance scores are assistive references only. Candidates should review extracted CV
            fields before confirming, and recruiters remain solely responsible for final hiring decisions.
          </LegalCallout>
        </section>

        <section id="subscriptions" className="scroll-mt-24 py-7">
          <h2 className="mb-3 text-xl font-semibold text-slate-900">5. Recruiter Plans &amp; Payments</h2>
          <ul className="list-disc space-y-2 pl-5">
            <li>
              <strong className="text-slate-900">Transparent pricing:</strong> Plan entitlements, billing cycles,
              and prices are displayed clearly prior to checkout.
            </li>
            <li>
              <strong className="text-slate-900">Automated activation:</strong> Recruiter plans paid via VietQR /
              SePay bank transfer are activated automatically once a valid transfer confirmation is received.
            </li>
          </ul>
          <LegalCallout title="Payment Processing Notice">
            GJob is a recruitment software platform and not a payment intermediary or financial institution. Bank
            transfers are executed directly through your banking application using the order reference shown at
            checkout.
          </LegalCallout>
        </section>

        <section id="ip-liability" className="scroll-mt-24 py-7">
          <h2 className="mb-3 text-xl font-semibold text-slate-900">
            6. Intellectual Property &amp; Limitation of Liability
          </h2>
          <ul className="list-disc space-y-2 pl-5">
            <li>
              <strong className="text-slate-900">Your content:</strong> You retain ownership of your CVs, company
              logos, and job descriptions while granting GJob the necessary license to display and process them
              within the platform.
            </li>
            <li>
              <strong className="text-slate-900">Platform assets:</strong> GJob&apos;s interface, templates,
              branding, and source code remain the property of GJob.
            </li>
            <li>
              <strong className="text-slate-900">Employment outcomes:</strong> GJob acts as a connecting platform
              and does not guarantee job placement or hiring outcomes between candidates and employers.
            </li>
          </ul>
        </section>

        <section id="contact" className="scroll-mt-24 pt-7">
          <h2 className="mb-3 text-xl font-semibold text-slate-900">7. Contact &amp; Updates</h2>
          <p>
            We may update these Terms of Service from time to time to reflect platform improvements. For support
            or legal inquiries, please contact:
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
      activeDoc="terms"
      lang={lang}
      onChangeLang={setLang}
      eyebrow="ĐIỀU KHOẢN SỬ DỤNG"
      title="Điều khoản sử dụng"
      subtitle="Điều khoản này quy định quyền và nghĩa vụ khi bạn truy cập, đăng ký tài khoản và sử dụng các tính năng tuyển dụng, tạo CV, AI gợi ý việc làm và GJob Connect tại https://gjob.nthspace.click."
      meta={[
        { label: 'Ứng dụng', value: 'GJob' },
        { label: 'Website', value: 'https://gjob.nthspace.click', href: 'https://gjob.nthspace.click' },
        { label: 'Ngày hiệu lực', value: '25/12/2026' },
      ]}
      toc={TOC_VI}
      documentTitle="Điều khoản sử dụng — GJob"
    >
      <section id="gioi-thieu" className="scroll-mt-24 pb-7">
        <h2 className="mb-3 text-xl font-semibold text-slate-900">1. Chấp nhận điều khoản</h2>
        <p>
          Khi truy cập hoặc sử dụng nền tảng <strong className="text-slate-900">GJob</strong> tại{' '}
          <a
            href="https://gjob.nthspace.click"
            className="font-medium text-teal-700 hover:underline"
          >
            https://gjob.nthspace.click
          </a>
          , bạn đồng ý tuân thủ các quy định trong Điều khoản sử dụng này và{' '}
          <Link to="/privacy" className="font-medium text-teal-700 hover:underline">
            Chính sách bảo mật
          </Link>
          . Nếu bạn không đồng ý với bất kỳ nội dung nào, vui lòng ngừng sử dụng dịch vụ.
        </p>
      </section>

      <section id="tai-khoan" className="scroll-mt-24 py-7">
        <h2 className="mb-3 text-xl font-semibold text-slate-900">2. Tài khoản &amp; Bảo mật</h2>
        <ul className="list-disc space-y-2 pl-5">
          <li>
            <strong className="text-slate-900">Thông tin trung thực:</strong> Ứng viên và nhà tuyển dụng cam kết
            cung cấp thông tin hồ sơ, CV và thông tin doanh nghiệp chính xác.
          </li>
          <li>
            <strong className="text-slate-900">Trách nhiệm bảo mật:</strong> Bạn chịu trách nhiệm giữ an toàn
            thông tin đăng nhập và mọi hoạt động phát sinh từ tài khoản của mình.
          </li>
          <li>
            <strong className="text-slate-900">Kiểm duyệt hệ thống:</strong> GJob có quyền từ chối, ẩn tin hoặc
            tạm khóa tài khoản có dấu hiệu giả mạo, lừa đảo hoặc vi phạm điều khoản.
          </li>
        </ul>
      </section>

      <section id="hanh-vi-cam" className="scroll-mt-24 py-7">
        <h2 className="mb-3 text-xl font-semibold text-slate-900">
          3. Quy tắc sử dụng &amp; Hành vi nghiêm cấm
        </h2>
        <p className="mb-3">Khi sử dụng GJob, người dùng không được thực hiện các hành vi sau:</p>
        <ul className="list-disc space-y-2 pl-5">
          <li>Đăng tin tuyển dụng sai sự thật, lừa đảo, thu phí trái quy định hoặc mạo danh doanh nghiệp khác.</li>
          <li>Tải lên tệp chứa mã độc, tấn công hệ thống hoặc cố tình vượt qua giới hạn truy cập kỹ thuật.</li>
          <li>Thu thập dữ liệu tự động (scraping) hoặc phát tán thông tin ứng viên, nhà tuyển dụng khi chưa được phép.</li>
          <li>Lạm dụng tính năng nhắn tin GJob Connect để gửi thư rác hoặc nội dung không liên quan tuyển dụng.</li>
        </ul>
      </section>

      <section id="tinh-nang-ai" className="scroll-mt-24 py-7">
        <h2 className="mb-3 text-xl font-semibold text-slate-900">4. Tính năng hỗ trợ AI</h2>
        <p>
          GJob cung cấp các công cụ hỗ trợ AI bao gồm trích xuất nội dung CV, gợi ý mẫu CV, gợi ý việc làm phù
          hợp và hỗ trợ xếp hạng hồ sơ ứng tuyển.
        </p>
        <LegalCallout title="Lưu ý về kết quả từ AI">
          Mọi nội dung trích xuất và điểm đánh giá mức độ phù hợp từ AI chỉ mang tính chất hỗ trợ tham khảo. Ứng
          viên cần kiểm tra lại thông tin CV trước khi xác nhận, và nhà tuyển dụng hoàn toàn chịu trách nhiệm với
          quyết định tuyển dụng cuối cùng.
        </LegalCallout>
      </section>

      <section id="goi-dich-vu" className="scroll-mt-24 py-7">
        <h2 className="mb-3 text-xl font-semibold text-slate-900">5. Gói dịch vụ &amp; Thanh toán</h2>
        <ul className="list-disc space-y-2 pl-5">
          <li>
            <strong className="text-slate-900">Minh bạch chi phí:</strong> Quyền lợi, thời hạn và giá gói dịch vụ
            nhà tuyển dụng được hiển thị rõ ràng trước khi xác nhận thanh toán.
          </li>
          <li>
            <strong className="text-slate-900">Kích hoạt tự động:</strong> Các giao dịch chuyển khoản đúng nội
            dung mã đơn qua VietQR / SePay sẽ được hệ thống ghi nhận và kích hoạt gói tự động.
          </li>
        </ul>
        <LegalCallout title="Lưu ý về thanh toán chuyển khoản">
          GJob là nền tảng phần mềm tuyển dụng, không phải đơn vị trung gian thanh toán hay tổ chức tín dụng.
          Giao dịch chuyển khoản được thực hiện trực tiếp trên ứng dụng ngân hàng của bạn theo đúng mã tham chiếu
          hiển thị tại trang thanh toán.
        </LegalCallout>
      </section>

      <section id="so-huu-tri-tue" className="scroll-mt-24 py-7">
        <h2 className="mb-3 text-xl font-semibold text-slate-900">
          6. Quyền sở hữu trí tuệ &amp; Giới hạn trách nhiệm
        </h2>
        <ul className="list-disc space-y-2 pl-5">
          <li>
            <strong className="text-slate-900">Nội dung của bạn:</strong> Bạn giữ quyền sở hữu đối với CV, logo
            và tin tuyển dụng do mình tạo ra, đồng thời cấp cho GJob quyền hiển thị và xử lý trong phạm vi vận
            hành dịch vụ.
          </li>
          <li>
            <strong className="text-slate-900">Tài sản nền tảng:</strong> Giao diện, bộ mẫu CV, nhận diện thương
            hiệu và mã nguồn GJob thuộc quyền sở hữu của đội ngũ phát triển GJob.
          </li>
          <li>
            <strong className="text-slate-900">Kết quả tuyển dụng:</strong> GJob đóng vai trò kết nối và không
            đảm bảo kết quả phỏng vấn hay hợp đồng lao động giữa ứng viên và doanh nghiệp.
          </li>
        </ul>
      </section>

      <section id="lien-he" className="scroll-mt-24 pt-7">
        <h2 className="mb-3 text-xl font-semibold text-slate-900">7. Liên hệ &amp; Cập nhật điều khoản</h2>
        <p>
          GJob có thể cập nhật Điều khoản sử dụng theo từng giai đoạn phát triển sản phẩm. Mọi thắc mắc vui lòng
          liên hệ:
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

export const PRIVACY_PRERENDER_TITLE = 'Chính sách bảo mật / Privacy Policy — GJob'

export const PRIVACY_PRERENDER_HTML = `
<main style="max-width:72rem;margin:0 auto;padding:3rem 1.5rem;font-family:'Plus Jakarta Sans',Inter,system-ui,sans-serif;color:#0f172a;line-height:1.7">
  <article style="max-width:52rem">
    <p style="font-size:0.75rem;font-weight:700;letter-spacing:0.14em;color:#2b8789;text-transform:uppercase">PRIVACY POLICY</p>
    <h1 style="margin:0.5rem 0 0.75rem;font-size:2rem;font-weight:800;letter-spacing:-0.02em">Chính sách bảo mật / Privacy Policy — GJob</h1>
    <p style="color:#475569;margin-bottom:1.5rem">
      Ứng dụng / Application: <strong>GJob</strong> (https://gjob.nthspace.click) · Hiệu lực / Effective date: December 25, 2026 · Hỗ trợ / Support: <a href="mailto:hiepbosv2@gmail.com">hiepbosv2@gmail.com</a>
    </p>

    <section>
      <h2>1. Phạm vi áp dụng / Scope of Policy</h2>
      <p>
        Chính sách bảo mật này áp dụng cho tất cả Ứng viên, Nhà tuyển dụng và khách truy cập sử dụng nền tảng tuyển dụng và kết nối việc làm <strong>GJob</strong> tại <strong>https://gjob.nthspace.click</strong>.
        This Privacy Policy explains how GJob collects, uses, stores, protects, and deletes personal data when you create an account, sign in with email or Google OAuth, upload resumes (CVs), post jobs, or communicate through GJob.
      </p>
    </section>

    <section>
      <h2>2. Dữ liệu chúng tôi thu thập / Information We Collect</h2>
      <ul>
        <li><strong>Thông tin tài khoản / Account Information:</strong> Họ và tên (full name), địa chỉ email (email address), số điện thoại (optional phone number), ảnh đại diện (optional profile photo), vai trò tài khoản (Candidate or Recruiter), và mật khẩu được băm một chiều (hashed password).</li>
        <li><strong>Hồ sơ &amp; CV / Candidate Profiles &amp; Resumes:</strong> Thông tin học vấn, kinh nghiệm, kỹ năng, dự án, tệp CV (PDF/DOCX), lịch sử ứng tuyển và tin nhắn GJob Connect.</li>
        <li><strong>Hồ sơ doanh nghiệp &amp; Thanh toán / Recruiter &amp; Billing Data:</strong> Thông tin công ty, tin tuyển dụng và mã giao dịch đối soát gói dịch vụ qua SePay. GJob không lưu mật khẩu ngân hàng hay thông tin thẻ thanh toán.</li>
      </ul>
    </section>

    <section>
      <h2>3. Mục đích sử dụng &amp; Dữ liệu Google OAuth / How We Use Data &amp; Google OAuth</h2>
      <p>
        <strong>Google API Services User Data Policy &amp; Limited Use Disclosure:</strong>
        GJob's use and transfer to any other app of information received from Google APIs will adhere to the
        <a href="https://developers.google.com/terms/api-services-user-data-policy">Google API Services User Data Policy</a>,
        including the Limited Use requirements.
      </p>
      <p>
        Khi đăng nhập bằng Google (Sign in with Google), GJob chỉ yêu cầu 3 phạm vi cơ bản không nhạy cảm:
        <code>openid</code> (Google Subject ID để định danh tài khoản), <code>email</code> (địa chỉ email đã xác minh để đăng nhập hoặc liên kết tài khoản GJob trùng email), và <code>profile</code> (tên hiển thị cơ bản khi đăng ký mới).
        GJob không truy cập Gmail, Google Drive, Danh bạ, Lịch hay bất kỳ dữ liệu riêng tư nào khác. Dữ liệu Google OAuth chỉ dùng để xác thực người dùng, không bán và không dùng cho quảng cáo.
      </p>
      <p>
        Ngoài xác thực, dữ liệu trên nền tảng được dùng để kết nối hồ sơ ứng viên với tin tuyển dụng, hỗ trợ phân tích và so khớp CV–JD bằng AI, gửi thông báo trạng thái đơn ứng tuyển và đảm bảo an toàn hệ thống.
      </p>
    </section>

    <section>
      <h2>4. Lưu trữ, bảo mật &amp; chia sẻ / Storage, Security &amp; Sharing</h2>
      <p>
        Mọi kết nối tới GJob đều được mã hóa HTTPS (TLS). Mật khẩu được băm an toàn và phiên đăng nhập được bảo vệ bằng JWT cùng HttpOnly Cookie.
        GJob không bán hoặc cho thuê dữ liệu cá nhân cho bên thứ ba. Dữ liệu chỉ được chia sẻ giữa Ứng viên và Nhà tuyển dụng khi Ứng viên chủ động nộp đơn hoặc bật công khai hồ sơ tìm việc, hoặc với các nhà cung cấp hạ tầng kỹ thuật cần thiết (máy chủ, email SMTP, đối soát SePay, dịch vụ trích xuất CV).
      </p>
    </section>

    <section>
      <h2>5. Quyền người dùng &amp; Xóa dữ liệu / Your Rights &amp; Data Deletion</h2>
      <p>
        Bạn có quyền xem, chỉnh sửa hồ sơ, xóa CV đã tải lên, tắt chế độ tìm kiếm công khai, thu hồi quyền đăng nhập Google tại
        <a href="https://myaccount.google.com/permissions">Google Account Permissions</a>, hoặc yêu cầu xóa vĩnh viễn tài khoản GJob bất cứ lúc nào (dữ liệu sẽ được xóa trong vòng tối đa 30 ngày).
      </p>
    </section>

    <section>
      <h2>6. Thông tin liên hệ / Contact Information</h2>
      <p>
        Mọi thắc mắc về Chính sách bảo mật hoặc yêu cầu xóa dữ liệu, vui lòng liên hệ:
        <strong>GJob Support</strong> — <a href="mailto:hiepbosv2@gmail.com">hiepbosv2@gmail.com</a> ·
        <a href="https://gjob.nthspace.click/terms">Điều khoản sử dụng / Terms of Service</a>
      </p>
    </section>
  </article>
</main>
`.trim()

export const TERMS_PRERENDER_TITLE = 'Điều khoản sử dụng / Terms of Service — GJob'

export const TERMS_PRERENDER_HTML = `
<main style="max-width:72rem;margin:0 auto;padding:3rem 1.5rem;font-family:'Plus Jakarta Sans',Inter,system-ui,sans-serif;color:#0f172a;line-height:1.7">
  <article style="max-width:52rem">
    <p style="font-size:0.75rem;font-weight:700;letter-spacing:0.14em;color:#2b8789;text-transform:uppercase">TERMS OF SERVICE</p>
    <h1 style="margin:0.5rem 0 0.75rem;font-size:2rem;font-weight:800;letter-spacing:-0.02em">Điều khoản sử dụng / Terms of Service — GJob</h1>
    <p style="color:#475569;margin-bottom:1.5rem">
      Ứng dụng / Application: <strong>GJob</strong> (https://gjob.nthspace.click) · Hiệu lực / Effective date: December 25, 2026 · Hỗ trợ / Support: <a href="mailto:hiepbosv2@gmail.com">hiepbosv2@gmail.com</a>
    </p>

    <section>
      <h2>1. Chấp nhận điều khoản / Acceptance of Terms</h2>
      <p>
        Bằng việc truy cập và sử dụng nền tảng <strong>GJob</strong> tại <strong>https://gjob.nthspace.click</strong>, bạn đồng ý tuân thủ các Điều khoản sử dụng này cùng
        <a href="https://gjob.nthspace.click/privacy">Chính sách bảo mật / Privacy Policy</a> của GJob.
      </p>
    </section>

    <section>
      <h2>2. Tài khoản &amp; Trách nhiệm người dùng / Accounts &amp; Responsibilities</h2>
      <p>
        Người dùng (Ứng viên và Nhà tuyển dụng) cam kết cung cấp thông tin trung thực, bảo mật tài khoản đăng nhập và chịu trách nhiệm về nội dung CV, tin tuyển dụng cũng như trao đổi trên hệ thống.
        GJob có quyền kiểm duyệt tin tuyển dụng và tạm khóa tài khoản vi phạm pháp luật, lừa đảo hoặc thu phí trái phép ứng viên.
      </p>
    </section>

    <section>
      <h2>3. Tính năng AI &amp; Gói dịch vụ / AI Features &amp; Subscriptions</h2>
      <p>
        Các công cụ trích xuất CV, gợi ý việc làm và xếp hạng CV–JD bằng AI chỉ mang tính hỗ trợ tham khảo; quyết định tuyển dụng thuộc về người dùng.
        Gói dịch vụ trả phí cho Nhà tuyển dụng được công khai giá, thời hạn và quyền lợi rõ ràng trước khi thanh toán qua SePay.
      </p>
    </section>

    <section>
      <h2>4. Liên hệ / Contact</h2>
      <p>
        Mọi câu hỏi về Điều khoản sử dụng xin gửi về <a href="mailto:hiepbosv2@gmail.com">hiepbosv2@gmail.com</a>.
      </p>
    </section>
  </article>
</main>
`.trim()

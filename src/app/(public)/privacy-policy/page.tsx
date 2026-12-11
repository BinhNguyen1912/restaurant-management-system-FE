import { T } from '@/components/t';
import EditorialChrome from '@/app/(public)/_home/editorial-chrome';

export default function PrivacyPolicy() {
  return (
    <EditorialChrome>
      <section className="prose">
        <small>QRDER / PHÁP LÝ</small>
        <h1>
          <T>Chính sách</T> <em>bảo mật.</em>
        </h1>
        <p className="lede">
          <T>
            Chúng tôi chỉ thu thập những gì cần để vận hành bữa ăn của bạn và
            nói rõ ở đây về việc đó.
          </T>
        </p>
        <nav className="prose-nav" aria-label="Mục lục">
          <a href="#data-collection">
            <T>Dữ liệu thu thập</T>
          </a>
          <a href="#data-usage">
            <T>Mục đích sử dụng</T>
          </a>
        </nav>
        <hr />
        <div className="prose-body">
          <article id="data-collection">
            <small>01</small>
            <h2>
              <T>Dữ liệu thu thập</T>
            </h2>
            <p>
              <T>
                Chúng tôi thu thập các thông tin cá nhân mà bạn cung cấp khi tạo
                tài khoản, đặt hàng hoặc liên hệ với chúng tôi. Các thông tin
                này có thể bao gồm tên.
              </T>
            </p>
            <p>
              <T>
                Ngoài ra, chúng tôi cũng thu thập một số thông tin tự động khi
                bạn truy cập trang web của chúng tôi, như địa chỉ IP và loại
                trình duyệt.
              </T>
            </p>
          </article>
          <article id="data-usage">
            <small>02</small>
            <h2>
              <T>Mục đích sử dụng</T>
            </h2>
            <p>
              <T>
                Chúng tôi sử dụng thông tin cá nhân của bạn với các mục đích
                sau:
              </T>
            </p>
            <ul>
              <li>
                <T>
                  Để xử lý đơn hàng của bạn: Chúng tôi sử dụng thông tin liên hệ
                  và thanh toán của bạn để xác nhận và xử lý đơn hàng, cũng như
                  để gửi hóa đơn và thông tin giao hàng.
                </T>
              </li>
              <li>
                <T>
                  Để cung cấp dịch vụ khách hàng: Chúng tôi sử dụng thông tin
                  liên hệ của bạn để trả lời các câu hỏi, giải quyết các vấn đề
                  và cung cấp hỗ trợ kỹ thuật.
                </T>
              </li>
              <li>
                <T>
                  Để gửi các thông tin tiếp thị: Với sự đồng ý của bạn, chúng
                  tôi có thể sử dụng địa chỉ email của bạn để gửi các thông tin
                  về các sản phẩm, dịch vụ mới, khuyến mãi và sự kiện đặc biệt.
                </T>
              </li>
              <li>
                <T>
                  Để cải thiện dịch vụ của chúng tôi: Chúng tôi sử dụng dữ liệu
                  tổng hợp và ẩn danh để phân tích xu hướng và cải thiện dịch vụ
                  của chúng tôi.
                </T>
              </li>
            </ul>
          </article>
        </div>
      </section>
    </EditorialChrome>
  );
}

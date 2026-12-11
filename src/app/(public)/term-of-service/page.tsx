import { T } from '@/components/t';
import EditorialChrome from '@/app/(public)/_home/editorial-chrome';

export default function TermsOfService() {
  return (
    <EditorialChrome>
      <section className="prose">
        <small>QRDER / PHÁP LÝ</small>
        <h1>
          <T>Điều khoản</T> <em>dịch vụ.</em>
        </h1>
        <p className="lede">
          <T>
            Các điều khoản dưới đây áp dụng khi bạn dùng website, thực đơn điện
            tử và hệ thống quản lý của Qrder.
          </T>
        </p>
        <hr />
        <div className="prose-body">
          <article>
            <small>01</small>
            <h2>
              <T>Giới thiệu</T>
            </h2>
            <p>
              <T>
                Chào mừng bạn đến với trang Điều khoản dịch vụ của chúng tôi.
                Khi sử dụng dịch vụ của chúng tôi, bạn đồng ý tuân thủ các điều
                khoản và điều kiện dưới đây.
              </T>
            </p>
          </article>
          <article>
            <small>02</small>
            <h2>
              <T>Sử dụng dịch vụ</T>
            </h2>
            <p>
              <T>
                Bạn đồng ý sử dụng dịch vụ của chúng tôi chỉ cho các mục đích
                hợp pháp và không vi phạm bất kỳ luật lệ nào.
              </T>
            </p>
            <p>
              <T>
                Bạn không được sử dụng dịch vụ của chúng tôi để phát tán nội
                dung bất hợp pháp, gây hại hoặc vi phạm quyền riêng tư của người
                khác.
              </T>
            </p>
          </article>
          <article>
            <small>03</small>
            <h2>
              <T>Quyền sở hữu trí tuệ</T>
            </h2>
            <p>
              <T>
                Tất cả nội dung và tài liệu trên trang web của chúng tôi, bao
                gồm văn bản, hình ảnh, đồ họa, logo, và phần mềm, đều thuộc
                quyền sở hữu của chúng tôi hoặc các bên cấp phép của chúng tôi
                và được bảo vệ bởi luật sở hữu trí tuệ.
              </T>
            </p>
          </article>
          <article>
            <small>04</small>
            <h2>
              <T>Thay đổi điều khoản</T>
            </h2>
            <p>
              <T>
                Chúng tôi có quyền thay đổi các điều khoản dịch vụ này bất kỳ
                lúc nào mà không cần thông báo trước.
              </T>
            </p>
            <p>
              <T>
                Việc tiếp tục sử dụng dịch vụ của bạn sau khi các thay đổi được
                đăng tải sẽ được coi là sự chấp nhận của bạn đối với các thay
                đổi đó.
              </T>
            </p>
          </article>
          <article>
            <small>05</small>
            <h2>
              <T>Liên hệ</T>
            </h2>
            <p>
              <T>
                Nếu bạn có bất kỳ câu hỏi nào về các điều khoản dịch vụ này, vui
                lòng liên hệ với chúng tôi qua email hoặc số điện thoại được
                cung cấp trên trang web của chúng tôi.
              </T>
            </p>
          </article>
        </div>
      </section>
    </EditorialChrome>
  );
}

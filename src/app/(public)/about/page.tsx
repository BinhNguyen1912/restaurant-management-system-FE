import { T } from '@/components/t';
import EditorialChrome from '@/app/(public)/_home/editorial-chrome';

export default function About() {
  return (
    <EditorialChrome>
      <section className="prose">
        <small>QRDER / GIỚI THIỆU</small>
        <h1>
          <T>Về nhà hàng</T> <em>Qrder.</em>
        </h1>
        <p className="lede">
          <T>
            Một nhà hàng Việt vận hành bằng chính câu chuyện của mình: nguyên
            liệu theo mùa, căn bếp mở và những bữa ăn được giữ lại qua nhiều thế
            hệ.
          </T>
        </p>
        <hr />
        <div className="prose-body">
          <article>
            <small>01</small>
            <h2>
              <T>Câu chuyện của chúng tôi</T>
            </h2>
            <p>
              <T>
                Nhà hàng được thành lập với một sứ mệnh đơn giản: phục vụ món ăn
                ngon, chất lượng cao để gắn kết mọi người lại với nhau.
              </T>
            </p>
            <p>
              <T>
                Niềm đam mê với nguyên liệu đặc biệt và công thức sáng tạo đã
                đưa chúng tôi trở thành một địa chỉ được yêu thích, nổi tiếng
                với cam kết tạo ra những bữa ăn nuôi dưỡng cơ thể và tâm hồn.
              </T>
            </p>
          </article>
          <article>
            <small>02</small>
            <h2>
              <T>Giá trị của chúng tôi</T>
            </h2>
            <p>
              <T>
                Tại trung tâm là sự cống hiến sâu sắc cho tính bền vững, cộng
                đồng và sự xuất sắc trong ẩm thực.
              </T>
            </p>
            <p>
              <T>
                Chúng tôi lấy nguyên liệu từ các nông dân và nhà sản xuất địa
                phương, đảm bảo sự tươi mới và hỗ trợ nền kinh tế địa phương.
              </T>
            </p>
            <p>
              <T>
                Đội ngũ đam mê tạo ra những món ăn không chỉ làm hài lòng vị
                giác mà còn nuôi dưỡng cơ thể, với sự tập trung vào thực phẩm
                lành mạnh, không qua chế biến.
              </T>
            </p>
          </article>
          <article>
            <small>03</small>
            <h2>
              <T>Cam kết của chúng tôi</T>
            </h2>
            <p>
              <T>
                Chúng tôi tin rằng món ăn ngon có sức mạnh gắn kết mọi người lại
                với nhau và tạo ra những kỷ niệm lâu dài.
              </T>
            </p>
            <p>
              <T>
                Đó là lý do chúng tôi cam kết cung cấp một trải nghiệm ẩm thực
                tuyệt vời, từ lúc bạn bước qua cửa cho đến miếng cuối cùng của
                bữa ăn.
              </T>
            </p>
            <p>
              <T>
                Các đầu bếp của chúng tôi làm việc không ngừng để tạo ra những
                món ăn thể hiện tốt nhất các nguyên liệu theo mùa, được lấy từ
                địa phương, để mỗi đĩa ăn là một lễ kỷ niệm của hương vị và chất
                lượng.
              </T>
            </p>
          </article>
          <article>
            <small>04</small>
            <h2>
              <T>Địa chỉ</T>
            </h2>
            <p>
              <T>Số 1, đường Nguyễn Văn Linh, thành phố Đà Nẵng</T>
            </p>
            <p>
              <T>
                Gọi món bằng cách quét mã QR tại bàn, hoặc đặt bàn trước qua
                trang đặt bàn của Qrder.
              </T>
            </p>
          </article>
        </div>
      </section>
    </EditorialChrome>
  );
}

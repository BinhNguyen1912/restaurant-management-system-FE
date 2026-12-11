import Image from 'next/image';
import Link from 'next/link';

export function Photo({ file, alt }: { file: string; alt: string }) {
  return (
    <Image
      src={`/qrder-editorial/${file}`}
      alt={alt}
      width={file === 'hero.jpg' || file === 'story.jpg' ? 1672 : 512}
      height={file === 'hero.jpg' || file === 'story.jpg' ? 941 : 512}
      sizes="(max-width: 700px) 100vw, 60vw"
    />
  );
}

export function EditorialMiddle() {
  return (
    <>
      <section className="values" id="philosophy">
        <div className="values-intro reveal">
          <small>TRIẾT LÝ ẨM THỰC</small>
          <h2>
            Giữ vị.
            <br />
            <em>Giữ tình.</em>
          </h2>
          <p>
            Điều quý giá nhất của một bữa ăn không chỉ nằm trong hương vị, mà
            còn trong cách chúng ta dành thời gian cho nhau.
          </p>
        </div>
        <div className="value-grid">
          <article className="value-feature reveal">
            <Photo file="chef.jpg" alt="Bàn tay đầu bếp chuẩn bị nguyên liệu" />
            <div className="value-copy">
              <small>TỪ NGUYÊN LIỆU</small>
              <h3>
                Giản dị,
                <br />
                <em>mà tinh tế.</em>
              </h3>
              <p>Hương vị bắt đầu từ những điều gần gũi.</p>
            </div>
          </article>
          <div className="value-side">
            <article className="value-feature reveal">
              <Photo file="story.jpg" alt="Căn bếp Việt truyền thống" />
              <div className="value-copy">
                <small>TỪ CĂN BẾP</small>
                <h3>Chăm chút.</h3>
                <p>Gìn giữ tinh thần của từng món ăn.</p>
              </div>
            </article>
            <article className="value-feature reveal">
              <Photo file="hero.jpg" alt="Không gian bàn ăn" />
              <div className="value-copy">
                <small>TỪ BÀN ĂN</small>
                <h3>Sẻ chia.</h3>
                <p>Những khoảnh khắc đáng nhớ bên nhau.</p>
              </div>
            </article>
          </div>
        </div>
      </section>
      <section className="regions" id="regions">
        <small>BA MIỀN / MỘT BÀN ĂN</small>
        <h2 className="reveal">
          Đi qua <em>hương vị Việt.</em>
        </h2>
        <div className="region-grid">
          <a href="#menu" className="reveal">
            <Photo file="pho.jpg" alt="Phở" />
            <strong>Miền Bắc</strong>
          </a>
          <a href="#menu" className="reveal">
            <Photo file="bun.jpg" alt="Bún và thịt nướng" />
            <strong>Món bún Việt</strong>
          </a>
          <a href="#menu" className="reveal">
            <Photo file="xao.jpg" alt="Bánh xèo" />
            <strong>Miền Nam</strong>
          </a>
        </div>
      </section>
      <section className="spotlight">
        <div className="spotlight-photo reveal">
          <Photo file="pho.jpg" alt="Phở bò" />
        </div>
        <article className="reveal">
          <small>MÓN NỔI BẬT</small>
          <h2>
            Phở bò.
            <br />
            <em>Một vị nhớ.</em>
          </h2>
          <p>
            Nước dùng thơm, rau tươi và bánh phở mềm. Một lựa chọn quen thuộc
            cho bữa ăn hôm nay.
          </p>
          <a className="cta dark" href="#menu">
            Khám phá món
          </a>
        </article>
      </section>
    </>
  );
}

export function EditorialCommitment() {
  return (
    <>
      <section className="commitment">
        <div className="reveal">
          <small>ĐIỀU QRDER HƯỚNG TỚI</small>
          <h2>
            Không chỉ là
            <br />
            <em>một bữa ăn.</em>
          </h2>
          <p>
            Trân trọng nguyên liệu, gìn giữ hương vị và tạo không gian để những
            người thân yêu ngồi lại cùng nhau.
          </p>
        </div>
      </section>
    </>
  );
}

export function EditorialClosing() {
  return (
    <>
      <section className="feature" id="space">
        <div className="feature-photo reveal">
          <Photo file="hero.jpg" alt="Minh họa không gian bàn ăn Việt" />
        </div>
        <article className="reveal">
          <small>KHÔNG GIAN QRDER</small>
          <h2>
            Chậm lại.
            <br />
            <em>Thưởng thức.</em>
          </h2>
          <p>
            Gỗ mộc, ánh sáng dịu và một bàn ăn dành cho những câu chuyện chưa
            kể. Một không gian hiện đại, vẫn giữ tinh thần Việt.
          </p>
          <p className="booking-note">
            Gọi món bằng cách quét mã QR tại bàn. Muốn giữ bàn trước, bạn dùng
            trang đặt bàn.
          </p>
          <Link className="cta dark" href="/about">
            Tìm hiểu về Qrder
          </Link>
        </article>
      </section>
      <section className="closing">
        <small>QRDER / HƯƠNG VỊ VIỆT</small>
        <h2>
          Hẹn gặp bạn
          <br />
          <em>bên bàn ăn.</em>
        </h2>
        <Link className="cta" href="/booking">
          Đặt bàn
        </Link>{' '}
      </section>
    </>
  );
}

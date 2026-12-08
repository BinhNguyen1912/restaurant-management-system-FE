import Footer from '@/components/footer';
import PublicHeader from '@/components/PublicHeader';
import PublicMain from '@/components/public-main';

/**
 * Layout của nhóm route công khai.
 *
 * Hai thay đổi so với bản cũ, cả hai đều để trang chủ dựng lại theo bản bàn giao:
 *  - `<main>` chuyển vào `PublicMain` để trang chủ bỏ được đệm của layout (hero
 *    phải chạm mép), còn các trang khác giữ nguyên đệm;
 *  - `PublicHeader` dùng chung, sticky, tên thương hiệu là Qrder.
 */
export default function Layout({
  children,
  modal,
}: Readonly<{
  children: React.ReactNode;
  modal: React.ReactNode;
}>) {
  return (
    <div className="flex min-h-screen w-full flex-col relative">
      <PublicHeader />
      <PublicMain>
        {children}
        {modal}
      </PublicMain>
      <Footer />
    </div>
  );
}

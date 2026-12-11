import type { Metadata } from 'next';
import HomePage from './_home/home-page';

export const metadata: Metadata = {
  title: 'Qrder — Hương vị của ký ức',
  description:
    'Khám phá hương vị Việt, những câu chuyện bên bàn ăn và cách Qrder kết nối khách gọi món, căn bếp và nhà hàng.',
};

export default function Home() {
  return <HomePage />;
}

import { Suspense } from 'react';
import InvoiceListScreen from '@/app/manage/invoices/invoice-list-screen';

export const metadata = { title: 'Hoá đơn bán hàng' };

export default function InvoicesPage() {
  return (
    <Suspense>
      <InvoiceListScreen />
    </Suspense>
  );
}

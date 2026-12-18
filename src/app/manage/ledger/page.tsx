import { Suspense } from 'react';
import LedgerJournal from '@/app/manage/ledger/ledger-journal';
import { T } from '@/components/t';

export default function LedgerPage() {
  return (
    <main className="grid flex-1 items-start gap-4 p-4 sm:px-6 sm:py-0 md:gap-8">
      <div>
        <h1 className="text-lg font-semibold md:text-2xl">
          <T>Sổ cái</T>
        </h1>
        <p className="text-sm text-muted-foreground">
          <T>
            Kiểm tra sổ có cân và số dư từng tài khoản có hợp lý, rồi mở từng
            bút toán để xem dòng Nợ/Có.
          </T>
        </p>
      </div>
      <Suspense>
        <LedgerJournal />
      </Suspense>
    </main>
  );
}

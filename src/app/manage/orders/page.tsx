import OrderTable from '@/app/manage/orders/order-table';
import {
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
} from '@/components/ui/card';
import LowStockWarningDialog from '@/components/lowStockWarningDialog';
import CallStaffNotification from '@/components/CallStaffNotification';

import { Suspense } from 'react';
import { T } from '@/components/t';

export default function AccountsPage() {
  return (
    /*
      `min-w-0` trên con trực tiếp là BẮT BUỘC, không phải trang trí.

      `main` là grid một cột `1fr` = `minmax(auto, 1fr)`, mà mặc định của grid item là
      `min-width: auto`. Bảng đơn hàng có min-content ~643px, nên ở màn 390px nó đẩy cả
      trang rộng ra (đo được: scrollWidth 659 > viewport 390) — bảng vẫn cuộn trong khung
      `overflow-auto` của nó, nhưng CẢ TRANG bị tràn ngang. `min-w-0` cho phép con co lại
      đúng bằng cột, để việc cuộn chỉ xảy ra bên trong khung bảng.
    */
    <main className="grid flex-1 items-start gap-4 p-4 sm:px-6 sm:py-0 md:gap-8">
      <div className="min-w-0 space-y-2">
        <Card x-chunk="dashboard-06-chunk-0">
          <CardHeader>
            <CardTitle>
              <T>Đơn hàng</T>
            </CardTitle>
            <CardDescription>
              <T>Quản lý đơn hàng</T>
            </CardDescription>
          </CardHeader>
          <CardContent>
            <Suspense>
              <OrderTable />
            </Suspense>
          </CardContent>
        </Card>
        <LowStockWarningDialog />
        <CallStaffNotification />
      </div>
    </main>
  );
}

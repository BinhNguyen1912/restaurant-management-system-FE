import { Suspense } from 'react';
import {
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
} from '@/components/ui/card';
import ReservationBoard from '@/app/manage/reservations/reservation-board';
import { T } from '@/components/t';

/**
 * Màn hình lễ tân (plan §F1 lát cắt 4).
 *
 * Nằm trong khu vực quản lý, tách khỏi trang khách tự đặt bàn (`/reservers`): hai màn hình phục vụ
 * hai người khác nhau, và trộn chúng là mở đường cho khách bấm nút của lễ tân.
 */
export default function ReservationsPage() {
  return (
    <main className="grid flex-1 items-start gap-4 p-4 sm:px-6 sm:py-0 md:gap-8">
      <Card>
        <CardHeader>
          <CardTitle>
            <T>Đặt bàn hôm nay</T>
          </CardTitle>
          <CardDescription>
            <T>
              Ai sắp tới, ai đang ngồi, ai không tới — và bấm đúng hành động cho
              trạng thái đó.
            </T>
          </CardDescription>
        </CardHeader>
        <CardContent>
          <Suspense>
            <ReservationBoard />
          </Suspense>
        </CardContent>
      </Card>
    </main>
  );
}

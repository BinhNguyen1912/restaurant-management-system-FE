'use client';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Input } from '@/components/ui/input';
import { Button } from '@/components/ui/button';
import { endOfDay, format, startOfDay } from 'date-fns';
import { useEffect, useState } from 'react';
import dynamic from 'next/dynamic';
import { useDashBoardIndicators } from '@/app/queries/useIndicator';
import { formatCurrency } from '@/lib/utils';
import { useAppStore } from '@/components/app-provider';
import DateRangePresetSelect from '@/components/date-range-preset-select';
import type { DatePreset } from '@/lib/date-presets';

/**
 * Biểu đồ dùng recharts (~112kB) chỉ cần khi dashboard vẽ số liệu:
 * tách sang chunk riêng, không nằm trong First Load JS của trang.
 */
const RevenueAreaChart = dynamic(
  () => import('@/app/manage/dashboard/revenue-line-chart').then((mod) => mod.RevenueAreaChart),
  {
    ssr: false,
    loading: () => <Skeleton height={300} radius={8} />,
  },
);
const DishBarChart = dynamic(
  () => import('@/app/manage/dashboard/dish-bar-chart').then((mod) => mod.DishBarChart),
  {
    ssr: false,
    loading: () => <Skeleton height={300} radius={8} />,
  },
);
/** 2 biểu đồ phụ cũng tách chunk: chỉ tải khi đã vào dashboard */
const RevenueCompositionChart = dynamic(
  () => import('@/app/manage/dashboard/revenue-composition-chart'),
  { ssr: false, loading: () => <Skeleton height={240} radius={8} /> },
);
const PaymentMethodChart = dynamic(
  () => import('@/app/manage/dashboard/payment-method-chart'),
  { ssr: false, loading: () => <Skeleton height={240} radius={8} /> },
);
import { toast } from 'react-toastify';
import NewOrderSound from '@/components/newOrderSound';
import LowStockWarningDialog from '@/components/lowStockWarningDialog';
import { useI18n } from '@/i18n/locale-provider';
import { Skeleton } from '@/components/ui/skeleton';
import { T } from '@/components/t';
import OverviewCards from '@/app/manage/dashboard/overview-cards';

import {
  GuestCreateNewOrderType,
  OrderResType,
} from '@/app/ValidationSchemas/order.schema';
const initFromDate = startOfDay(new Date());
const initToDate = endOfDay(new Date());
export default function DashboardMain() {
  const { t } = useI18n();
  const [fromDate, setFromDate] = useState(initFromDate);
  const [toDate, setToDate] = useState(initToDate);
  /** mốc đang áp; sửa tay một đầu thì bỏ mốc để ô chọn không nói sai khoảng */
  const [preset, setPreset] = useState<DatePreset | undefined>('today');
  const { data, isLoading, error } = useDashBoardIndicators({
    fromDate: fromDate.toISOString(),
    toDate: toDate.toISOString(),
  });

  const revenue = data?.payload?.revenue || 0;
  const guestCount = data?.payload?.guestCount || 0;
  const orderCount = data?.payload?.orderCount || 0;
  const servingTableCount = data?.payload?.servingTableCount || 0;

  const revenueByDate = data?.payload?.revenueByDate || [];
  const productIndicator = data?.payload?.productIndicator || [];
  const resetDateFilter = () => {
    setFromDate(initFromDate);
    setToDate(initToDate);
    setPreset('today');
  };
  const socket = useAppStore((state) => state.socket);
  const [hasNewOrder, setHasNewOrder] = useState(false);

  useEffect(() => {
    if (socket?.connected) {
      onConnect();
    }

    function onConnect() {
      console.log('connected', socket?.id);
    }
    function onDisconnect() {}

    function onNewOrder(data: any) {
      // Kiểm tra data có tồn tại không
      if (!data) {
        console.error('❌ No data received in new-order event');
        return;
      }

      // Xử lý cả trường hợp data là object đơn hoặc mảng
      let orderData;
      if (Array.isArray(data)) {
        if (data.length === 0) {
          return;
        }
        orderData = data[0]; // Lấy đơn hàng đầu tiên
      } else {
        orderData = data;
      }

      // Kiểm tra orderData có tồn tại không
      if (!orderData) {
        return;
      }

      // Kiểm tra orderData có cấu trúc đúng không
      if (typeof orderData !== 'object') {
        return;
      }

      const guest = orderData?.guest;
      const tableNode = orderData?.tableNode;
      const items = orderData?.items;

      if (!guest) {
        console.error('❌ No guest found in order data');
        return;
      }

      // Báo âm thanh
      setHasNewOrder(true);
      setTimeout(() => setHasNewOrder(false), 1000);

      // Hiển thị toast thông báo
      toast.warning(
        `Khách hàng ${guest?.name} vừa đặt ${items?.length || 1} món mới tại bàn ${tableNode?.name || 'không xác định'}`,
        {
          hideProgressBar: true,
          autoClose: 2000,
          icon: false,
        },
      );
    }

    socket?.on('new-order', onNewOrder);
    //lang nghe
    socket?.on('connect', onConnect);
    //huy lang nghe
    socket?.on('disconnect', onDisconnect);

    // socket?.on('update-order', onUpdateOrder);
    return () => {
      socket?.off('connect', onConnect);
      socket?.off('disconnect', onDisconnect);

      // socket?.off('update-order', onUpdateOrder);
      socket?.off('new-order', onNewOrder);
    };
  }, [socket]);

  // `yyyy-MM-dd` theo giờ địa phương: cắt chuỗi ISO để không bị lùi/tiến 1 ngày do UTC
  const toDayString = (date: Date) =>
    `${date.getFullYear()}-${String(date.getMonth() + 1).padStart(2, '0')}-${String(date.getDate()).padStart(2, '0')}`;

  return (
    <div className="space-y-4">
      {/*
        Thanh lọc ngày: canh ĐÁY (`items-end`) và mọi điều khiển cao đúng 40px.

        Trước đây thanh này là `flex-wrap gap-2` không canh gì, nên mỗi điều khiển tự quyết chiều
        cao: "Khoảng nhanh" có nhãn phía trên (cao 60px), các ô ngày có nhãn ngang, còn Reset chỉ cao
        40px. Kết quả là Reset trôi lên ngang hàng với nhãn, ba độ cao khác nhau — đúng kiểu "cái
        trên cái thấp".
      */}
      <div className="flex flex-wrap items-end gap-2">
        <DateRangePresetSelect
          value={preset}
          onChange={(range, next) => {
            // Ô chọn trả `yyyy-MM-dd`; dashboard dùng Date cho cả hai đầu nên đổi ở đây.
            setFromDate(startOfDay(new Date(`${range.from}T00:00:00`)));
            setToDate(endOfDay(new Date(`${range.to}T00:00:00`)));
            setPreset(next);
          }}
        />
        <div className="flex items-center gap-2">
          <NewOrderSound hasNewOrder={hasNewOrder} />
          <span className="text-sm">{t("Từ")}</span>
          <Input
            type="datetime-local"
            placeholder={t("Từ ngày")}
            className="h-10 text-sm"
            value={format(fromDate, 'yyyy-MM-dd HH:mm').replace(' ', 'T')}
            onChange={(event) => {
              setFromDate(new Date(event.target.value));
              setPreset(undefined);
            }}
          />
        </div>
        <div className="flex items-center gap-2">
          <span className="text-sm">{t("Đến")}</span>
          <Input
            type="datetime-local"
            placeholder={t("Đến ngày")}
            className="h-10 text-sm"
            value={format(toDate, 'yyyy-MM-dd HH:mm').replace(' ', 'T')}
            onChange={(event) => {
              setToDate(new Date(event.target.value));
              setPreset(undefined);
            }}
          />
        </div>
        <Button className="h-10" variant={'outline'} onClick={resetDateFilter}>
          Reset
        </Button>
      </div>
      {/* Tổng quan: doanh thu / sau thuế / hoá đơn / trả hàng / thuần + % so kỳ trước và tháng trước */}
      <OverviewCards fromDate={toDayString(fromDate)} toDate={toDayString(toDate)} />

      <div className="grid gap-4 md:grid-cols-2 lg:grid-cols-4">
        <Card>
          <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
            <CardTitle className="text-sm font-medium">
              <T>Tổng doanh thu</T>
            </CardTitle>
            <svg
              xmlns="http://www.w3.org/2000/svg"
              viewBox="0 0 24 24"
              fill="none"
              stroke="currentColor"
              strokeLinecap="round"
              strokeLinejoin="round"
              strokeWidth="2"
              className="h-4 w-4 text-muted-foreground"
            >
              <path d="M12 2v20M17 5H9.5a3.5 3.5 0 0 0 0 7h5a3.5 3.5 0 0 1 0 7H6" />
            </svg>
          </CardHeader>
          <CardContent>
            <div className="text-2xl font-bold">{formatCurrency(revenue)}</div>
          </CardContent>
        </Card>
        <Card>
          <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
            <CardTitle className="text-sm font-medium">{t("Khách")}</CardTitle>
            <svg
              xmlns="http://www.w3.org/2000/svg"
              viewBox="0 0 24 24"
              fill="none"
              stroke="currentColor"
              strokeLinecap="round"
              strokeLinejoin="round"
              strokeWidth="2"
              className="h-4 w-4 text-muted-foreground"
            >
              <path d="M16 21v-2a4 4 0 0 0-4-4H6a4 4 0 0 0-4 4v2" />
              <circle cx="9" cy="7" r="4" />
              <path d="M22 21v-2a4 4 0 0 0-3-3.87M16 3.13a4 4 0 0 1 0 7.75" />
            </svg>
          </CardHeader>
          <CardContent>
            <div className="text-2xl font-bold">{guestCount}</div>
            <p className="text-xs text-muted-foreground">{t("Gọi món")}</p>
          </CardContent>
        </Card>
        <Card>
          <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
            <CardTitle className="text-sm font-medium">{t("Đơn hàng")}</CardTitle>
            <svg
              xmlns="http://www.w3.org/2000/svg"
              viewBox="0 0 24 24"
              fill="none"
              stroke="currentColor"
              strokeLinecap="round"
              strokeLinejoin="round"
              strokeWidth="2"
              className="h-4 w-4 text-muted-foreground"
            >
              <rect width="20" height="14" x="2" y="5" rx="2" />
              <path d="M2 10h20" />
            </svg>
          </CardHeader>
          <CardContent>
            <div className="text-2xl font-bold">{orderCount}</div>
            <p className="text-xs text-muted-foreground">{t("Đã thanh toán")}</p>
          </CardContent>
        </Card>
        <Card>
          <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
            <CardTitle className="text-sm font-medium">
              <T>Bàn đang phục vụ</T>
            </CardTitle>
            <svg
              xmlns="http://www.w3.org/2000/svg"
              viewBox="0 0 24 24"
              fill="none"
              stroke="currentColor"
              strokeLinecap="round"
              strokeLinejoin="round"
              strokeWidth="2"
              className="h-4 w-4 text-muted-foreground"
            >
              <path d="M22 12h-4l-3 9L9 3l-3 9H2" />
            </svg>
          </CardHeader>
          <CardContent>
            <div className="text-2xl font-bold">{servingTableCount}</div>
          </CardContent>
        </Card>
      </div>
      <div className="grid gap-4 md:grid-cols-2 lg:grid-cols-7">
        <div className="md:col-span-2 lg:col-span-4">
          <RevenueAreaChart revenueByDate={revenueByDate} />
        </div>
        <div className="md:col-span-2 lg:col-span-3">
          <DishBarChart productIndicator={productIndicator} />
        </div>
        <div className="md:col-span-1 lg:col-span-4">
          <RevenueCompositionChart fromDate={toDayString(fromDate)} toDate={toDayString(toDate)} />
        </div>
        <div className="md:col-span-1 lg:col-span-3">
          <PaymentMethodChart fromDate={toDayString(fromDate)} toDate={toDayString(toDate)} />
        </div>
        <NewOrderSound hasNewOrder={hasNewOrder} />
        <LowStockWarningDialog />
      </div>
    </div>
  );
}

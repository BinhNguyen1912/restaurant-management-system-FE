/* eslint-disable @typescript-eslint/no-unused-expressions */
'use client';
import { OrderStatus } from '@/app/constants/type';
import { isOrderSettled } from '@/lib/order-settlement';
// import { usePayGuestOrders } from '@/app/queries/useOrder';

import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import {
  OrderStatusIcon,
  formatCurrency,
  formatDateTimeToLocaleString,
  formatDateTimeToTimeString,
  getVietnameseOrderStatus,
  handleErrorApi,
} from '@/lib/utils';
import {
  ALargeSmall,
  Check,
  ConciergeBell,
  CookingPot,
  HandCoins,
  Loader,
} from 'lucide-react';
import SafeImage from '@/components/SafeImage';
import OrderMoneyBreakdown from '@/components/OrderMoneyBreakdown';
import { Fragment, useState } from 'react';
import { OrdersListResType } from '@/app/ValidationSchemas/order.schema';
import { usePayOrdersByGuestMutation } from '@/app/queries/useOrder';
import { useOpenOrderSplit } from '@/app/queries/useOrderSplit';
import OrderSplitPanel from '@/app/manage/orders/order-split-panel';
import { toast } from 'react-toastify';
import { T } from '@/components/t';
import { useI18n } from '@/i18n/locale-provider';
import {
  AlertDialog,
  AlertDialogCancel,
  AlertDialogContent,
  AlertDialogDescription,
  AlertDialogFooter,
  AlertDialogHeader,
  AlertDialogTitle,
} from '@/components/ui/alert-dialog';

type Guest = OrdersListResType['data'][0]['guest'];
type Orders = OrdersListResType['data'];
export default function OrderGuestDetail({
  guest,
  orders,
  refetch,
}: {
  guest?: Guest;
  orders?: Orders;
  refetch?: () => void;
}) {
  const { t } = useI18n();
  const safeGuest = guest!;
  const safeOrders = orders!;

  /**
   * Hai nhóm đơn của khách, phân theo **tiền đã thu** chứ không theo `order.status`.
   *
   * Quy tắc nằm ở `@/lib/order-settlement` để màn khách và màn quản lý không thể lệch nhau: in
   * hai bản sao thì một bản sẽ bị sửa trước bản kia.
   */
  const ordersFilterToPurchase = safeGuest
    ? safeOrders.filter(
        (order) =>
          !isOrderSettled(order) && order.status !== OrderStatus.CANCELLED,
      )
    : [];
  const purchasedOrderFilter = safeGuest
    ? safeOrders.filter(
        (order) =>
          isOrderSettled(order) && order.status !== OrderStatus.CANCELLED,
      )
    : [];

  const usePayForGuest = usePayOrdersByGuestMutation();
  /**
   * Hoá đơn đang tách thì KHÔNG thu cả loạt được (BE trả Error.OrderHasOpenSplit): tiền đã thu từng
   * phần rồi, thu lại là thu hai lần. Nút phải tắt theo đúng sự thật đó.
   */
  const openSplit = useOpenOrderSplit(safeGuest?.id);
  // Kế hoạch VỪA HOÀN TẤT vẫn được trả về để in phiếu từng phần, nhưng nó KHÔNG chặn thu tiền:
  // chỉ kế hoạch còn mở mới chia tiền của bàn, lúc đó mới không được thu cả loạt.
  const splitIsOpen = openSplit.data?.payload?.split?.status === 'OPEN';
  /** Bấm thu tiền là thao tác tiền thật: phải xác nhận và hiện số tiền trước khi gọi API. */
  const [confirmOpen, setConfirmOpen] = useState(false);

  const pay = async () => {
    if (usePayForGuest.isPending || !safeGuest) return;
    try {
      await usePayForGuest.mutateAsync({ guestId: safeGuest.id });
      setConfirmOpen(false);

      // Show success toast
      toast.success(
        `Đã thanh toán thành công ${ordersFilterToPurchase.length} đơn hàng cho khách ${safeGuest.name}!`,
        {
          hideProgressBar: true,
          autoClose: 3000,
        },
      );

      // Refresh orders list
      if (refetch) {
        await refetch();
        toast.info(t('Đang làm mới dữ liệu...'), {
          autoClose: 1000,
        });
      }
    } catch (error) {
      handleErrorApi({ error });
    }
  };

  // Tổng hợp tiền của các đơn CHƯA thanh toán — dùng số server trả (đã bóc tách phí/thuế)
  const unpaidTotals = ordersFilterToPurchase.reduce(
    (acc, order) => {
      const itemTotal = (order.items ?? []).reduce(
        (total, item) => total + item.quantity * item.skuPrice,
        0,
      );
      return {
        subtotal: acc.subtotal + (order.subtotal ?? itemTotal),
        discountTotal: acc.discountTotal + (order.discountTotal ?? 0),
        serviceChargeAmount:
          acc.serviceChargeAmount + (order.serviceChargeAmount ?? 0),
        serviceChargeRate: order.serviceChargeRate ?? acc.serviceChargeRate,
        taxTotal: acc.taxTotal + (order.taxTotal ?? 0),
        taxRate: order.taxRate ?? acc.taxRate,
        pricesIncludeTax: acc.pricesIncludeTax,
        grandTotal: acc.grandTotal + (order.grandTotal ?? itemTotal),
      };
    },
    {
      subtotal: 0,
      discountTotal: 0,
      serviceChargeAmount: 0,
      serviceChargeRate: undefined as number | undefined,
      taxTotal: 0,
      taxRate: undefined as number | undefined,
      pricesIncludeTax: undefined as boolean | undefined,
      grandTotal: 0,
    },
  );

  /**
   * Các đơn chưa thu có thể gọi cả món chịu mức VAT khác nhau (bia 10% + đồ ăn 8%). Khi đó dòng
   * "VAT" trên màn hình không được ghi một mức cụ thể — con số là tổng của nhiều mức.
   */
  const unpaidMixedTaxRates =
    new Set(
      ordersFilterToPurchase.flatMap((order) =>
        (order.items ?? [])
          .filter((item) => !item.voidedAt)
          .map((item) => Number(item.taxRate ?? order.taxRate ?? 0)),
      ),
    ).size > 1;

  return (
    <div className="space-y-2 text-sm">
      {safeGuest && (
        <Fragment>
          <div className="space-x-1">
            <span className="font-semibold">{t('Tên:')}</span>
            <span>{safeGuest.name}</span>
            <span className="font-semibold">(#{safeGuest.id})</span>
            <span>|</span>
            <span className="font-semibold">{t('Tên bàn:')}</span>
            <span>{safeGuest.tableNode?.name}</span>
          </div>
        </Fragment>
      )}

      <div className="space-y-1">
        <div className="font-semibold">{t('Đơn hàng:')}</div>
        {safeOrders.map((order, index) => {
          // Kiểm tra nếu order không có items hoặc items rỗng
          if (!order.items || order.items.length === 0) {
            return (
              <div key={order.id} className="flex gap-2 items-center text-xs">
                <span className="w-[10px]">{index + 1}</span>
                <span>{t('Không có sản phẩm')}</span>
              </div>
            );
          }

          const firstItem = order.items[0];
          const productImages = firstItem.product?.images || [];
          const defaultImage = firstItem.image || '/placeholder.png';

          return (
            <div key={order.id} className="flex gap-2 items-center text-xs">
              <span className="w-[10px]">{index + 1}</span>
              <span title={getVietnameseOrderStatus(order.status)}>
                {order.status === OrderStatus.PENDING && (
                  <Loader className="w-4 h-4" />
                )}
                {order.status === OrderStatus.CONFIRMED && (
                  <ConciergeBell className="w-4 h-4" />
                )}
                {order.status === OrderStatus.CANCELLED && (
                  <ALargeSmall className="w-4 h-4 text-red-400" />
                )}
                {order.status === OrderStatus.PREPARING && (
                  <CookingPot className="w-4 h-4 text-red-400" />
                )}
                {order.status === OrderStatus.COMPLETED && (
                  <Check className="w-4 h-4 text-red-400" />
                )}
                {order.status === OrderStatus.PAID && (
                  <OrderStatusIcon.PAID className="w-4 h-4 text-yellow-400" />
                )}
              </span>
              <SafeImage
                src={productImages[0] || defaultImage}
                alt={firstItem.productName}
                title={firstItem.productName}
                width={30}
                height={30}
                className="h-[30px] w-[30px] rounded object-cover"
              />
              <span
                className="truncate w-[70px] sm:w-[100px]"
                title={firstItem.productName}
              >
                {firstItem.productName}-{firstItem.skuValue}
              </span>
              <span
                className="font-semibold"
                title={`Tổng: ${firstItem.quantity}`}
              >
                x{firstItem.quantity}
              </span>
              <span className="italic">
                {formatCurrency(
                  order.grandTotal ?? firstItem.quantity * firstItem.skuPrice,
                )}
              </span>
              <span
                className="hidden sm:inline"
                title={`Tạo: ${formatDateTimeToLocaleString(
                  order.createdAt,
                )} | Cập nhật: ${formatDateTimeToLocaleString(order.updatedAt)}
          `}
              >
                {formatDateTimeToLocaleString(order.createdAt)}
              </span>
              <span
                className="sm:hidden"
                title={`Tạo: ${formatDateTimeToLocaleString(
                  order.createdAt,
                )} | Cập nhật: ${formatDateTimeToLocaleString(order.updatedAt)}
          `}
              >
                {formatDateTimeToTimeString(order.createdAt)}
              </span>
            </div>
          );
        })}
      </div>

      <div className="rounded-md border p-2">
        <div className="mb-1 text-xs font-semibold">{t('Chưa thanh toán')}</div>
        <OrderMoneyBreakdown
          subtotal={unpaidTotals.subtotal}
          discountTotal={unpaidTotals.discountTotal}
          serviceChargeAmount={unpaidTotals.serviceChargeAmount}
          serviceChargeRate={unpaidTotals.serviceChargeRate}
          taxTotal={unpaidTotals.taxTotal}
          taxRate={unpaidTotals.taxRate}
          pricesIncludeTax={unpaidTotals.pricesIncludeTax}
          grandTotal={unpaidTotals.grandTotal}
          mixedTaxRates={unpaidMixedTaxRates}
        />
      </div>
      <div className="space-x-1">
        <span className="font-semibold">{t('Đã thanh toán:')}</span>
        <Badge variant={'outline'}>
          <span>
            {formatCurrency(
              // Dùng `grandTotal` của server (đã gồm phí/thuế/giảm giá). Cộng `items[0]` như trước
              // chỉ tính món đầu tiên và bỏ toàn bộ món còn lại ⇒ con số tiền sai.
              purchasedOrderFilter.reduce(
                (acc, order) =>
                  acc +
                  (order.grandTotal ??
                    (order.items ?? []).reduce(
                      (total, item) => total + item.quantity * item.skuPrice,
                      0,
                    )),
                0,
              ),
            )}
          </span>
        </Badge>
      </div>

      <div>
        <Button
          className="w-full"
          size={'sm'}
          variant={'secondary'}
          disabled={
            ordersFilterToPurchase.length === 0 ||
            usePayForGuest.isPending ||
            splitIsOpen
          }
          onClick={() => setConfirmOpen(true)}
        >
          {usePayForGuest.isPending
            ? t('Đang thu tiền...')
            : `${t('Thanh toán tất cả')} (${ordersFilterToPurchase.length} ${t('đơn')})`}
        </Button>
      </div>

      {safeGuest ? (
        <OrderSplitPanel
          guestId={safeGuest.id}
          orders={ordersFilterToPurchase}
        />
      ) : null}

      <AlertDialog open={confirmOpen} onOpenChange={setConfirmOpen}>
        <AlertDialogContent>
          <AlertDialogHeader>
            <AlertDialogTitle>{t('Xác nhận thu tiền mặt')}</AlertDialogTitle>
            <AlertDialogDescription>
              {t('Thu tiền')} <b>{ordersFilterToPurchase.length}</b>{' '}
              {t('đơn của khách')} <b>{safeGuest?.name}</b>, {t('tổng')}{' '}
              <b>{formatCurrency(unpaidTotals.grandTotal)}</b>.{' '}
              {t(
                'Thao tác này ghi sổ cái và không hoàn tác được (sai phải huỷ đơn để hoàn tiền).',
              )}
            </AlertDialogDescription>
          </AlertDialogHeader>
          <AlertDialogFooter>
            <AlertDialogCancel disabled={usePayForGuest.isPending}>
              {t('Huỷ')}
            </AlertDialogCancel>
            <Button onClick={pay} disabled={usePayForGuest.isPending}>
              <HandCoins className="mr-1 h-4 w-4" />
              {usePayForGuest.isPending
                ? t('Đang thu...')
                : t('Xác nhận thu tiền')}
            </Button>
          </AlertDialogFooter>
        </AlertDialogContent>
      </AlertDialog>
    </div>
  );
}

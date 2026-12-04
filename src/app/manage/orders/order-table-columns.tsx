/* eslint-disable @typescript-eslint/no-unused-vars */
'use client';

import { DotsHorizontalIcon } from '@radix-ui/react-icons';
import { ColumnDef } from '@tanstack/react-table';
import { Button } from '@/components/ui/button';
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuLabel,
  DropdownMenuSeparator,
  DropdownMenuTrigger,
} from '@/components/ui/dropdown-menu';
import { useContext } from 'react';
import {
  formatCurrency,
  formatDateTimeToLocaleString,
  getVietnameseOrderStatus,
  simpleMatchText,
} from '@/lib/utils';
import SafeImage from '@/components/SafeImage';
import { Badge } from '@/components/ui/badge';
import {
  Popover,
  PopoverContent,
  PopoverTrigger,
} from '@/components/ui/popover';
import { OrderTableContext } from '@/app/manage/orders/order-table';
import OrderGuestDetail from '@/app/manage/orders/order-guest-detail';

/**
 * Nhãn + màu cho trạng thái đơn.
 *
 * `READY` đọc ra "Sẵn sàng lên món" vì đây là thứ người phục vụ nhìn để biết có món đang chờ bưng.
 *
 * `COMPLETED` là "Đã phục vụ", KHÔNG phải "Hoàn tất": trong bảng chuyển trạng thái `COMPLETED` đứng
 * TRƯỚC `PAID`, nên đơn đã phục vụ xong vẫn CHƯA thu tiền. Gọi nó là "hoàn tất" khiến thu ngân tin
 * đơn đã chốt sổ và bỏ qua bước thu tiền — đúng câu hỏi "sao chưa thu tiền lại hoàn tất?"
 */
const ORDER_STATUS_BADGE: Record<string, { label: string; className: string }> = {
  PENDING: { label: 'Chờ xác nhận', className: 'border-amber-300 bg-amber-50 text-amber-800' },
  CONFIRMED: { label: 'Đã xác nhận', className: 'border-sky-300 bg-sky-50 text-sky-800' },
  PREPARING: { label: 'Đang chuẩn bị', className: 'border-orange-300 bg-orange-50 text-orange-800' },
  READY: { label: 'Sẵn sàng lên món', className: 'border-emerald-300 bg-emerald-50 text-emerald-800' },
  COMPLETED: { label: 'Đã phục vụ — chưa thu tiền', className: 'border-violet-300 bg-violet-50 text-violet-800' },
  PAID: { label: 'Đã thanh toán', className: 'border-emerald-400 bg-emerald-100 text-emerald-900' },
  CANCELLED: { label: 'Đã huỷ', className: 'border-rose-300 bg-rose-50 text-rose-800' },
};
import {
  OrderStatus,
  OrderStatusValues,
  OrderType,
} from '@/app/constants/type';
import { OrdersListResType } from '@/app/ValidationSchemas/order.schema';
import { T } from '@/components/t';
import { useI18n } from '@/i18n/locale-provider';
import { tr } from '@/i18n/tr';

type OrderItem = OrdersListResType['data'][0];
const orderTableColumns: ColumnDef<OrderItem>[] = [
  {
    /**
     * Mã đơn — cột nhận diện để đọc/nói chuyện với nhau ("đơn #123"), và là chỗ bám mắt khi cuộn
     * ngang bảng trên màn hẹp. Dùng `id` thật của bản ghi, không sinh mã trang trí.
     */
    accessorKey: 'id',
    header: 'Mã đơn',
    cell: ({ row }) => (
      <span className="font-mono text-xs font-semibold tabular-nums">
        #{row.original.id}
      </span>
    ),
    filterFn: (row, columnId, filterValue: string) => {
      if (!filterValue) return true;
      return String(row.getValue(columnId)).includes(String(filterValue).replace('#', ''));
    },
    enableHiding: false,
  },
  {
    accessorKey: 'tableNodeId',
    header: 'Bàn',
    cell: ({ row }) => <div>{row.getValue('tableNodeId')}</div>,
    filterFn: (row, columnId, filterValue: string) => {
      if (filterValue === undefined) return true;
      return simpleMatchText(
        String(row.getValue(columnId)),
        String(filterValue),
      );
    },
  },
  {
    accessorKey: 'type',
    header: 'Loại',
    cell: ({ row }) => {
      const type = row.getValue('type') as string;
      const getTypeLabel = (type: string) => {
        switch (type) {
          case OrderType.AT_TABLE:
            return 'Tại bàn';
          case OrderType.ONLINE:
            return 'Online';
          case OrderType.RESERVATION:
            return 'Đặt trước';
          default:
            return type;
        }
      };

      const getTypeVariant = (type: string) => {
        switch (type) {
          case OrderType.AT_TABLE:
            return 'default';
          case OrderType.ONLINE:
            return 'secondary';
          case OrderType.RESERVATION:
            return 'outline';
          default:
            return 'default';
        }
      };

      return <Badge variant={getTypeVariant(type)}>{getTypeLabel(type)}</Badge>;
    },
    filterFn: (row, columnId, filterValue: string) => {
      if (filterValue === undefined) return true;
      return simpleMatchText(
        String(row.getValue(columnId)),
        String(filterValue),
      );
    },
  },
  {
    id: 'guestName',
    header: 'Khách hàng',
    cell: function Cell({ row }) {
      const { orderObjectByGuestId, refetchOrderList } =
        useContext(OrderTableContext);
      const guest = row.original.guest;
      return (
        <div>
          {!guest && (
            <div>
              <span>{tr("Đã bị xóa")}</span>
            </div>
          )}
          {guest && (
            <Popover>
              <PopoverTrigger>
                <div>
                  <span>{guest.name}</span>
                  <span className="font-semibold">(#{guest.id})</span>
                </div>
              </PopoverTrigger>
              <PopoverContent className="w-[320px] sm:w-[440px]">
                <OrderGuestDetail
                  guest={guest}
                  orders={orderObjectByGuestId[guest.id]}
                  refetch={refetchOrderList}
                />
              </PopoverContent>
            </Popover>
          )}
        </div>
      );
    },
    filterFn: (row, columnId, filterValue: string) => {
      if (filterValue === undefined) return true;
      return simpleMatchText(
        row.original.guest?.name ?? 'Đã bị xóa',
        String(filterValue),
      );
    },
  },
  {
    id: 'dishName',
    header: 'Món ăn',
    cell: ({ row }) => {
      /**
       * `items[0]` có thể không tồn tại, `product` có thể null (SKU đã xoá khỏi danh mục),
       * `images` cũng có thể null. Truy cập thẳng như trước làm CẢ TRANG ĐƠN trắng: chỉ một
       * dòng dữ liệu xấu là thu ngân không xem được bất kỳ đơn nào (đã thấy trên trình duyệt).
       */
      const item = row.original.items?.[0];
      const image = item?.product?.images?.[0] ?? '';
      // `productName` là ảnh chụp lúc gọi món nên luôn có khi dòng món còn tồn tại; nhánh dự
      // phòng chỉ xảy ra khi đơn không còn dòng nào (ví dụ đơn đã bị gộp sang đơn khác).
      const name = item?.productName ?? 'Không còn món';
      const variant = item?.skuValue ? `-${item.skuValue}` : '';
      const quantity = item?.quantity ?? 0;
      const price = item?.skuPrice ?? 0;

      return (
        <div className="flex items-center gap-2">
          <Popover>
            <PopoverTrigger asChild>
              {/* Bọc trong <button>: `SafeImage` là function component không có ref, mà
                  `asChild` cần một phần tử nhận được ref (React cảnh báo và popover
                  không bám đúng chỗ). */}
              <button type="button" aria-label={name} className="shrink-0">
                <SafeImage
                  src={image}
                  alt={name}
                  width={50}
                  height={50}
                  className="rounded-md object-cover w-[50px] h-[50px] cursor-pointer"
                />
              </button>
            </PopoverTrigger>
            <PopoverContent>
              <div className="flex flex-wrap gap-2">
                <SafeImage
                  src={image}
                  alt={name}
                  width={100}
                  height={100}
                  className="rounded-md object-cover w-[100px] h-[100px]"
                />
                <div className="space-y-1 text-sm">
                  <h3 className="font-semibold">
                    {name}
                    {variant}
                  </h3>
                  <div className="italic">{formatCurrency(price)}</div>
                </div>
              </div>
            </PopoverContent>
          </Popover>

          <div className="space-y-2">
            <div className="flex items-center gap-2">
              <span>
                {' '}
                {name}
                {variant}
              </span>
              <Badge className="px-1" variant={'secondary'}>
                x{quantity}
              </Badge>
            </div>
            <span className="italic">{formatCurrency(price * quantity)}</span>
          </div>
        </div>
      );
    },
  },
  {
    accessorKey: 'status',
    header: 'Trạng thái',
    cell: function Cell({ row }) {
      /*
       * Trạng thái đơn KHÔNG còn là ô chọn tự do.
       *
       * Trước đây đây là một `<Select>` liệt kê PENDING/CONFIRMED/PREPARING/READY, và chọn một
       * bước bị nhảy cóc (ví dụ đơn PENDING → READY, hoặc đơn đã COMPLETED → PREPARING) làm BE trả
       * `Error.InvalidStatusTransition` — đúng lỗi người dùng gặp. Bảng chuyển trạng thái không cho
       * nhảy cóc vì lý do thật: `READY` nghĩa là "mọi món đã nấu xong", không phải một nhãn ai đó
       * dán lên đơn.
       *
       * Giờ trạng thái do MÓN quyết định (bếp bấm đang làm / xong), và bước cuối do nút "Đã lên
       * món" trong màn hình bếp chốt thành `COMPLETED`. Ở đây chỉ đọc trạng thái ra.
       *
       * Ngoại lệ duy nhất còn lại là HUỶ ĐƠN — thao tác có lý do bắt buộc và có hoàn tiền, nằm ở
       * menu hành động của dòng, không phải trong ô này.
       */
      const current = String(row.getValue('status')) as keyof typeof ORDER_STATUS_BADGE;
      const badge = ORDER_STATUS_BADGE[current] ?? { label: current, className: 'border-slate-300 text-slate-700' };
      return (
        <Badge variant="outline" className={badge.className} data-testid={`order-status-${row.original.id}`}>
          {badge.label}
        </Badge>
      );
    },
  },
  {
    id: 'orderHandlerName',
    header: 'Người xử lý',
    cell: ({ row }) => <div>{row.original.createdBy?.name}</div>,
  },
  {
    accessorKey: 'createdAt',
    header: () => <div>{tr("Tạo/Cập nhật")}</div>,
    cell: ({ row }) => (
      <div className="space-y-2 text-sm">
        <div className="flex items-center space-x-4">
          {formatDateTimeToLocaleString(row.getValue('createdAt'))}
        </div>
        <div className="flex items-center space-x-4">
          {formatDateTimeToLocaleString(
            row.original.updatedAt as unknown as string,
          )}
        </div>
      </div>
    ),
  },
  {
    id: 'actions',
    enableHiding: false,
    cell: function Actions({ row }) {
      const { setOrderIdEdit, setOrderIdInvoice } =
        useContext(OrderTableContext);
      const openEditOrder = () => {
        setOrderIdEdit(row.original.id);
      };
      const openInvoice = () => {
        setOrderIdInvoice(row.original.id);
      };

      return (
        <DropdownMenu modal={false}>
          <DropdownMenuTrigger asChild>
            <Button
              variant="ghost"
              className="h-8 w-8 p-0"
              data-testid={`order-actions-${row.original.id}`}
            >
              <span className="sr-only">Open menu</span>
              <DotsHorizontalIcon className="h-4 w-4" />
            </Button>
          </DropdownMenuTrigger>
          <DropdownMenuContent align="end">
            <DropdownMenuLabel>Actions</DropdownMenuLabel>
            <DropdownMenuSeparator />
            <DropdownMenuItem onClick={openEditOrder}>{tr("Sửa")}</DropdownMenuItem>
            <DropdownMenuItem
              onClick={openInvoice}
              data-testid={`order-invoice-${row.original.id}`}
            >
              {tr("Phiếu tính tiền / huỷ món")}
            </DropdownMenuItem>
          </DropdownMenuContent>
        </DropdownMenu>
      );
    },
  },
];

export default orderTableColumns;

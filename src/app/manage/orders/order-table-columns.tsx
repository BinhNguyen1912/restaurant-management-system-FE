/* eslint-disable @typescript-eslint/no-unused-vars */
'use client';

import { DotsHorizontalIcon } from '@radix-ui/react-icons';
import { ColumnDef } from '@tanstack/react-table';
import { Button } from '@/components/ui/button';
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from '@/components/ui/select';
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
      const { changeStatus } = useContext(OrderTableContext);
      const firstItem = row.original.items?.[0];
      const changeOrderStatus = async (
        status: (typeof OrderStatusValues)[number],
      ) => {
        // Đơn không còn dòng món (món đã bị xoá hết) thì không có gì để đổi trạng thái; trước
        // đây đọc thẳng `items[0]` nên bấm vào là ném lỗi.
        if (!firstItem) return;
        changeStatus({
          orderId: row.original.id,
          dishId: firstItem.skuId,
          status: status,
          quantity: firstItem.quantity,
        });
      };
      return (
        <Select
          onValueChange={(value: (typeof OrderStatusValues)[number]) => {
            changeOrderStatus(value);
          }}
          defaultValue={OrderStatus.PENDING}
          value={row.getValue('status')}
        >
          <SelectTrigger className="w-[140px]">
            <SelectValue placeholder="Theme" />
          </SelectTrigger>
          <SelectContent>
            {/*
             * Không mời người dùng chọn `PAID`/`COMPLETED`: BE từ chối cả hai
             * (`Error.OrderStatusChangedOnlyByPayment`, shared-orders.repo.ts) vì chúng chỉ được đặt
             * qua luồng thanh toán. Liệt kê ở đây chỉ tạo ra một lựa chọn bấm vào là lỗi.
             */}
            {OrderStatusValues.filter(
              (status) =>
                status !== OrderStatus.PAID && status !== OrderStatus.COMPLETED,
            ).map((status) => (
              <SelectItem key={status} value={status}>
                {getVietnameseOrderStatus(status)}
              </SelectItem>
            ))}
          </SelectContent>
        </Select>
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

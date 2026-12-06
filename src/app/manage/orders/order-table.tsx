'use client';
import { createContext, useEffect, useState } from 'react';
import { useSearchParams } from 'next/navigation';
import { endOfDay, startOfDay } from 'date-fns';
import type { DatePreset } from '@/lib/date-presets';
import { Check, ChevronsUpDown } from 'lucide-react';
import { toast } from 'react-toastify';
import PaymentSuccessDialog from '@/components/payment-success-dialog';
import {
  ColumnFiltersState,
  SortingState,
  VisibilityState,
  flexRender,
  getCoreRowModel,
  getFilteredRowModel,
  getPaginationRowModel,
  getSortedRowModel,
  useReactTable,
} from '@tanstack/react-table';
import { Input } from '@/components/ui/input';
import DateRangePresetSelect from '@/components/date-range-preset-select';
import { Textarea } from '@/components/ui/textarea';
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from '@/components/ui/dialog';
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from '@/components/ui/table';
import { Button } from '@/components/ui/button';
import {
  Command,
  CommandGroup,
  CommandItem,
  CommandList,
} from '@/components/ui/command';
import {
  Popover,
  PopoverContent,
  PopoverTrigger,
} from '@/components/ui/popover';
import { cn, formatCurrency, getVietnameseOrderStatus, handleErrorApi } from '@/lib/utils';
import { useAppStore } from '@/components/app-provider';
import { getAccessTokenFormLocalStorage, generateSocketIo } from '@/lib/utils';
import { OrderStatus, OrderStatusValues } from '@/app/constants/type';
import {
  OrderResType,
  OrdersListResType,
} from '@/app/ValidationSchemas/order.schema';
import orderApiRequest from '@/apiRequest/order';
import { useUpdateOrderMutation } from '@/app/queries/useOrder';
import { useListTableNode } from '@/app/queries/useTableNode';
import { useOrderService } from './order.service';
import AutoPagination from '@/components/auto-pagination';
import orderTableColumns from './order-table-columns';
import { SkeletonRows } from '@/components/ui/skeleton';
import OrderStatics from './order-statics';
import NewOrderSound from '@/components/newOrderSound';
import AddOrder from './add-order';
import OrderInvoiceDialog from './order-invoice-dialog';
import { useI18n } from '@/i18n/locale-provider';

const PAGE_SIZE = 10;
const initFromDate = startOfDay(new Date());
const initToDate = endOfDay(new Date());

export type StatusCountObject = Record<
  (typeof OrderStatusValues)[number],
  number
>;
export type Statics = {
  status: StatusCountObject;
  table: Record<number, Record<number, StatusCountObject>>;
};
export type OrderObjectByGuestID = Record<number, OrdersListResType['data']>;
export type ServingGuestByTableNumber = Record<number, OrderObjectByGuestID>;

/** Payload đổi trạng thái đơn — dùng chung cho context, implementation và người gọi. */
type ChangeOrderStatusPayload = {
  orderId: number;
  dishId: number;
  status: (typeof OrderStatusValues)[number];
  quantity: number;
  reason?: string;
};

export const OrderTableContext = createContext({
  setOrderIdEdit: (value: number | undefined) => {},
  orderIdEdit: undefined as number | undefined,
  /** đơn đang mở hộp thoại phiếu tính tiền (in phiếu + huỷ món) */
  setOrderIdInvoice: (value: number | undefined) => {},
  orderIdInvoice: undefined as number | undefined,
  changeStatus: async (_payload: ChangeOrderStatusPayload) => false,
  orderObjectByGuestId: {} as OrderObjectByGuestID,
  refetchOrderList: () => {},
});

export default function OrderTable() {
  const { t } = useI18n();
  const searchParam = useSearchParams();
  const page = searchParam.get('page') ? Number(searchParam.get('page')) : 1;
  const pageIndex = page - 1;

  const socket = useAppStore((state) => state.socket);
  const setSocket = useAppStore((state) => state.setSocket);
  const isAuth = useAppStore((state) => state.isAuth);
  const role = useAppStore((state) => state.role);
  const [openStatusFilter, setOpenStatusFilter] = useState(false);
  const [fromDate, setFromDate] = useState(initFromDate);
  const [toDate, setToDate] = useState(initToDate);
  /** Mốc đang áp ở nút khoảng ngày; `undefined` = người dùng đã đổi sang khoảng tuỳ chọn. */
  const [preset, setPreset] = useState<DatePreset | undefined>('today');
  const [orderIdEdit, setOrderIdEdit] = useState<number | undefined>();
  const [orderIdInvoice, setOrderIdInvoice] = useState<number | undefined>();
  const [orderList, setOrderList] = useState<OrdersListResType['data']>([]);
  const [isLoading, setIsLoading] = useState(false);
  const [hasNewOrder, setHasNewOrder] = useState(false);
  const [paymentDialogOpen, setPaymentDialogOpen] = useState(false);
  const [paymentDialogData, setPaymentDialogData] = useState<{
    guestName?: string;
    tableName?: string;
    orderCount?: number;
    amountText?: string;
    message?: string;
  } | null>(null);

  // API calls
  const fetchOrderList = async () => {
    setIsLoading(true);
    try {
      const response = await orderApiRequest.getOrdersList({
        page: page,
        limit: PAGE_SIZE,
        fromDate: fromDate || initFromDate,
        toDate: toDate || initToDate,
      });
      setOrderList(response.payload?.data || []);
    } catch (error) {
      console.error('Error fetching orders:', error);
    } finally {
      setIsLoading(false);
    }
  };

  const refetchOrderList = async () => {
    await fetchOrderList();
  };

  // Table data
  const tableListQuery = useListTableNode();

  // Effects
  useEffect(() => {
    fetchOrderList();
  }, [fromDate, toDate]);

  // Socket effects for new orders
  useEffect(() => {
    /**
     * KHÔNG chặn theo `socket.connected` ở đây.
     *
     * Đăng nhập mới/ mất mạng rồi nối lại thì socket đã có nhưng chưa `connected`; kiểm tra rồi
     * `return` là đăng ký listener không bao giờ được gắn, và trang đơn đứng im cho tới khi tải lại.
     * `socket.on` gắn được cả khi chưa nối — sự kiện đến sau khi nối lại vẫn tới đúng handler.
     */
    if (!socket) return;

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

      // Refresh order list
      fetchOrderList();

      // Refetch tableNode để cập nhật số người
      console.log('🔄 Refetching tableNode...');
      tableListQuery.refetch();
    }

    socket.on('new-order', onNewOrder);

    return () => {
      socket.off('new-order', onNewOrder);
    };
  }, [socket, tableListQuery]);

  // Listen for order status updates
  useEffect(() => {
    if (!socket) return;

    console.log('🎧 Setting up order-status-updated listener...');

    function onOrderStatusUpdated(data: any) {
      console.log('📢 Order status updated:', data);

      // Hiển thị toast thông báo cho guest
      toast.success(data.message || 'Trạng thái đơn hàng đã được cập nhật', {
        hideProgressBar: true,
        autoClose: 3000,
      });

      // Cập nhật order trong danh sách nếu có
      if (data.order) {
        setOrderList((prevOrders) =>
          prevOrders.map((order) => {
            if (order.id === data.order.id) {
              return {
                ...order,
                status: data.order.status,
                quantity: data.order.quantity,
              };
            }
            return order;
          }),
        );
      }

      /**
       * Thu tiền xong, BE phát `{ branchId, orderIds, status: 'PAID' }` cho room chi nhánh (không
       * kèm nội dung đơn). Tải lại danh sách là cách duy nhất đúng: số tiền, trạng thái và các
       * cột khác đến từ một nguồn, không phải đồng bộ từng trường bằng tay rồi lệch.
       */
      if (Array.isArray(data?.orderIds) && data.orderIds.length > 0) {
        void fetchOrderList();
      }

      // Refetch tableNode để cập nhật số người
      console.log('🔄 Refetching tableNode...');
      tableListQuery.refetch();
    }

    socket.on('order-status-updated', onOrderStatusUpdated);
    console.log('✅ order-status-updated listener registered');

    return () => {
      socket.off('order-status-updated', onOrderStatusUpdated);
      console.log('🗑️ order-status-updated listener removed');
    };
  }, [socket, tableListQuery]);

  // Listen for payment success
  useEffect(() => {
    if (!socket) return;

    function onPaymentSuccess(data: any) {
      const orderCount = Array.isArray(data)
        ? data.length
        : data?.orders?.length || 1;
      setPaymentDialogData({
        ...data,
        orderCount,
      });
      setPaymentDialogOpen(true);
      refetchOrderList();
      tableListQuery.refetch();
    }

    socket.on('payment-success', onPaymentSuccess);

    return () => {
      socket.off('payment-success', onPaymentSuccess);
    };
  }, [socket, refetchOrderList, tableListQuery]);

  const tableList = tableListQuery.data?.payload?.data ?? [];
  const tableListSortedByNumber = tableList.sort((a: any, b: any) => {
    const getNumber = (name: string) => {
      const match = name.match(/\d+/);
      return match ? parseInt(match[0]) : 0;
    };
    return getNumber(a.name) - getNumber(b.name);
  });

  // Table state
  const [sorting, setSorting] = useState<SortingState>([]);
  const [columnFilters, setColumnFilters] = useState<ColumnFiltersState>([]);
  const [columnVisibility, setColumnVisibility] = useState<VisibilityState>({});
  const [rowSelection, setRowSelection] = useState({});
  const [pagination, setPagination] = useState({
    pageIndex,
    pageSize: PAGE_SIZE,
  });

  // Mutations
  const updateOrderMutation = useUpdateOrderMutation();

  const confirmCancel = async () => {
    if (!cancelRequest) return;
    if (!cancelRequest.reason.trim()) {
      toast.error(t("Nhập lý do huỷ đơn"));
      return;
    }
    setIsCancelSubmitting(true);
    try {
      const ok = await changeStatus({
        orderId: cancelRequest.orderId,
        dishId: cancelRequest.dishId,
        quantity: cancelRequest.quantity,
        status: OrderStatus.CANCELLED,
        reason: cancelRequest.reason,
      });
      // BE từ chối (400) thì `changeStatus` đã hiện lỗi — không được báo "đã hoàn tiền" khi chưa
      if (!ok) return;
      toast.success(
        cancelRequest.isPaid
          ? t('Đã huỷ đơn và hoàn tiền cho khách')
          : t('Đã huỷ đơn'),
      );
      setCancelRequest(null);
      // Sổ cái/báo cáo đã đổi (bút toán đảo) — tải lại để bảng không hiện số cũ
      refetchOrderList();
    } finally {
      setIsCancelSubmitting(false);
    }
  };

  // Order service
  const { statics, orderObjectByGuestId, servingGuestByTableNumber } =
    useOrderService(orderList);

  // Actions
  /**
   * Huỷ đơn: BE BẮT BUỘC có lý do (ticket #10) -> mở hộp thoại để nhập, không gửi request rỗng.
   * Đây là thao tác nhạy cảm: lý do được ghi vào nhật ký thao tác để giải trình sau này.
   */
  const [cancelRequest, setCancelRequest] = useState<{
    orderId: number;
    dishId: number;
    quantity: number;
    reason: string;
    /** đơn đã thu tiền ⇒ huỷ là HOÀN TIỀN, phải nói rõ số tiền trước khi bấm */
    isPaid: boolean;
    paidAmount: number;
  } | null>(null);
  const [isCancelSubmitting, setIsCancelSubmitting] = useState(false);

  /**
   * Đổi trạng thái đơn. Trả `true` khi BE chấp nhận — người gọi PHẢI kiểm giá trị này trước khi báo
   * thành công: lỗi BE đã hiện toast riêng qua `handleErrorApi`, còn báo "đã hoàn tiền" khi request
   * 400 là nói dối thu ngân về dòng tiền.
   */
  const changeStatus = async (
    body: ChangeOrderStatusPayload,
  ): Promise<boolean> => {
    // Chưa có lý do -> hỏi trước, chưa gọi API
    if (body.status === OrderStatus.CANCELLED && !body.reason?.trim()) {
      const order = orderList.find((item) => item.id === body.orderId);
      const paymentStatus = order?.payment?.status;
      setCancelRequest({
        orderId: body.orderId,
        dishId: body.dishId,
        quantity: body.quantity,
        reason: '',
        isPaid:
          paymentStatus === 'SUCCESS' || paymentStatus === 'PARTIALLY_REFUNDED',
        paidAmount: Number(order?.payment?.amount ?? 0),
      });
      return false;
    }

    try {
      // Chuyển đổi sang format mới cho API
      await updateOrderMutation.mutateAsync({
        id: body.orderId,
        data: {
          status: body.status,
          quantity: body.quantity,
          skuId: body.dishId, // dishId được map thành skuId
          ...(body.reason?.trim() ? { reason: body.reason.trim() } : {}),
        },
      });

      // Cập nhật trực tiếp state local thay vì reload toàn bộ
      setOrderList((prevOrders) =>
        prevOrders.map((order) => {
          if (order.id === body.orderId) {
            return {
              ...order,
              status: body.status,
              quantity: body.quantity,
            };
          }
          return order;
        }),
      );
      return true;
    } catch (error) {
      handleErrorApi({ error });
      return false;
    }
  };
  // Table setup
  const table = useReactTable({
    data: orderList,
    columns: orderTableColumns,
    onSortingChange: setSorting,
    onColumnFiltersChange: setColumnFilters,
    getCoreRowModel: getCoreRowModel(),
    getPaginationRowModel: getPaginationRowModel(),
    getSortedRowModel: getSortedRowModel(),
    getFilteredRowModel: getFilteredRowModel(),
    onColumnVisibilityChange: setColumnVisibility,
    onRowSelectionChange: setRowSelection,
    onPaginationChange: setPagination,
    autoResetPageIndex: false,
    state: {
      sorting,
      columnFilters,
      columnVisibility,
      rowSelection,
      pagination,
    },
  });

  useEffect(() => {
    table.setPagination({
      pageIndex,
      pageSize: PAGE_SIZE,
    });
  }, [table, pageIndex]);

  const resetDateFilter = () => {
    setFromDate(initFromDate);
    setToDate(initToDate);
    setPreset('today');
  };

  useEffect(() => {
    if (socket?.connected) {
      onConnect();
    }

    function onConnect() {
      console.log('Socket connected:', socket?.id);
    }

    function onDisconnect() {
      console.log('Socket disconnected');
    }

    function refetch() {
      const now = new Date();
      if (now >= fromDate && now <= toDate) {
        refetchOrderList();
      }
    }

    function onNewOrder(data: OrderResType) {
      console.log('data', data);
      const { guest, tableNode, items } = data;
      // toast(
      //   `${guest?.name} tại bàn ${tableNode?.name} vừa đặt ${items?.length} đơn`,
      // );

      setHasNewOrder(true);

      refetch();

      // Refetch tableNode để cập nhật số người
      console.log('🔄 Refetching tableNode...');
      tableListQuery.refetch();
    }

    function onPayment(data: any) {
      const first = Array.isArray(data) ? data[0] : data;
      const guestName = first?.guest?.name;
      const tableName = first?.guest?.tableNode?.name;
      const orderCount = Array.isArray(data)
        ? data.length
        : first?.orders?.length || 1;
      setPaymentDialogData({ ...first, guestName, tableName, orderCount });
      setPaymentDialogOpen(true);
      refetch();

      // Refetch tableNode để cập nhật số người
      console.log('🔄 Refetching tableNode...');
      tableListQuery.refetch();
    }

    socket?.on('connect', onConnect);
    socket?.on('disconnect', onDisconnect);
    socket?.on('new-order', onNewOrder);
    socket?.on('payment', onPayment);

    return () => {
      socket?.off('connect', onConnect);
      socket?.off('disconnect', onDisconnect);
      socket?.off('new-order', onNewOrder);
      socket?.off('payment', onPayment);
    };
  }, [refetchOrderList, fromDate, toDate, socket, tableListQuery]);

  useEffect(() => {
    if (hasNewOrder) {
      const timer = setTimeout(() => {
        setHasNewOrder(false);
      }, 1000);

      return () => clearTimeout(timer);
    }
  }, [hasNewOrder]);

  return (
    <OrderTableContext.Provider
      value={{
        orderIdEdit,
        setOrderIdEdit,
        orderIdInvoice,
        setOrderIdInvoice,
        changeStatus,
        orderObjectByGuestId,
        refetchOrderList: refetchOrderList,
      }}
    >
      <div className="w-full">
        {/* Edit Order Modal */}
        {/* <EditOrder
          id={orderIdEdit}
          setId={setOrderIdEdit}
          onSubmitSuccess={() => {}}
        /> */}

        {/* Phiếu tính tiền + huỷ món */}
        <OrderInvoiceDialog
          orderId={orderIdInvoice}
          setOrderId={setOrderIdInvoice}
          onOrdersChanged={refetchOrderList}
        />

        {/**
         * Hộp thoại huỷ đơn. Trước đây `setCancelRequest` được gọi nhưng KHÔNG có hộp thoại nào
         * render nó, nên chọn "Đã huỷ" trong cột trạng thái thì không có gì xảy ra (và đường hoàn
         * tiền của BE không bao giờ được gọi tới).
         *
         * Đơn đã thu tiền thì cảnh báo rõ: huỷ là hoàn tiền — BE ghi bút toán đảo cho doanh thu và
         * đánh dấu thanh toán REFUNDED, tiền mặt phải trả khách ngay.
         */}
        <Dialog
          open={Boolean(cancelRequest)}
          onOpenChange={(open) => {
            if (!open && !isCancelSubmitting) setCancelRequest(null);
          }}
        >
          <DialogContent className="sm:max-w-[460px]">
            <DialogHeader>
              <DialogTitle>{t('Huỷ đơn')}</DialogTitle>
              <DialogDescription>
                {t(
                  'Lý do được ghi vào nhật ký thao tác để giải trình khi đối soát.',
                )}
              </DialogDescription>
            </DialogHeader>

            {cancelRequest?.isPaid && (
              <div className="rounded-md border border-amber-300 bg-amber-50 p-3 text-sm text-amber-900">
                <p className="font-medium">
                  {t('Đơn đã thu tiền — huỷ sẽ hoàn tiền cho khách')}
                </p>
                <p className="mt-1">
                  {t('Số tiền hoàn')}:{' '}
                  <span className="font-semibold">
                    {formatCurrency(cancelRequest.paidAmount)}
                  </span>
                </p>
                <p className="mt-1 text-xs">
                  {t(
                    'Hệ thống ghi bút toán đảo (doanh thu về 0) và đánh dấu thanh toán là đã hoàn. Tiền mặt phải trả khách ngay trong ca.',
                  )}
                </p>
              </div>
            )}

            <Textarea
              placeholder={t('Lý do huỷ đơn')}
              rows={3}
              value={cancelRequest?.reason ?? ''}
              onChange={(event) =>
                setCancelRequest((prev) =>
                  prev ? { ...prev, reason: event.target.value } : prev,
                )
              }
            />

            <DialogFooter>
              <Button
                variant="outline"
                disabled={isCancelSubmitting}
                onClick={() => setCancelRequest(null)}
              >
                {t('Không huỷ')}
              </Button>
              <Button
                variant="destructive"
                disabled={isCancelSubmitting}
                onClick={confirmCancel}
              >
                {cancelRequest?.isPaid
                  ? t('Huỷ và hoàn tiền')
                  : t('Huỷ đơn')}
              </Button>
            </DialogFooter>
          </DialogContent>
        </Dialog>

        {/* Order Statistics */}

        {/*
          `items-end` + `flex-wrap` để "Khoảng nhanh" (cao 60px khi còn nhãn trên, 40px sau khi đổi
          sang inline) không bị Reset 40px kéo lệch tâm. `ml-auto` đặt "Tạo đơn hàng" sang phải,
          cùng một hàng khi đủ chỗ, tự xuống dòng khi hẹp.
        */}
        <div className="flex flex-wrap items-center gap-2">
          <div className="flex flex-wrap items-center gap-2">
            {/*
              Một nút khoảng ngày, không phải hai ô "Từ"/"Đến".

              Hai ô datetime-local bắt người dùng sửa hai lần cho một việc ("xem đơn hôm nay"), và
              chiếm gấp đôi bề ngang trên màn hẹp. Nút này chọn cả khoảng trong một lần, kèm các mốc
              nhanh (hôm nay / hôm qua / tuần này…) — cùng component với màn Đặt lịch và Tài chính để
              mọi bộ lọc ngày trên app đọc giống nhau.

              Quy ước truyền vào vẫn là ngày: `from` = đầu ngày, `to` = cuối ngày, khớp với
              `initFromDate`/`initToDate` mà BE đang nhận.
            */}
            <DateRangePresetSelect
              value={preset}
              onChange={(range) => {
                setFromDate(startOfDay(new Date(`${range.from}T00:00:00`)));
                setToDate(endOfDay(new Date(`${range.to}T00:00:00`)));
                setPreset(undefined);
              }}
            />
            <Button className="h-10" variant="outline" onClick={resetDateFilter}>
              Reset
            </Button>
          </div>
          <div className="ml-auto">
            <AddOrder />
          </div>
        </div>
        {/*
          Bộ lọc bảng: cùng một hàng, cùng chiều cao 40px. Trước đây là `flex-wrap gap-4` không canh
          nên ô "Tên khách" (100px), "Số bàn" (80px) và combobox "Trạng thái" (150px) cao bằng nhau
          nhưng lệch tâm vì ô nhập và button có `line-height`/padding khác nhau.
        */}
        <div className="flex flex-wrap items-center gap-3 py-4">
          <Input
            placeholder={t("Tên khách")}
            value={
              (table.getColumn('guestName')?.getFilterValue() as string) ?? ''
            }
            onChange={(event) =>
              table.getColumn('guestName')?.setFilterValue(event.target.value)
            }
            className="h-10 w-[140px]"
          />
          <Input
            placeholder={t("Số bàn")}
            value={
              (table.getColumn('tableNodeId')?.getFilterValue() as string) ?? ''
            }
            onChange={(event) =>
              table.getColumn('tableNodeId')?.setFilterValue(event.target.value)
            }
            className="h-10 w-[110px]"
          />
          <Popover open={openStatusFilter} onOpenChange={setOpenStatusFilter}>
            <PopoverTrigger asChild>
              <Button
                variant="outline"
                role="combobox"
                aria-expanded={openStatusFilter}
                className="h-10 w-[170px] justify-between text-sm"
              >
                {table.getColumn('status')?.getFilterValue()
                  ? getVietnameseOrderStatus(
                      table
                        .getColumn('status')
                        ?.getFilterValue() as (typeof OrderStatusValues)[number],
                    )
                  : 'Trạng thái'}
                <ChevronsUpDown className="ml-2 h-4 w-4 shrink-0 opacity-50" />
              </Button>
            </PopoverTrigger>
            <PopoverContent className="w-[200px] p-0">
              <Command>
                <CommandGroup>
                  <CommandList>
                    {OrderStatusValues.map((status) => (
                      <CommandItem
                        key={status}
                        value={status}
                        onSelect={(currentValue) => {
                          table
                            .getColumn('status')
                            ?.setFilterValue(
                              currentValue ===
                                table.getColumn('status')?.getFilterValue()
                                ? ''
                                : currentValue,
                            );
                          setOpenStatusFilter(false);
                        }}
                      >
                        <Check
                          className={cn(
                            'mr-2 h-4 w-4',
                            table.getColumn('status')?.getFilterValue() ===
                              status
                              ? 'opacity-100'
                              : 'opacity-0',
                          )}
                        />
                        {getVietnameseOrderStatus(status)}
                      </CommandItem>
                    ))}
                  </CommandList>
                </CommandGroup>
              </Command>
            </PopoverContent>
          </Popover>
        </div>
        <OrderStatics
          statics={statics}
          tableNodeList={tableListSortedByNumber}
          servingGuestByTableNumber={servingGuestByTableNumber}
          dataOrder={orderList}
        />

        {/* Orders Table */}
        <div className="rounded-md border">
          <Table>
            <TableHeader>
              {table.getHeaderGroups().map((headerGroup) => (
                <TableRow key={headerGroup.id}>
                  {headerGroup.headers.map((header) => {
                    return (
                      <TableHead key={header.id}>
                        {header.isPlaceholder
                          ? null
                          : flexRender(
                              header.column.columnDef.header,
                              header.getContext(),
                            )}
                      </TableHead>
                    );
                  })}
                </TableRow>
              ))}
            </TableHeader>
            <TableBody>
              {isLoading ? (
                <SkeletonRows columns={orderTableColumns.length} label='Đang tải danh sách đơn…' />
              ) : table.getRowModel().rows?.length ? (
                table.getRowModel().rows.map((row) => (
                  <TableRow
                    key={row.id}
                    data-state={row.getIsSelected() && 'selected'}
                  >
                    {row.getVisibleCells().map((cell) => (
                      <TableCell key={cell.id}>
                        {flexRender(
                          cell.column.columnDef.cell,
                          cell.getContext(),
                        )}
                      </TableCell>
                    ))}
                  </TableRow>
                ))
              ) : (
                <TableRow>
                  <TableCell
                    colSpan={orderTableColumns.length}
                    className="h-24 text-center"
                  >
                    No results.
                  </TableCell>
                </TableRow>
              )}
            </TableBody>
          </Table>
        </div>
        {/* Pagination */}
        <div className="flex items-center justify-end space-x-2 py-4">
          <div className="text-xs text-muted-foreground py-4 flex-1">
            Hiển thị{' '}
            <strong>{table.getPaginationRowModel().rows.length}</strong> trong{' '}
            <strong>{orderList.length}</strong> kết quả
          </div>
          <div>
            <AutoPagination
              page={table.getState().pagination.pageIndex + 1}
              pageSize={table.getPageCount()}
              pathname="/manage/orders"
            />
          </div>
        </div>
      </div>
      <NewOrderSound hasNewOrder={hasNewOrder} />
      <PaymentSuccessDialog
        open={paymentDialogOpen}
        onOpenChange={setPaymentDialogOpen}
        data={paymentDialogData}
      />
    </OrderTableContext.Provider>
  );
}

import { Fragment, useMemo, useState } from 'react';
import {
  ConciergeBell,
  CookingPot,
  HandCoins,
  Loader,
  PlusCircle,
  Users,
} from 'lucide-react';
import AddOrder from '@/app/manage/orders/add-order';
import { Button } from '@/components/ui/button';
import { Separator } from '@/components/ui/separator';
import {
  OrderStatusIcon,
  cn,
  formatCurrency,
  getVietnameseOrderStatus,
} from '@/lib/utils';
import {
  Tooltip,
  TooltipContent,
  TooltipProvider,
  TooltipTrigger,
} from '@/components/ui/tooltip';
import { Badge } from '@/components/ui/badge';
import {
  ServingGuestByTableNumber,
  Statics,
  StatusCountObject,
} from '@/app/manage/orders/order-table';
import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
} from '@/components/ui/dialog';
import OrderGuestDetail from '@/app/manage/orders/order-guest-detail';
import { TableNodeType } from '@/app/ValidationSchemas/table-node.schema';
import { OrderStatus, OrderStatusValues } from '@/app/constants/type';
import { useListTableNode } from '@/app/queries/useTableNode';
import { OrdersListResType } from '@/app/ValidationSchemas/order.schema';
import { useGetOrderListQuery } from '@/app/queries/useOrder';
import { endOfDay, startOfDay } from 'date-fns';
import { Loading, Skeleton } from '@/components/ui/skeleton';
import { T } from '@/components/t';

export default function OrderStatics({
  statics,
  tableNodeList,
  servingGuestByTableNumber = {},
  dataOrder,
}: {
  statics?: Statics;
  tableNodeList?: TableNodeType[];
  servingGuestByTableNumber?: ServingGuestByTableNumber;
  dataOrder?: OrdersListResType['data'];
}) {
  const [selectedTableId, setSelectedTableId] = useState<number | null>(null);
  /** Mở form tạo đơn ngay tại bàn trống (bàn đã biết, không cần chọn lại). */
  const [creating, setCreating] = useState(false);

  // Query để lấy đơn hàng theo tableNodeId
  const { data: tableOrdersData, isLoading: isLoadingTableOrders } =
    useGetOrderListQuery(
      selectedTableId
        ? {
            tableNodeId: selectedTableId,
            page: 1,
            limit: 100,
            fromDate: startOfDay(new Date()),
            toDate: endOfDay(new Date()),
          }
        : undefined,
      // Chưa chọn bàn thì KHÔNG có gì để hỏi: thiếu `enabled` thì hook gọi
      // `getOrdersList(undefined)` → `GET /orders` (route không tồn tại) và trả 404 mỗi lần mở
      // trang đơn.
      { enabled: Boolean(selectedTableId) },
    );

  // Fetch tableNode data nếu không được truyền vào
  const { data: fetchedTableNodeData, isLoading, error } = useListTableNode();
  const tableList = tableNodeList || fetchedTableNodeData?.payload?.data || [];

  // console.log('OrderStatics Render Debug:', {
  //   tableListLength: tableList.length,
  //   tableList: tableList.map((t) => ({ id: t.id, name: t.name, type: t.type })),
  //   filteredTables: tableList.filter((table) =>
  //     ['TABLE', 'SQUARE', 'ROUND'].includes(table.type),
  //   ),
  //   statics,
  //   servingGuestByTableNumber,
  //   dataOrderLength: dataOrder?.length || 0,
  // });

  const toatalRevenue = useMemo(() => {
    return (
      dataOrder?.reduce((acc, order) => {
        /*
         * CHỈ `PAID` là doanh thu đã thu.
         *
         * Trước đây cộng cả `COMPLETED`, mà `COMPLETED` chỉ có nghĩa "đã phục vụ xong" — đơn vẫn
         * chờ thu tiền. Cộng vào đây làm con số "doanh thu" trên trang Orders cao hơn tiền thực
         * nhận, và khớp với lỗi thu ngân không thu được tiền của đơn đã lên món: cùng một gốc hiểu
         * nhầm "phục vụ xong = đã thu".
         *
         * Báo cáo tài chính thật đọc từ sổ cái, không từ trang này — nên chỗ này chỉ cần đúng nghĩa.
         */
        if (order.status === OrderStatus.PAID) {
          // Món đã huỷ không phải doanh thu: tiền của nó đã bị trừ khỏi hoá đơn.
          const orderTotal = order.items
            .filter((item) => !item.voidedAt)
            .reduce(
              (itemAcc, item) => itemAcc + item.skuPrice * item.quantity,
              0,
            );
          return acc + orderTotal;
        }
        return acc;
      }, 0) || 0
    );
  }, [dataOrder]);

  const groupOrdersByGuest = (orders: any[]) => {
    return orders.reduce((acc: any, order: any) => {
      // Kiểm tra xem order có guestId không
      if (order.guestId) {
        if (!acc[order.guestId]) {
          acc[order.guestId] = [];
        }
        acc[order.guestId].push(order);
      } else if (order.guest?.id) {
        // Nếu guestId không có nhưng có guest object
        const guestId = order.guest.id;
        if (!acc[guestId]) {
          acc[guestId] = [];
        }
        acc[guestId].push(order);
      }
      return acc;
    }, {});
  };

  return (
    <Fragment>
      <Dialog
        open={Boolean(selectedTableId)}
        onOpenChange={(open) => {
          if (!open) {
            setSelectedTableId(null);
          }
        }}
      >
        <DialogContent className="max-h-full overflow-auto">
          {selectedTableId && (
            <DialogHeader>
              <DialogTitle>Đơn hàng tại bàn {selectedTableId}</DialogTitle>
            </DialogHeader>
          )}
          <div>
            {isLoadingTableOrders ? (
              <Loading className="grid gap-2 py-4" label="Đang tải đơn hàng…">
                {Array.from({ length: 2 }, (_, index) => (
                  <Skeleton key={index} height={56} radius={10} />
                ))}
              </Loading>
            ) : tableOrdersData?.payload?.data?.length ? (
              (() => {
                const orders = tableOrdersData.payload.data;

                // Debug log để kiểm tra cấu trúc dữ liệu
                console.log('Full API response:', tableOrdersData);
                console.log('Orders array:', orders);

                if (!orders || orders.length === 0) {
                  return (
                    <div className="text-center py-4 text-sm text-muted-foreground">
                      <T>Không có đơn hàng</T>
                    </div>
                  );
                }

                const groupedOrders = groupOrdersByGuest(orders);
                const guestOrderGroups = Object.values(groupedOrders);

                // Debug log
                console.log('Grouped orders:', groupedOrders);
                console.log('Guest order groups:', guestOrderGroups);

                if (guestOrderGroups.length === 0) {
                  return (
                    <div className="text-center py-4 text-sm text-muted-foreground">
                      <T>Không tìm thấy thông tin khách hàng trong đơn hàng</T>
                    </div>
                  );
                }

                return guestOrderGroups.map(
                  (guestOrders: any, index: number) => {
                    const ordersArray = guestOrders as any[];
                    console.log('Processing guest orders:', ordersArray);

                    if (!ordersArray || ordersArray.length === 0) return null;

                    const firstOrder = ordersArray[0];

                    return (
                      <div
                        key={`guest-${firstOrder.guestId || firstOrder.guest?.id || index}`}
                      >
                        <OrderGuestDetail
                          guest={firstOrder.guest as any}
                          orders={ordersArray as any}
                          refetch={() => {
                            // Refetch orders by table
                            window.location.reload();
                          }}
                        />
                        {index !== guestOrderGroups.length - 1 && (
                          <Separator className="my-5" />
                        )}
                      </div>
                    );
                  },
                );
              })()
            ) : (
              /*
               * Bàn trống: câu trả lời hữu ích không phải "không có đơn" mà là "tạo đơn cho bàn
               * này". Trước đây chỉ có một dòng chữ, nên lễ tân phải đóng dialog, nhớ số bàn, bấm
               * "Tạo đơn hàng" ở góc màn hình rồi chọn lại đúng bàn đó — ba bước cho một việc, và
               * bước thứ ba là chỗ dễ chọn nhầm bàn nhất.
               *
               * Bàn đã biết (chính là bàn vừa bấm) nên truyền thẳng vào `initialTableNodeId`:
               * form mở với bàn điền sẵn và khoá ô chọn bàn.
               */
              <div className="flex flex-col items-center gap-3 py-8 text-center">
                <p className="text-sm text-muted-foreground">
                  <T>Không có đơn hàng nào tại bàn này</T>
                </p>
                {selectedTableId && (
                  <AddOrder
                    hideTrigger
                    open={creating}
                    onOpenChange={setCreating}
                    initialTableNodeId={selectedTableId}
                  />
                )}
                {selectedTableId && (
                  <Button
                    size="sm"
                    className="gap-1"
                    onClick={() => setCreating(true)}
                  >
                    <PlusCircle className="h-3.5 w-3.5" />
                    <T>Tạo đơn hàng cho bàn này</T>
                  </Button>
                )}
              </div>
            )}
          </div>
        </DialogContent>
      </Dialog>

      {isLoading ? (
        <Loading
          className="flex flex-wrap gap-4 py-4"
          label="Đang tải danh sách bàn…"
        >
          {Array.from({ length: 4 }, (_, index) => (
            <Skeleton key={index} width={140} height={88} radius={12} />
          ))}
        </Loading>
      ) : tableList.length === 0 ? (
        <div className="flex justify-center items-center py-8">
          <div className="text-sm text-muted-foreground">
            <T>Không có bàn nào</T>
          </div>
        </div>
      ) : (
        <div className="flex justify-start items-stretch gap-4 flex-wrap py-4">
          {tableList
            .filter((table) =>
              ['TABLE', 'SQUARE', 'ROUND'].includes(table.type),
            )
            .map((table) => {
              const tableKey: number = Number(table.id);
              const tableStatics:
                | Record<number, StatusCountObject>
                | undefined = statics?.table?.[tableKey];
              let isEmptyTable = true;
              let countObject: StatusCountObject = {
                PENDING: 0,
                CONFIRMED: 0,
                PREPARING: 0,
                COMPLETED: 0,
                CANCELLED: 0,
                READY: 0,
                PAID: 0,
              } as any;
              const servingGuestCount = Object.values(
                servingGuestByTableNumber[tableKey] ?? [],
              ).length;
              console.log(`Checking Table ID ${table.id}:`, {
                tableStatics: tableStatics,
                servingGuestCount: servingGuestCount,
              });
              if (tableStatics) {
                for (const guestId in tableStatics) {
                  const guestStatics = tableStatics[Number(guestId)] as any;
                  if (
                    [
                      guestStatics.PENDING,
                      guestStatics.CONFIRMED,
                      guestStatics.PREPARING,
                      guestStatics.READY,
                      guestStatics.COMPLETED,
                      guestStatics.PAID,
                    ].some(
                      (status: number | undefined) =>
                        status !== 0 && status !== undefined,
                    )
                  ) {
                    isEmptyTable = false;
                  }
                  countObject = {
                    PENDING: countObject.PENDING + (guestStatics.PENDING ?? 0),
                    CONFIRMED:
                      countObject.CONFIRMED + (guestStatics.CONFIRMED ?? 0),
                    PREPARING:
                      countObject.PREPARING + (guestStatics.PREPARING ?? 0),
                    COMPLETED:
                      countObject.COMPLETED + (guestStatics.COMPLETED ?? 0),
                    CANCELLED:
                      countObject.CANCELLED + (guestStatics.CANCELLED ?? 0),
                    READY: countObject.READY + (guestStatics.READY ?? 0),
                    PAID: countObject.PAID + (guestStatics.PAID ?? 0),
                  } as any;
                }
              }

              return (
                /*
                 * Thẻ bàn bấm được để xem đơn của bàn đó. Trước đây chỉ có `onClick` trên `<div>`, nên
                 * người dùng bàn phím không mở được đơn của bàn nào. Đổi hẳn sang `<button>` sẽ phá
                 * layout (thẻ chứa tooltip và badge, `<button>` không lồng được phần tử tương tác
                 * bên trong), nên giữ `<div>` và bổ sung đúng thứ còn thiếu: `role="button"`,
                 * `tabIndex`, và Enter/Space.
                 */
                <div
                  key={table.id}
                  role="button"
                  tabIndex={0}
                  aria-label={`${table.name} — ${table.seats} chỗ`}
                  className={cn(
                    'text-sm flex items-stretch gap-2 border p-2 rounded-md cursor-pointer transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring focus-visible:ring-offset-2',
                    {
                      'bg-secondary': !isEmptyTable,
                      'border-transparent': !isEmptyTable,
                      'hover:bg-muted/50': true,
                    },
                  )}
                  onClick={() => {
                    setSelectedTableId(table.id);
                  }}
                  onKeyDown={(event) => {
                    if (event.key !== 'Enter' && event.key !== ' ') return;
                    // Space cuộn trang theo mặc định — chặn lại để hành vi giống `<button>`.
                    event.preventDefault();
                    setSelectedTableId(table.id);
                  }}
                >
                  <div className="flex flex-col items-center justify-center gap-2">
                    <div className="font-semibold text-center text-lg">
                      {table.name}
                    </div>
                    <div className="text-xs text-muted-foreground">
                      {table.seats} chỗ
                    </div>
                    {servingGuestCount > 0 && (
                      <TooltipProvider>
                        <Tooltip>
                          <TooltipTrigger>
                            <div className="flex items-center gap-2">
                              <Users className="h-4 w-4" />
                              <span>{servingGuestCount}</span>
                            </div>
                          </TooltipTrigger>
                          <TooltipContent>
                            Đang phục vụ: {servingGuestCount} khách
                          </TooltipContent>
                        </Tooltip>
                      </TooltipProvider>
                    )}
                  </div>
                  <Separator
                    orientation="vertical"
                    className={cn('flex-shrink-0 flex-grow h-auto', {
                      'bg-muted-foreground': !isEmptyTable,
                    })}
                  />
                  {isEmptyTable && (
                    <div className="flex justify-between items-center text-sm">
                      <div className="flex flex-col items-center justify-center">
                        <div className="text-xs text-muted-foreground">
                          <T>Trạng thái</T>
                        </div>
                        <Badge variant="outline" className="mt-1">
                          {table.status === 'AVAILABLE'
                            ? 'Trống'
                            : table.status === 'OCCUPIED'
                              ? 'Có khách'
                              : table.status === 'RESERVED'
                                ? 'Đã đặt'
                                : 'Khác'}
                        </Badge>
                      </div>
                    </div>
                  )}
                  {!isEmptyTable && (
                    <div className="flex flex-col gap-2">
                      <TooltipProvider>
                        <Tooltip>
                          <TooltipTrigger>
                            <div className="flex gap-2 items-center">
                              <Loader className="w-4 h-4" />
                              <span>
                                {countObject[OrderStatus.PENDING] ?? 0}
                              </span>
                            </div>
                          </TooltipTrigger>
                          <TooltipContent>
                            {getVietnameseOrderStatus(OrderStatus.PENDING)}:{' '}
                            {countObject[OrderStatus.PENDING] ?? 0} đơn
                          </TooltipContent>
                        </Tooltip>

                        <Tooltip>
                          <TooltipTrigger>
                            <div className="flex gap-2 items-center">
                              <ConciergeBell className="w-4 h-4" />
                              <span>
                                {countObject[OrderStatus.CONFIRMED] ?? 0}
                              </span>
                            </div>
                          </TooltipTrigger>
                          <TooltipContent>
                            {getVietnameseOrderStatus(OrderStatus.CONFIRMED)}:{' '}
                            {countObject[OrderStatus.CONFIRMED] ?? 0} đơn
                          </TooltipContent>
                        </Tooltip>
                        <Tooltip>
                          <TooltipTrigger>
                            <div className="flex gap-2 items-center">
                              <CookingPot className="w-4 h-4 text-red-400" />
                              <span>
                                {countObject[OrderStatus.PREPARING] ?? 0}
                              </span>
                            </div>
                          </TooltipTrigger>
                          <TooltipContent>
                            {getVietnameseOrderStatus(OrderStatus.PREPARING)}:{' '}
                            {countObject[OrderStatus.PREPARING] ?? 0} đơn
                          </TooltipContent>
                        </Tooltip>
                        <Tooltip>
                          <TooltipTrigger>
                            <div className="flex gap-2 items-center">
                              <HandCoins className="w-4 h-4 text-yellow-400" />
                              <span>{countObject[OrderStatus.PAID] ?? 0}</span>
                            </div>
                          </TooltipTrigger>
                          <TooltipContent>
                            {getVietnameseOrderStatus(OrderStatus.CONFIRMED)}:{' '}
                            {countObject[OrderStatus.PAID] ?? 0} đơn
                          </TooltipContent>
                        </Tooltip>
                      </TooltipProvider>
                    </div>
                  )}
                </div>
              );
            })}
        </div>
      )}

      <div className="flex justify-between items-center gap-4 flex-wrap py-4">
        <div>
          {' '}
          {OrderStatusValues.map((status) => (
            <Badge variant="secondary" key={status} className="mr-2">
              {getVietnameseOrderStatus(status)}:{' '}
              {statics?.status?.[status] ?? 0}
            </Badge>
          ))}
        </div>
      </div>
    </Fragment>
  );
}

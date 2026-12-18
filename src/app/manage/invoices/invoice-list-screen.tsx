'use client';

import { useMemo, useState } from 'react';
import { FileText, RefreshCw, Search } from 'lucide-react';
import Link from 'next/link';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { SkeletonRows } from '@/components/ui/skeleton';
import {
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
} from '@/components/ui/card';
import { useGetInvoiceList } from '@/app/queries/useInvoice';
import { formatCurrency } from '@/lib/utils';
import { useI18n } from '@/i18n/locale-provider';
import { T } from '@/components/t';
import DateRangePresetSelect from '@/components/date-range-preset-select';
import type { DatePreset } from '@/lib/date-presets';

/**
 * Hoá đơn bán hàng — danh sách phiếu tính tiền đã cấp.
 *
 * Vì sao cần trang này: phiếu tính tiền trước đây chỉ mở được TỪ một đơn hàng (`/invoices/order/:id`).
 * Muốn tìm lại phiếu của khách hôm trước, người dùng phải nhớ đơn nào rồi mở đúng đơn đó — thực tế
 * là không tra được. Danh sách này tra theo số phiếu, tên khách, SĐT hoặc mã đơn, đúng thứ người
 * ta có trong tay khi khách gọi đến hỏi.
 *
 * Đây là PHIẾU IN NỘI BỘ, không phải hoá đơn điện tử có mã của cơ quan thuế — câu đó ghi thẳng
 * trên màn hình để không ai dùng nó thay nghĩa vụ xuất hoá đơn.
 */
const PAGE_SIZE = 20;

export default function InvoiceListScreen() {
  const { t } = useI18n();
  const [page, setPage] = useState(1);
  const [fromDate, setFromDate] = useState('');
  const [toDate, setToDate] = useState('');
  const [preset, setPreset] = useState<DatePreset | undefined>();
  const [search, setSearch] = useState('');

  const query = useMemo(
    () => ({
      page,
      limit: PAGE_SIZE,
      fromDate: fromDate || undefined,
      toDate: toDate || undefined,
      search: search.trim() || undefined,
    }),
    [page, fromDate, toDate, search],
  );

  const invoices = useGetInvoiceList(query);
  const payload = invoices.data?.payload;
  const rows = payload?.data ?? [];

  return (
    <main className="grid flex-1 items-start gap-4 p-4 sm:px-6 sm:py-0 md:gap-8">
      <div>
        <h1 className="text-lg font-semibold md:text-2xl">
          <T>Hoá đơn bán hàng</T>
        </h1>
        <p className="text-sm text-muted-foreground">
          <T>
            Phiếu tính tiền đã cấp cho khách. Đây là phiếu in nội bộ, không phải
            hoá đơn điện tử có mã cơ quan thuế.
          </T>
        </p>
      </div>

      <Card>
        <CardHeader>
          <CardTitle className="flex items-center gap-2">
            <FileText className="h-5 w-5" />
            {t('Danh sách phiếu')}
          </CardTitle>
          <CardDescription>
            {payload
              ? t('{count} phiếu trong kỳ · tổng {total}', {
                  count: payload.totalItems,
                  total: formatCurrency(payload.totals.grandTotal),
                })
              : null}
          </CardDescription>
        </CardHeader>

        <CardContent className="grid gap-3">
          <div className="flex flex-wrap items-end gap-2">
            <DateRangePresetSelect
              value={preset}
              onChange={(range, next) => {
                setFromDate(range.from);
                setToDate(range.to);
                setPreset(next);
                setPage(1);
              }}
            />
            <div className="relative min-w-[16rem] flex-1">
              <Search className="absolute left-2.5 top-1/2 h-4 w-4 -translate-y-1/2 text-muted-foreground" />
              <Input
                value={search}
                onChange={(event) => {
                  setSearch(event.target.value);
                  setPage(1);
                }}
                placeholder={t('Số phiếu, tên khách, SĐT hoặc mã đơn')}
                className="pl-8"
                aria-label={t('Tìm phiếu')}
              />
            </div>
            <Button
              variant="outline"
              onClick={() => invoices.refetch()}
              disabled={invoices.isFetching}
            >
              <RefreshCw
                className={`mr-2 h-4 w-4 ${invoices.isFetching ? 'animate-spin' : ''}`}
              />
              <T>Tải lại</T>
            </Button>
          </div>

          <div className="overflow-x-auto">
            <table className="w-full min-w-[900px] text-sm">
              <thead>
                <tr className="border-b text-left text-xs uppercase text-muted-foreground">
                  <th className="py-2 pr-3 font-medium">{t('Số phiếu')}</th>
                  <th className="py-2 pr-3 font-medium">{t('Cấp lúc')}</th>
                  <th className="py-2 pr-3 font-medium">{t('Khách')}</th>
                  <th className="py-2 pr-3 text-right font-medium">
                    {t('Tạm tính')}
                  </th>
                  <th className="py-2 pr-3 text-right font-medium">VAT</th>
                  <th className="py-2 pr-3 text-right font-medium">
                    {t('Tổng tiền')}
                  </th>
                  <th className="py-2 pr-3 font-medium">{t('Đơn')}</th>
                </tr>
              </thead>
              <tbody>
                {invoices.isLoading ? (
                  <SkeletonRows
                    columns={7}
                    rows={6}
                    label={t('Đang tải danh sách phiếu…')}
                  />
                ) : rows.length === 0 ? (
                  <tr>
                    <td
                      colSpan={7}
                      className="py-10 text-center text-sm text-muted-foreground"
                    >
                      {t('Không có phiếu nào trong kỳ này')}
                    </td>
                  </tr>
                ) : (
                  rows.map((row) => (
                    <tr key={row.id} className="border-b last:border-0">
                      <td className="py-2 pr-3 font-mono text-xs">
                        {row.code}
                      </td>
                      <td className="py-2 pr-3 text-muted-foreground">
                        {new Date(row.issuedAt).toLocaleString('vi-VN')}
                      </td>
                      <td className="py-2 pr-3">
                        <div>{row.customerName}</div>
                        {row.customerPhone ? (
                          <div className="text-xs text-muted-foreground">
                            {row.customerPhone}
                          </div>
                        ) : null}
                      </td>
                      <td className="py-2 pr-3 text-right tabular-nums">
                        {formatCurrency(row.subtotal)}
                      </td>
                      <td className="py-2 pr-3 text-right tabular-nums text-muted-foreground">
                        {formatCurrency(row.taxTotal)}
                      </td>
                      <td className="py-2 pr-3 text-right font-medium tabular-nums">
                        {formatCurrency(row.grandTotal)}
                      </td>
                      <td className="py-2 pr-3">
                        <Link
                          href={`/manage/orders?search=${row.orderId}`}
                          className="text-xs font-medium text-primary hover:underline"
                        >
                          #{row.orderId}
                        </Link>
                      </td>
                    </tr>
                  ))
                )}
              </tbody>
            </table>
          </div>

          {payload && payload.totalPages > 1 ? (
            <div className="flex items-center justify-between">
              <span className="text-xs text-muted-foreground">
                {t('Trang {page}/{totalPages}', {
                  page: payload.page,
                  totalPages: payload.totalPages,
                })}
              </span>
              <div className="flex gap-2">
                <Button
                  size="sm"
                  variant="outline"
                  disabled={page <= 1}
                  onClick={() => setPage((value) => Math.max(1, value - 1))}
                >
                  <T>Trước</T>
                </Button>
                <Button
                  size="sm"
                  variant="outline"
                  disabled={page >= payload.totalPages}
                  onClick={() => setPage((value) => value + 1)}
                >
                  <T>Sau</T>
                </Button>
              </div>
            </div>
          ) : null}
        </CardContent>
      </Card>
    </main>
  );
}

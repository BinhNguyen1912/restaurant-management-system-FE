'use client';

import { useState } from 'react';
import { toast } from 'react-toastify';
import { Pencil, Plus, Power, Trash2 } from 'lucide-react';

import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import {
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
} from '@/components/ui/card';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Textarea } from '@/components/ui/textarea';
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from '@/components/ui/table';
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from '@/components/ui/dialog';
import {
  AlertDialog,
  AlertDialogAction,
  AlertDialogCancel,
  AlertDialogContent,
  AlertDialogDescription,
  AlertDialogFooter,
  AlertDialogHeader,
  AlertDialogTitle,
} from '@/components/ui/alert-dialog';
import {
  useCreateSupplier,
  useDeleteSupplier,
  useGetSuppliers,
  useUpdateSupplier,
} from '@/app/queries/useSupplier';
import { SupplierType } from '@/apiRequest/supplier';
import { SkeletonRows } from '@/components/ui/skeleton';
import { useI18n } from '@/i18n/locale-provider';
import { formatCurrency } from '@/lib/utils';
import { getApiErrorMessage } from '@/lib/api-error';

const emptyForm = {
  code: '',
  name: '',
  phone: '',
  taxCode: '',
  openingBalance: '',
  note: '',
  isActive: true,
};

const formatDate = (value: string | null) =>
  value ? new Date(value).toLocaleDateString('vi-VN') : '—';

/**
 * Danh mục nhà cung cấp (vé #07).
 *
 * Đây là chỗ dẹp chuỗi gõ tay: phiếu nhập trỏ vào nhà cung cấp trong danh mục, nên cùng một người
 * bán không thể thành ba nhà cung cấp. Vì vậy màn hình KHÔNG cho tạo trùng tên (BE chặn) và không
 * cho xoá nhà cung cấp đã có phiếu nhập — chỉ tắt được.
 */
export default function SupplierCatalog() {
  const { t } = useI18n();
  const [search, setSearch] = useState('');
  const { data, isLoading } = useGetSuppliers({
    search: search.trim() || undefined,
  });
  const createSupplier = useCreateSupplier();
  const updateSupplier = useUpdateSupplier();
  const deleteSupplier = useDeleteSupplier();

  const [formOpen, setFormOpen] = useState(false);
  /** null = đang tạo mới */
  const [editing, setEditing] = useState<SupplierType | null>(null);
  const [form, setForm] = useState(emptyForm);
  const [saving, setSaving] = useState(false);
  const [toDelete, setToDelete] = useState<SupplierType | null>(null);

  const rows = data?.data ?? [];

  const openCreate = () => {
    setEditing(null);
    setForm(emptyForm);
    setFormOpen(true);
  };

  const openEdit = (supplier: SupplierType) => {
    setEditing(supplier);
    setForm({
      code: supplier.code,
      name: supplier.name,
      phone: supplier.phone ?? '',
      taxCode: supplier.taxCode ?? '',
      openingBalance: String(supplier.openingBalance ?? 0),
      note: supplier.note ?? '',
      isActive: supplier.isActive,
    });
    setFormOpen(true);
  };

  const submit = async () => {
    if (!form.name.trim()) {
      toast.error(t('Tên nhà cung cấp không được để trống'));
      return;
    }
    setSaving(true);
    try {
      const body = {
        name: form.name.trim(),
        phone: form.phone.trim() || undefined,
        taxCode: form.taxCode.trim() || undefined,
        note: form.note.trim() || undefined,
        openingBalance:
          form.openingBalance === '' ? undefined : Number(form.openingBalance),
      };
      if (editing) {
        await updateSupplier.mutateAsync({
          id: editing.id,
          body: { ...body, isActive: form.isActive },
        });
        toast.success(t('Đã lưu nhà cung cấp {name}', { name: body.name }));
      } else {
        await createSupplier.mutateAsync({
          ...body,
          code: form.code.trim() || undefined,
        });
        toast.success(t('Đã thêm nhà cung cấp {name}', { name: body.name }));
      }
      setFormOpen(false);
    } catch (error) {
      // BE chặn trùng tên và trùng mã, trả câu giải thích — hiện nguyên câu đó, đừng nuốt thành "lỗi"
      toast.error(getApiErrorMessage(error, t('Không lưu được nhà cung cấp')));
    } finally {
      setSaving(false);
    }
  };

  const toggleActive = async (supplier: SupplierType) => {
    try {
      await updateSupplier.mutateAsync({
        id: supplier.id,
        body: { isActive: !supplier.isActive },
      });
      toast.success(
        supplier.isActive
          ? t('Đã tắt nhà cung cấp {name}', { name: supplier.name })
          : t('Đã bật lại nhà cung cấp {name}', { name: supplier.name }),
      );
    } catch (error) {
      toast.error(getApiErrorMessage(error, t('Không đổi được trạng thái')));
    }
  };

  const confirmDelete = async () => {
    if (!toDelete) return;
    try {
      await deleteSupplier.mutateAsync(toDelete.id);
      toast.success(t('Đã xoá nhà cung cấp {name}', { name: toDelete.name }));
      setToDelete(null);
    } catch (error) {
      /**
       * Nhà cung cấp đã có phiếu nhập thì BE từ chối và nói rõ phải tắt thay vì xoá. Nuốt câu đó
       * thành "lỗi" là để người dùng bấm lại mãi.
       */
      toast.error(getApiErrorMessage(error, t('Không xoá được nhà cung cấp')));
      setToDelete(null);
    }
  };

  return (
    <Card data-testid="supplier-catalog">
      <CardHeader className="flex flex-row items-start justify-between gap-4">
        <div>
          <CardTitle>{t('Nhà cung cấp')}</CardTitle>
          <CardDescription>
            {t(
              'Phiếu nhập trỏ vào danh mục này, không gõ tay tên nhà cung cấp nữa.',
            )}
          </CardDescription>
        </div>
        <Button onClick={openCreate} data-testid="supplier-create">
          <Plus className="mr-1 h-4 w-4" />
          {t('Thêm nhà cung cấp')}
        </Button>
      </CardHeader>
      <CardContent className="space-y-3">
        <Input
          value={search}
          onChange={(event) => setSearch(event.target.value)}
          placeholder={t('Tìm theo mã, tên, SĐT, MST')}
          className="max-w-sm"
          data-testid="supplier-search"
        />

        <Table>
          <TableHeader>
            <TableRow>
              <TableHead>{t('Mã')}</TableHead>
              <TableHead>{t('Tên')}</TableHead>
              <TableHead>{t('Điện thoại')}</TableHead>
              <TableHead>{t('MST')}</TableHead>
              <TableHead className="text-right">
                {t('Công nợ đầu kỳ')}
              </TableHead>
              <TableHead className="text-right">{t('Phiếu nhập')}</TableHead>
              <TableHead>{t('Lần nhập gần nhất')}</TableHead>
              <TableHead>{t('Trạng thái')}</TableHead>
              <TableHead />
            </TableRow>
          </TableHeader>
          <TableBody>
            {isLoading && (
              <SkeletonRows
                columns={9}
                label={t('Đang tải danh sách nhà cung cấp…')}
              />
            )}
            {!isLoading && rows.length === 0 && (
              <TableRow>
                <TableCell
                  colSpan={9}
                  className="text-center text-muted-foreground"
                >
                  {t(
                    'Chưa có nhà cung cấp nào. Thêm nhà cung cấp đầu tiên để phiếu nhập trỏ vào.',
                  )}
                </TableCell>
              </TableRow>
            )}
            {rows.map((supplier) => (
              <TableRow
                key={supplier.id}
                data-testid={`supplier-row-${supplier.id}`}
              >
                <TableCell className="font-mono text-xs">
                  {supplier.code}
                </TableCell>
                <TableCell className="font-medium">
                  {supplier.name}
                  {supplier.note && (
                    <p className="text-xs text-muted-foreground">
                      {supplier.note}
                    </p>
                  )}
                </TableCell>
                <TableCell>{supplier.phone ?? '—'}</TableCell>
                <TableCell>{supplier.taxCode ?? '—'}</TableCell>
                <TableCell className="text-right">
                  {formatCurrency(supplier.openingBalance)}
                </TableCell>
                <TableCell className="text-right">
                  {supplier.receiptCount}
                </TableCell>
                <TableCell>{formatDate(supplier.lastReceivedAt)}</TableCell>
                <TableCell>
                  <Badge variant={supplier.isActive ? 'default' : 'secondary'}>
                    {supplier.isActive ? t('Đang dùng') : t('Đã tắt')}
                  </Badge>
                </TableCell>
                <TableCell className="text-right">
                  <div className="flex justify-end gap-1">
                    <Button
                      variant="ghost"
                      size="icon"
                      onClick={() => openEdit(supplier)}
                      title={t('Sửa')}
                    >
                      <Pencil className="h-4 w-4" />
                    </Button>
                    <Button
                      variant="ghost"
                      size="icon"
                      onClick={() => toggleActive(supplier)}
                      title={
                        supplier.isActive ? t('Tắt hoạt động') : t('Bật lại')
                      }
                    >
                      <Power className="h-4 w-4" />
                    </Button>
                    {/* đã có phiếu nhập thì nút xoá vô nghĩa: BE sẽ từ chối, nên ẩn luôn */}
                    {supplier.receiptCount === 0 && (
                      <Button
                        variant="ghost"
                        size="icon"
                        onClick={() => setToDelete(supplier)}
                        title={t('Xoá')}
                        data-testid={`supplier-delete-${supplier.id}`}
                      >
                        <Trash2 className="h-4 w-4" />
                      </Button>
                    )}
                  </div>
                </TableCell>
              </TableRow>
            ))}
          </TableBody>
        </Table>
      </CardContent>

      <Dialog open={formOpen} onOpenChange={setFormOpen}>
        <DialogContent>
          <DialogHeader>
            <DialogTitle>
              {editing ? t('Sửa nhà cung cấp') : t('Thêm nhà cung cấp')}
            </DialogTitle>
            <DialogDescription>
              {t(
                'Mã tự cấp nếu bỏ trống. Mã không đổi được sau khi tạo vì phiếu nhập tham chiếu bằng mã.',
              )}
            </DialogDescription>
          </DialogHeader>

          <div className="grid gap-3">
            <div className="grid gap-1">
              <Label htmlFor="supplier-name">{t('Tên nhà cung cấp')}</Label>
              <Input
                id="supplier-name"
                value={form.name}
                onChange={(event) =>
                  setForm({ ...form, name: event.target.value })
                }
                placeholder={t('VD: Công ty CP Sữa Việt Nam')}
              />
            </div>
            <div className="grid gap-3 sm:grid-cols-2">
              <div className="grid gap-1">
                <Label htmlFor="supplier-code">{t('Mã')}</Label>
                <Input
                  id="supplier-code"
                  value={form.code}
                  disabled={Boolean(editing)}
                  onChange={(event) =>
                    setForm({ ...form, code: event.target.value.toUpperCase() })
                  }
                  placeholder="NCC001"
                />
              </div>
              <div className="grid gap-1">
                <Label htmlFor="supplier-phone">{t('Điện thoại')}</Label>
                <Input
                  id="supplier-phone"
                  value={form.phone}
                  onChange={(event) =>
                    setForm({ ...form, phone: event.target.value })
                  }
                />
              </div>
              <div className="grid gap-1">
                <Label htmlFor="supplier-tax">{t('MST')}</Label>
                <Input
                  id="supplier-tax"
                  value={form.taxCode}
                  onChange={(event) =>
                    setForm({ ...form, taxCode: event.target.value })
                  }
                />
              </div>
              <div className="grid gap-1">
                <Label htmlFor="supplier-opening">{t('Công nợ đầu kỳ')}</Label>
                <Input
                  id="supplier-opening"
                  inputMode="numeric"
                  value={form.openingBalance}
                  onChange={(event) =>
                    setForm({ ...form, openingBalance: event.target.value })
                  }
                  placeholder="0"
                />
              </div>
            </div>
            <div className="grid gap-1">
              <Label htmlFor="supplier-note">{t('Ghi chú')}</Label>
              <Textarea
                id="supplier-note"
                rows={2}
                value={form.note}
                onChange={(event) =>
                  setForm({ ...form, note: event.target.value })
                }
              />
            </div>
            {editing && (
              <label className="flex items-center gap-2 text-sm">
                <input
                  type="checkbox"
                  checked={form.isActive}
                  onChange={(event) =>
                    setForm({ ...form, isActive: event.target.checked })
                  }
                />
                {t(
                  'Đang hoạt động (tắt thì không nhập hàng từ nhà cung cấp này được)',
                )}
              </label>
            )}
          </div>

          <DialogFooter>
            <Button variant="outline" onClick={() => setFormOpen(false)}>
              {t('Huỷ')}
            </Button>
            <Button
              onClick={submit}
              disabled={saving}
              data-testid="supplier-save"
            >
              {saving ? t('Đang lưu…') : t('Lưu')}
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>

      <AlertDialog
        open={Boolean(toDelete)}
        onOpenChange={(value) => !value && setToDelete(null)}
      >
        <AlertDialogContent>
          <AlertDialogHeader>
            <AlertDialogTitle>{t('Xoá nhà cung cấp?')}</AlertDialogTitle>
            <AlertDialogDescription>
              {t(
                'Nhà cung cấp {name} chưa có phiếu nhập nào nên xoá được. Nếu đã có phiếu nhập thì chỉ tắt được.',
                {
                  name: toDelete?.name ?? '',
                },
              )}
            </AlertDialogDescription>
          </AlertDialogHeader>
          <AlertDialogFooter>
            <AlertDialogCancel>{t('Huỷ')}</AlertDialogCancel>
            <AlertDialogAction
              onClick={confirmDelete}
              data-testid="supplier-delete-confirm"
            >
              {t('Xoá')}
            </AlertDialogAction>
          </AlertDialogFooter>
        </AlertDialogContent>
      </AlertDialog>
    </Card>
  );
}

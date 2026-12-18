'use client';

import { useEffect, useState } from 'react';
import { toast } from 'react-toastify';
import { Building2, Pencil, Plus } from 'lucide-react';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Switch } from '@/components/ui/switch';
import {
  Sheet,
  SheetContent,
  SheetDescription,
  SheetFooter,
  SheetHeader,
  SheetTitle,
  SheetTrigger,
} from '@/components/ui/sheet';
import { useCreateBranch, useUpdateBranch } from '@/app/queries/useBranch';
import { BranchRowType } from '@/app/ValidationSchemas/branch.schema';
import { useI18n } from '@/i18n/locale-provider';
import { getApiErrorMessage } from '@/lib/api-error';

type FormState = {
  code: string;
  name: string;
  address: string;
  /** đầu phiếu tính tiền */
  logo: string;
  phone: string;
  taxCode: string;
  isActive: boolean;
};

const EMPTY: FormState = {
  code: '',
  name: '',
  address: '',
  logo: '',
  phone: '',
  taxCode: '',
  isActive: true,
};

/** Tạo mới hoặc sửa một chi nhánh. `branch` rỗng = tạo mới. */
export default function BranchFormDialog({
  branch,
}: {
  branch?: BranchRowType;
}) {
  const { t } = useI18n();
  const [open, setOpen] = useState(false);
  const [form, setForm] = useState<FormState>(EMPTY);
  const createBranch = useCreateBranch();
  const updateBranch = useUpdateBranch();
  const isEdit = Boolean(branch);
  const isPending = createBranch.isPending || updateBranch.isPending;

  useEffect(() => {
    if (!open) return;
    setForm(
      branch
        ? {
            code: branch.code,
            name: branch.name,
            address: branch.address ?? '',
            logo: branch.logo ?? '',
            phone: branch.phone ?? '',
            taxCode: branch.taxCode ?? '',
            isActive: branch.isActive,
          }
        : EMPTY,
    );
  }, [open, branch]);

  const submit = async () => {
    if (form.name.trim().length < 2) {
      toast.error(t('Tên chi nhánh tối thiểu 2 ký tự'));
      return;
    }
    if (!isEdit && form.code.trim().length < 2) {
      toast.error(t('Mã chi nhánh tối thiểu 2 ký tự'));
      return;
    }
    try {
      /** đầu phiếu tính tiền: gửi nguyên chuỗi ('' = xoá), không gửi `undefined` để xoá được */
      const receiptHeader = {
        address: form.address.trim(),
        logo: form.logo.trim() || null,
        phone: form.phone.trim() || null,
        taxCode: form.taxCode.trim() || null,
      };
      if (isEdit && branch) {
        // không gửi `code`: mã chi nhánh đã in lên báo cáo, đổi mã làm lệch số liệu cũ
        await updateBranch.mutateAsync({
          id: branch.id,
          body: {
            name: form.name.trim(),
            isActive: form.isActive,
            ...receiptHeader,
          },
        });
        toast.success(t('Đã lưu chi nhánh'));
      } else {
        await createBranch.mutateAsync({
          code: form.code.trim(),
          name: form.name.trim(),
          isActive: form.isActive,
          ...receiptHeader,
        });
        toast.success(t('Đã tạo chi nhánh'));
      }
      setOpen(false);
    } catch (error) {
      toast.error(getApiErrorMessage(error, t('Không lưu được chi nhánh')));
    }
  };

  return (
    <Sheet open={open} onOpenChange={setOpen}>
      <SheetTrigger asChild>
        {isEdit ? (
          <Button variant="outline" size="sm">
            <Pencil className="mr-2 h-4 w-4" />
            {t('Sửa')}
          </Button>
        ) : (
          <Button size="sm">
            <Plus className="mr-2 h-4 w-4" />
            {t('Thêm chi nhánh')}
          </Button>
        )}
      </SheetTrigger>
      <SheetContent side="right" size="md" className="overflow-y-auto">
        <SheetHeader className="sticky top-0 z-10 border-b bg-background">
          <SheetTitle className="flex items-center gap-2">
            <Building2 className="h-5 w-5" />
            {isEdit
              ? `${t('Sửa chi nhánh')}: ${branch?.name}`
              : t('Thêm chi nhánh')}
          </SheetTitle>
          <SheetDescription>
            {t('Dữ liệu tách riêng theo chi nhánh.')}
          </SheetDescription>
        </SheetHeader>

        <div className="grid gap-3">
          <div className="grid gap-1">
            <Label htmlFor="branch-code">{t('Mã chi nhánh')}</Label>
            <Input
              id="branch-code"
              value={form.code}
              disabled={isEdit}
              placeholder="MAIN"
              onChange={(event) =>
                setForm({ ...form, code: event.target.value.toUpperCase() })
              }
            />
            {isEdit && (
              <p className="text-xs text-muted-foreground">
                {t('Mã không đổi được (đã in trên báo cáo cũ).')}
              </p>
            )}
          </div>
          <div className="grid gap-1">
            <Label htmlFor="branch-name">{t('Tên chi nhánh')}</Label>
            <Input
              id="branch-name"
              value={form.name}
              onChange={(event) =>
                setForm({ ...form, name: event.target.value })
              }
            />
          </div>
          <div className="grid gap-1">
            <Label htmlFor="branch-address">{t('Địa chỉ')}</Label>
            <Input
              id="branch-address"
              value={form.address}
              placeholder="12 Nguyễn Huệ, Q.1, TP.HCM"
              onChange={(event) =>
                setForm({ ...form, address: event.target.value })
              }
            />
            <p className="text-xs text-muted-foreground">
              {t(
                'Địa chỉ, logo, số điện thoại và mã số thuế in ở đầu phiếu tính tiền.',
              )}
            </p>
          </div>
          <div className="grid gap-1">
            <Label htmlFor="branch-logo">{t('Logo (URL ảnh)')}</Label>
            <Input
              id="branch-logo"
              value={form.logo}
              placeholder="https://…/logo.png"
              onChange={(event) =>
                setForm({ ...form, logo: event.target.value })
              }
            />
          </div>
          <div className="grid gap-3 sm:grid-cols-2">
            <div className="grid gap-1">
              <Label htmlFor="branch-phone">{t('Số điện thoại')}</Label>
              <Input
                id="branch-phone"
                value={form.phone}
                placeholder="028 3822 1234"
                onChange={(event) =>
                  setForm({ ...form, phone: event.target.value })
                }
              />
            </div>
            <div className="grid gap-1">
              <Label htmlFor="branch-tax-code">{t('Mã số thuế')}</Label>
              <Input
                id="branch-tax-code"
                value={form.taxCode}
                placeholder="0312345678"
                onChange={(event) =>
                  setForm({ ...form, taxCode: event.target.value })
                }
              />
            </div>
          </div>
          <div className="flex items-center justify-between rounded-lg border p-3">
            <div>
              <p className="text-sm font-medium">{t('Đang hoạt động')}</p>
              <p className="text-xs text-muted-foreground">
                {t('Chi nhánh ngừng nhận đơn mới.')}
              </p>
            </div>
            <Switch
              checked={form.isActive}
              onCheckedChange={(checked) =>
                setForm({ ...form, isActive: checked })
              }
            />
          </div>
        </div>

        <SheetFooter>
          <Button variant="outline" onClick={() => setOpen(false)}>
            {t('Huỷ')}
          </Button>
          <Button onClick={submit} disabled={isPending}>
            {isEdit ? t('Lưu thay đổi') : t('Tạo chi nhánh')}
          </Button>
        </SheetFooter>
      </SheetContent>
    </Sheet>
  );
}

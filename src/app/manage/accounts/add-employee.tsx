/* eslint-disable @typescript-eslint/no-explicit-any */
'use client';
import { Button } from '@/components/ui/button';
import {
  Sheet,
  SheetContent,
  SheetDescription,
  SheetFooter,
  SheetHeader,
  SheetTitle,
  SheetTrigger,
} from '@/components/ui/sheet';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { zodResolver } from '@hookform/resolvers/zod';
import { PlusCircle } from 'lucide-react';
import { useMemo, useState } from 'react';
import { useForm } from 'react-hook-form';
import { Form, FormField, FormItem, FormMessage } from '@/components/ui/form';
import { Avatar, AvatarFallback, AvatarImage } from '@/components/ui/avatar';
import { ImageUpload } from '@/components/ui/image-upload';
import { useAddEmployeeAccount } from '@/app/queries/useAccount';
import { mediaApiRequest } from '@/apiRequest/media';
import { toast } from 'react-toastify';
import { handleErrorApi } from '@/lib/utils';
import {
  UserBodySchema,
  UserBodyType,
} from '@/app/ValidationSchemas/user.schema';
import { useGetRoleListQuery } from '@/app/queries/useRole';
import { useI18n } from '@/i18n/locale-provider';
import { useGetBranches } from '@/app/queries/useBranch';
import { T } from '@/components/t';

type CreateUserForm = UserBodyType & {
  phoneNumber: string;
  roleId: number;
  status: 'ACTIVE' | 'INACTIVE' | 'BLOCKED';
};

export default function AddEmployee() {
  const { t } = useI18n();
  const [file, setFile] = useState<File | null>(null);
  const [open, setOpen] = useState(false);
  const addEmployeeMutation = useAddEmployeeAccount();
  const roles = useGetRoleListQuery().data?.payload?.data || [];
  const branches = useGetBranches().data?.payload?.data || [];
  const form = useForm<CreateUserForm>({
    resolver: zodResolver(UserBodySchema as any),
    defaultValues: {
      name: '',
      email: '',
      avatar: undefined,
      password: '',
      phoneNumber: '',
      roleId: 0,
      branchId: null,
      status: 'INACTIVE',
    } as any,
  });
  const avatar = form.watch('avatar');
  const name = form.watch('name');
  const previewAvatarFromFile = useMemo(() => {
    if (file) {
      return URL.createObjectURL(file);
    }
    return avatar ?? '';
  }, [file, avatar]);

  const reset = () => {
    form.reset();
    setFile(null);
  };
  async function submit(value: CreateUserForm) {
    if (addEmployeeMutation.isPending) return;
    // Chi nhánh bắt buộc với nhân viên (trừ ADMIN — admin là cấp tổng, xem mọi chi nhánh).
    // Chặn ở FE để người dùng thấy ngay, BE cũng chặn (400 Error.BranchRequiredForEmployee).
    const selectedRole = roles.find(
      (role: any) => Number(role.id) === Number(value.roleId),
    );
    const needsBranch = selectedRole && selectedRole.name !== 'ADMIN';
    if (needsBranch && !(value as any).branchId) {
      toast.error(t('Vui lòng chọn chi nhánh cho nhân viên'));
      return;
    }
    try {
      const body: any = {
        email: value.email,
        password: value.password,
        phoneNumber: value.phoneNumber,
        name: value.name,
        roleId: Number(value.roleId),
        branchId: (value as any).branchId
          ? Number((value as any).branchId)
          : null,
        status: value.status,
      };
      if (file) {
        const formData = new FormData();
        formData.append('files', file);
        const upload = await mediaApiRequest.upload(formData);
        const url =
          Array.isArray(upload?.payload?.data) && upload.payload.data.length > 0
            ? upload.payload.data[0].url
            : '';
        body.avatar = url;
      } else if (typeof value.avatar === 'string') {
        body.avatar = value.avatar;
      }

      await addEmployeeMutation.mutate(body, {
        onSuccess: () => {
          reset();
          toast.success(t('Tạo tài khoản thành công'));
          setOpen(false);
        },
        onError: (error: any) => {
          handleErrorApi({
            error,
            setError: form.setError,
          });
          toast.error(
            error?.response?.data?.payload?.message || 'Lỗi tạo tài khoản',
          );
        },
      });
    } catch (error) {
      console.log('error', error);
    }
  }
  return (
    <Sheet onOpenChange={setOpen} open={open}>
      <SheetTrigger asChild>
        <Button size="sm" className="h-7 gap-1">
          <PlusCircle className="h-3.5 w-3.5" />
          <span className="sr-only sm:not-sr-only sm:whitespace-nowrap">
            <T>Tạo tài khoản</T>
          </span>
        </Button>
      </SheetTrigger>
      <SheetContent side="right" size="md" className="overflow-y-auto">
        <SheetHeader className="sticky top-0 z-10 border-b bg-background">
          <SheetTitle>{t('Tạo tài khoản')}</SheetTitle>
          <SheetDescription>
            <T>Các trường tên, email, mật khẩu là bắt buộc</T>
          </SheetDescription>
        </SheetHeader>
        <Form {...form}>
          <form
            noValidate
            className="grid auto-rows-max items-start gap-4 md:gap-8"
            id="add-employee-form"
            onSubmit={form.handleSubmit(submit, (err) => {
              console.log('err', err);
            })}
          >
            <div className="grid gap-4 py-4">
              <FormField
                control={form.control}
                name="avatar"
                render={({ field }) => (
                  <FormItem>
                    <div className="flex flex-wrap items-start gap-3">
                      <Avatar className="aspect-square h-[100px] w-[100px] rounded-md object-cover">
                        <AvatarImage
                          src={previewAvatarFromFile ?? ''}
                          alt={name || 'Avatar'}
                        />
                        <AvatarFallback className="rounded-none">
                          {name || 'Avatar'}
                        </AvatarFallback>
                      </Avatar>
                      <ImageUpload
                        className="w-full max-w-xs"
                        value={
                          file ? [{ file }] : avatar ? [{ url: avatar }] : []
                        }
                        onFilesChange={(files) => {
                          const picked = files[0];
                          if (!picked) return;
                          setFile(picked);
                          field.onChange(
                            'http://localhost:3000/' + picked.name,
                          );
                        }}
                        onRemove={() => {
                          setFile(null);
                          field.onChange('');
                        }}
                        hint="PNG, JPG · tối đa 5MB"
                      />
                    </div>
                  </FormItem>
                )}
              />

              <FormField
                control={form.control}
                name="name"
                render={({ field }) => (
                  <FormItem>
                    <div className="grid grid-cols-4 items-center justify-items-start gap-4">
                      <Label htmlFor="name">{t('Tên')}</Label>
                      <div className="col-span-3 w-full space-y-2">
                        <Input id="name" className="w-full" {...field} />
                        <FormMessage />
                      </div>
                    </div>
                  </FormItem>
                )}
              />

              <FormField
                control={form.control}
                name="email"
                render={({ field }) => (
                  <FormItem>
                    <div className="grid grid-cols-4 items-center justify-items-start gap-4">
                      <Label htmlFor="email">Email</Label>
                      <div className="col-span-3 w-full space-y-2">
                        <Input id="email" className="w-full" {...field} />
                        <FormMessage />
                      </div>
                    </div>
                  </FormItem>
                )}
              />

              <FormField
                control={form.control}
                name="phoneNumber"
                render={({ field }) => (
                  <FormItem>
                    <div className="grid grid-cols-4 items-center justify-items-start gap-4">
                      <Label htmlFor="phoneNumber">{t('Số điện thoại')}</Label>
                      <div className="col-span-3 w-full space-y-2">
                        <Input id="phoneNumber" className="w-full" {...field} />
                        <FormMessage />
                      </div>
                    </div>
                  </FormItem>
                )}
              />

              <FormField
                control={form.control}
                name="roleId"
                render={({ field }) => (
                  <FormItem>
                    <div className="grid grid-cols-4 items-center justify-items-start gap-4">
                      <Label htmlFor="roleId">{t('Vai trò')}</Label>
                      <div className="col-span-3 w-full space-y-2">
                        <select
                          id="roleId"
                          className="w-full border rounded px-2 py-1"
                          value={String(field.value ?? 0)}
                          onChange={(e) =>
                            field.onChange(Number(e.target.value))
                          }
                        >
                          <option value={0}>{t('Chọn vai trò')}</option>
                          {roles.map((role: any) => {
                            if (role.name === 'GUEST') return null;
                            return (
                              <option key={role.id} value={role.id}>
                                {role.name}
                              </option>
                            );
                          })}
                        </select>
                        <FormMessage />
                      </div>
                    </div>
                  </FormItem>
                )}
              />

              <FormField
                control={form.control}
                name={'branchId' as any}
                render={({ field }) => (
                  <FormItem>
                    <div className="grid grid-cols-4 items-center justify-items-start gap-4">
                      <Label htmlFor="branchId">
                        {t('Chi nhánh')}{' '}
                        <span className="text-destructive">*</span>
                      </Label>
                      <div className="col-span-3 w-full space-y-2">
                        <select
                          id="branchId"
                          className="w-full border rounded px-2 py-1"
                          value={String(field.value ?? '')}
                          onChange={(e) =>
                            field.onChange(
                              e.target.value ? Number(e.target.value) : null,
                            )
                          }
                        >
                          <option value="">{t('— Chọn chi nhánh —')}</option>
                          {branches.map((branch: any) => (
                            <option key={branch.id} value={branch.id}>
                              {branch.name} ({branch.code})
                              {branch.isActive ? '' : ' — ngừng hoạt động'}
                            </option>
                          ))}
                        </select>
                        <FormMessage />
                      </div>
                    </div>
                  </FormItem>
                )}
              />

              <FormField
                control={form.control}
                name="status"
                render={({ field }) => (
                  <FormItem>
                    <div className="grid grid-cols-4 items-center justify-items-start gap-4">
                      <Label htmlFor="status">{t('Trạng thái')}</Label>
                      <div className="col-span-3 w-full space-y-2">
                        <select
                          id="status"
                          {...field}
                          className="w-full border rounded px-2 py-1"
                        >
                          <option value="ACTIVE">{t('Hoạt động')}</option>
                          <option value="INACTIVE">
                            {t('Không hoạt động')}
                          </option>
                          <option value="BLOCKED">{t('Bị khóa')}</option>
                        </select>
                        <FormMessage />
                      </div>
                    </div>
                  </FormItem>
                )}
              />

              <FormField
                control={form.control}
                name="password"
                render={({ field }) => (
                  <FormItem>
                    <div className="grid grid-cols-4 items-center justify-items-start gap-4">
                      <Label htmlFor="password">{t('Mật khẩu')}</Label>
                      <div className="col-span-3 w-full space-y-2">
                        <Input
                          id="password"
                          className="w-full"
                          type="password"
                          {...field}
                        />
                        <FormMessage />
                      </div>
                    </div>
                  </FormItem>
                )}
              />
            </div>
          </form>
        </Form>
        <SheetFooter>
          <Button type="submit" form="add-employee-form">
            <T>Thêm</T>
          </Button>
        </SheetFooter>
      </SheetContent>
    </Sheet>
  );
}

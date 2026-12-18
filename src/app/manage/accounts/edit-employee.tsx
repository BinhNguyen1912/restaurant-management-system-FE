/* eslint-disable @typescript-eslint/no-unused-vars */
'use client';
import { Button } from '@/components/ui/button';
import {
  Sheet,
  SheetContent,
  SheetDescription,
  SheetFooter,
  SheetHeader,
  SheetTitle,
} from '@/components/ui/sheet';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { zodResolver } from '@hookform/resolvers/zod';
import { Upload } from 'lucide-react';
import { useEffect, useMemo, useState } from 'react';
import { useForm } from 'react-hook-form';
import {
  Form,
  FormControl,
  FormField,
  FormItem,
  FormMessage,
} from '@/components/ui/form';
import { Avatar, AvatarFallback, AvatarImage } from '@/components/ui/avatar';
import { ImageUpload } from '@/components/ui/image-upload';
import { Switch } from '@/components/ui/switch';
import { Role, RoleValues } from '@/app/constants/type';
import {
  useGetEmployeeAccount,
  useUpdateEmployeeAccount,
  useUpdateMeMutation,
} from '@/app/queries/useAccount';
import { mediaApiRequest } from '@/apiRequest/media';
import { toast } from 'react-toastify';
import { handleErrorApi } from '@/lib/utils';
import { set } from 'zod';
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from '@/components/ui/select';
import {
  UpdateUserBodySchema,
  UpdateUserBodyType,
  UserTypeWithRolePermissions,
} from '@/app/ValidationSchemas/user.schema';
import { useGetRoleListQuery } from '@/app/queries/useRole';
import { z } from 'zod';
import { useI18n } from '@/i18n/locale-provider';
import { useGetBranches } from '@/app/queries/useBranch';
import { T } from '@/components/t';

export default function EditEmployee({
  id,
  setId,
  onSubmitSuccess,
}: {
  id?: number | undefined;
  setId: (value: number | undefined) => void;
  onSubmitSuccess?: () => void;
}) {
  const { t } = useI18n();
  const [file, setFile] = useState<File | null>(null);
  const { data } = useGetEmployeeAccount({
    id: id as number,
    enabled: Boolean(id),
  });
  const roles = useGetRoleListQuery().data?.payload?.data || [];
  const branches = useGetBranches().data?.payload?.data || [];

  const dataUser = data?.payload;
  const updateAccountMutation = useUpdateEmployeeAccount();

  const form = useForm<UpdateUserBodyType>({
    resolver: zodResolver(UpdateUserBodySchema),
    defaultValues: {
      changePassword: false,
      email: '',
      name: '',
      roleId: 0,
      branchId: null,
      avatar: '',
      confirmNewPassword: undefined,
      newPassword: undefined,
      phoneNumber: '',
      status: 'ACTIVE',
    },
  });

  const avatar = form.watch('avatar');
  const name = form.watch('name');
  const changePassword = form.watch('changePassword');

  const previewAvatarFromFile = useMemo(() => {
    if (file) {
      return URL.createObjectURL(file);
    }
    return avatar;
  }, [file, avatar]);

  useEffect(() => {
    if (data) {
      const { email, name, roleId, status, phoneNumber, avatar, branchId } =
        (dataUser as UserTypeWithRolePermissions & {
          branchId?: number | null;
        }) || {};
      form.reset({
        avatar: avatar ?? '',
        email: email ?? '',
        name: name ?? '',
        changePassword: false,
        confirmNewPassword: '',
        newPassword: '',
        roleId: roleId ?? 0,
        branchId: branchId ?? null,
        status: (status as 'ACTIVE' | 'INACTIVE' | 'BLOCKED') || 'ACTIVE',
        phoneNumber: phoneNumber ?? '',
      });
    }
  }, [data, form]);

  async function submit(value: UpdateUserBodyType) {
    // Chi nhánh bắt buộc với nhân viên (trừ ADMIN). Không gửi `branchId` = giữ nguyên,
    // nên chỉ chặn khi người dùng chủ động bỏ trống.
    const selectedRole = roles.find(
      (role: any) => Number(role.id) === Number(value.roleId),
    );
    const needsBranch = selectedRole && selectedRole.name !== 'ADMIN';
    if (needsBranch && !(value as any).branchId) {
      toast.error(t('Vui lòng chọn chi nhánh cho nhân viên'));
      return;
    }
    let body = { id: id as number, ...value };
    try {
      if (file) {
        const formData = new FormData();
        formData.append('file', file);
        const upload = await mediaApiRequest.upload(formData);
        const imageURL = upload?.payload?.data;
        if (Array.isArray(imageURL) && imageURL.length > 0) {
          body = {
            ...body,
            avatar: imageURL[0].url || '',
          };
        } else {
          toast.error('Failed to upload avatar. Please try again.');
          return;
        }
      }
      if (!value.changePassword) {
        delete body.newPassword;
        delete body.confirmNewPassword;
      }
      if (!body.status) body.status = 'ACTIVE';
      if (!body.roleId) body.roleId = 0;
      // KHÔNG gửi '' cho phoneNumber: BE yêu cầu min(10) nên chuỗi rỗng sẽ bị 400 —
      // bỏ trống nghĩa là "không đổi / không có", không phải "đặt thành rỗng".
      if (!body.phoneNumber) delete (body as any).phoneNumber;
      if (!body.avatar) delete (body as any).avatar;
      const result = await updateAccountMutation.mutateAsync(body);
      toast.success(t('Cập nhật thành công'));
      reset();
      onSubmitSuccess?.();
    } catch (error) {
      handleErrorApi({
        error,
        setError: form.setError,
      });
    }
  }
  const reset = () => {
    setFile(null);
    setId(undefined);
  };
  return (
    <Sheet
      open={Boolean(id)}
      onOpenChange={(value) => {
        if (!value) {
          reset();
        }
      }}
    >
      <SheetContent side="right" size="md" className="overflow-y-auto">
        <SheetHeader className="sticky top-0 z-10 border-b bg-background">
          <SheetTitle>{t('Cập nhật tài khoản')}</SheetTitle>
          <SheetDescription>
            <T>Các trường tên, email, mật khẩu là bắt buộc</T>
          </SheetDescription>
        </SheetHeader>
        <Form {...form}>
          <form
            noValidate
            className="grid auto-rows-max items-start gap-4 md:gap-8"
            id="edit-employee-form"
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
                        <Input
                          id="name"
                          className="w-full"
                          {...field}
                          value={field.value ?? ''}
                        />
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
                        <Input
                          id="email"
                          className="w-full"
                          {...field}
                          value={field.value ?? ''}
                        />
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
                        <Input
                          id="phoneNumber"
                          className="w-full"
                          {...field}
                          value={field.value ?? ''}
                        />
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
                          value={
                            field.value as 'ACTIVE' | 'INACTIVE' | 'BLOCKED'
                          }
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
                name="roleId"
                render={({ field }) => (
                  <FormItem>
                    <div className="grid grid-cols-4 items-center justify-items-start gap-4">
                      <Label htmlFor="roleId">{t('Vai trò')}</Label>
                      <div className="col-span-3 w-full space-y-2">
                        <select
                          id="roleId"
                          {...field}
                          value={field.value ?? 0}
                          className="w-full border rounded px-2 py-1"
                        >
                          <option value={0}>{t('Chọn vai trò')}</option>
                          {roles.map((role) => (
                            <option key={role.id} value={role.id}>
                              {role.name}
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
                name="changePassword"
                render={({ field }) => (
                  <FormItem>
                    <div className="grid grid-cols-4 items-center justify-items-start gap-4">
                      <Label htmlFor="changePassword">
                        {t('Đổi mật khẩu')}
                      </Label>
                      <div className="col-span-3 w-full space-y-2">
                        <Switch
                          checked={field.value}
                          onCheckedChange={field.onChange}
                        />
                        <FormMessage />
                      </div>
                    </div>
                  </FormItem>
                )}
              />
              {changePassword && (
                <>
                  <FormField
                    control={form.control}
                    name="newPassword"
                    render={({ field }) => (
                      <FormItem>
                        <div className="grid grid-cols-4 items-center justify-items-start gap-4">
                          <Label htmlFor="newPassword">
                            {t('Mật khẩu mới')}
                          </Label>
                          <div className="col-span-3 w-full space-y-2">
                            <Input
                              id="newPassword"
                              className="w-full"
                              type="password"
                              {...field}
                              value={field.value ?? ''}
                            />
                            <FormMessage />
                          </div>
                        </div>
                      </FormItem>
                    )}
                  />
                  <FormField
                    control={form.control}
                    name="confirmNewPassword"
                    render={({ field }) => (
                      <FormItem>
                        <div className="grid grid-cols-4 items-center justify-items-start gap-4">
                          <Label htmlFor="confirmNewPassword">
                            <T>Xác nhận mật khẩu mới</T>
                          </Label>
                          <div className="col-span-3 w-full space-y-2">
                            <Input
                              id="confirmNewPassword"
                              className="w-full"
                              type="password"
                              {...field}
                              value={field.value ?? ''}
                            />
                            <FormMessage />
                          </div>
                        </div>
                      </FormItem>
                    )}
                  />
                </>
              )}
            </div>
          </form>
        </Form>
        <SheetFooter>
          <Button type="submit" form="edit-employee-form">
            <T>Lưu</T>
          </Button>
        </SheetFooter>
      </SheetContent>
    </Sheet>
  );
}

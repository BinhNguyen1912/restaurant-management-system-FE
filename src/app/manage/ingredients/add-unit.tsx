import React, { useState } from 'react';
import {
  Sheet,
  SheetClose,
  SheetContent,
  SheetFooter,
  SheetHeader,
  SheetTitle,
  SheetTrigger,
} from '@/components/ui/sheet';
import { Input } from '@/components/ui/input';
import { Plus } from 'lucide-react';
import { Button } from '@/components/ui/button';
import { useForm } from 'react-hook-form';
import { zodResolver } from '@hookform/resolvers/zod';
import {
  unitBodyShema,
  unitBodyType,
} from '@/app/ValidationSchemas/unit.model';
import {
  Form,
  FormControl,
  FormField,
  FormItem,
  FormLabel,
  FormMessage,
} from '@/components/ui/form';
import { useAddUnitMutation } from '@/app/queries/useUnit';

export default function DialogAddUnit({
  onOpenChange,
}: {
  onOpenChange?: (open: boolean) => void;
}) {
  const [open, setOpen] = useState(false);
  const addUnitMutation = useAddUnitMutation();
  const form = useForm<unitBodyType>({
    resolver: zodResolver(unitBodyShema),
    defaultValues: {
      name: '',
      description: '',
    },
  });
  const reset = () => {
    form.reset();
  };
  const onSubmit = async (values: unitBodyType) => {
    if (addUnitMutation.isPending) return;
    try {
      await addUnitMutation.mutateAsync(values);
      setOpen(false);
      reset();
    } catch (_error) {
      // handle error
    }
  };
  return (
    <Sheet
      open={open}
      onOpenChange={(newOpen) => {
        setOpen(newOpen);
        if (onOpenChange) onOpenChange(newOpen);
      }}
    >
      <SheetTrigger asChild>
        <Button
          type="button"
          variant="outline"
          className="w-10 h-10 p-0 flex items-center justify-center"
        >
          <Plus className="h-4 w-4" />
        </Button>
      </SheetTrigger>
      <SheetContent side="right" size="sm" className="overflow-y-auto">
        <Form {...form}>
          <form onSubmit={form.handleSubmit(onSubmit)} id="add-unit-form">
            <SheetHeader className="sticky top-0 z-10 border-b bg-background">
              <SheetTitle className="mb-2">Thêm đơn vị mới</SheetTitle>
            </SheetHeader>
            <div className="grid gap-4">
              <FormField
                control={form.control}
                name="name"
                render={({ field }) => (
                  <FormItem>
                    <FormLabel>Tên đơn vị</FormLabel>
                    <FormControl>
                      <Input placeholder="ml, g, kg..." {...field} />
                    </FormControl>
                    <FormMessage />
                  </FormItem>
                )}
              />
              <FormField
                control={form.control}
                name="description"
                render={({ field }) => (
                  <FormItem>
                    <FormLabel>Mô tả</FormLabel>
                    <FormControl>
                      <Input placeholder="Millilitre, Gram, ..." {...field} />
                    </FormControl>
                    <FormMessage />
                  </FormItem>
                )}
              />
            </div>
            <SheetFooter>
              <SheetClose asChild>
                <Button type="button" variant="outline">
                  Cancel
                </Button>
              </SheetClose>
              <Button type="submit" disabled={addUnitMutation.isPending}>
                {addUnitMutation.isPending ? 'Đang lưu...' : 'Lưu đơn vị'}
              </Button>
            </SheetFooter>
          </form>
        </Form>
      </SheetContent>
    </Sheet>
  );
}

'use client';

import * as React from 'react';
import {
  Calendar as CalendarIcon,
  CheckIcon,
  ChevronDownIcon,
  ChevronLeftIcon,
  ChevronRightIcon,
  GripVerticalIcon,
  MinusIcon,
  PlusIcon,
  RepeatIcon,
  XIcon,
} from 'lucide-react';

/**
 * Local stand-in for REUI's registry-only `IconPlaceholder`.
 *
 * The published Gantt templates import `@/app/(create)/components/icon-placeholder`, a file that
 * exists only on reui.io. This project has lucide-react, so the named icon is resolved straight from
 * it; the other icon-set props are accepted and ignored so the pasted source stays untouched.
 */
type IconPlaceholderProps = React.ComponentProps<'svg'> & {
  lucide?: string;
  tabler?: string;
  hugeicons?: string;
  phosphor?: string;
  remixicon?: string;
};

const ICONS = {
  CalendarIcon,
  CheckIcon,
  ChevronDownIcon,
  ChevronLeftIcon,
  ChevronRightIcon,
  GripVerticalIcon,
  MinusIcon,
  PlusIcon,
  RepeatIcon,
  XIcon,
} as const;

export function IconPlaceholder({
  lucide,
  tabler: _tabler,
  hugeicons: _hugeicons,
  phosphor: _phosphor,
  remixicon: _remixicon,
  ...props
}: IconPlaceholderProps) {
  const Icon = (lucide && ICONS[lucide as keyof typeof ICONS]) || XIcon;
  return <Icon aria-hidden {...props} />;
}

'use client';

/**
 * Base UI primitives for the vendored REUI Gantt.
 *
 * REUI source targets Base UI (`render={<X/>}`, `Popup`/`Positioner` parts), while
 * `@/components/ui/*` in this project are Radix. Rewriting 400 KB of Gantt source would be a
 * fork; instead these wrappers keep the upstream source as-is and give it the parts it imports,
 * styled with this project's own tokens (hsl vars, popover/border, radius) so the timeline matches
 * the rest of the dashboard instead of looking like a second design system.
 *
 * Only the Gantt tree imports from here. The rest of the app keeps using `@/components/ui/*`.
 */

import * as React from 'react';
import { Tooltip as BaseTooltip } from '@base-ui/react/tooltip';
import { Popover as BasePopover } from '@base-ui/react/popover';
import { Menu as BaseMenu } from '@base-ui/react/menu';
import { ContextMenu as BaseContextMenu } from '@base-ui/react/context-menu';
import { ScrollArea as BaseScrollArea } from '@base-ui/react/scroll-area';

import { cn } from '@/lib/utils';

/* ---------------------------------------------------------------- tooltip */

const TooltipProvider = BaseTooltip.Provider;
const Tooltip = BaseTooltip.Root;
const TooltipTrigger = BaseTooltip.Trigger;

const TooltipContent = React.forwardRef<
  HTMLDivElement,
  React.ComponentPropsWithoutRef<typeof BaseTooltip.Popup> & {
    side?: React.ComponentPropsWithoutRef<
      typeof BaseTooltip.Positioner
    >['side'];
    align?: React.ComponentPropsWithoutRef<
      typeof BaseTooltip.Positioner
    >['align'];
    sideOffset?: React.ComponentPropsWithoutRef<
      typeof BaseTooltip.Positioner
    >['sideOffset'];
  }
>(function TooltipContent(
  { className, side = 'top', align, sideOffset = 6, children, ...props },
  ref,
) {
  return (
    <BaseTooltip.Portal>
      <BaseTooltip.Positioner
        side={side}
        align={align}
        sideOffset={sideOffset}
        className="z-50"
      >
        <BaseTooltip.Popup
          ref={ref}
          className={cn(
            'bg-popover text-popover-foreground max-w-72 rounded-md border px-2.5 py-1.5 text-xs shadow-md',
            'origin-[var(--transform-origin)] transition-[transform,opacity] duration-100',
            'data-[starting-style]:scale-95 data-[starting-style]:opacity-0',
            'data-[ending-style]:scale-95 data-[ending-style]:opacity-0',
            className,
          )}
          {...props}
        >
          {children}
        </BaseTooltip.Popup>
      </BaseTooltip.Positioner>
    </BaseTooltip.Portal>
  );
});

/* ---------------------------------------------------------------- popover */

const Popover = BasePopover.Root;
const PopoverTrigger = BasePopover.Trigger;

const PopoverContent = React.forwardRef<
  HTMLDivElement,
  React.ComponentPropsWithoutRef<typeof BasePopover.Popup> & {
    align?: React.ComponentPropsWithoutRef<
      typeof BasePopover.Positioner
    >['align'];
    sideOffset?: number;
  }
>(function PopoverContent(
  { className, align = 'start', sideOffset = 4, children, ...props },
  ref,
) {
  return (
    <BasePopover.Portal>
      <BasePopover.Positioner
        align={align}
        sideOffset={sideOffset}
        className="z-50"
      >
        <BasePopover.Popup
          ref={ref}
          className={cn(
            'bg-popover text-popover-foreground rounded-md border p-3 shadow-md outline-none',
            'origin-[var(--transform-origin)] transition-[transform,opacity] duration-150',
            'data-[starting-style]:scale-95 data-[starting-style]:opacity-0',
            'data-[ending-style]:scale-95 data-[ending-style]:opacity-0',
            className,
          )}
          {...props}
        >
          {children}
        </BasePopover.Popup>
      </BasePopover.Positioner>
    </BasePopover.Portal>
  );
});

/* ------------------------------------------------------------------- menu */

/**
 * The Gantt only needs a flat menu (scale switcher). Upstream lingers on `Group`/`GroupLabel`,
 * which Base UI exposes on the same `Menu` namespace — re-exported so the source is untouched.
 */
const DropdownMenu = BaseMenu.Root;
const DropdownMenuTrigger = BaseMenu.Trigger;
const DropdownMenuGroup = BaseMenu.Group;
const DropdownMenuLabel = BaseMenu.GroupLabel;

const DropdownMenuContent = React.forwardRef<
  HTMLDivElement,
  React.ComponentPropsWithoutRef<typeof BaseMenu.Popup> & {
    align?: React.ComponentPropsWithoutRef<typeof BaseMenu.Positioner>['align'];
    sideOffset?: number;
  }
>(function DropdownMenuContent(
  { className, align = 'start', sideOffset = 4, children, ...props },
  ref,
) {
  return (
    <BaseMenu.Portal>
      <BaseMenu.Positioner
        align={align}
        sideOffset={sideOffset}
        className="z-50"
      >
        <BaseMenu.Popup
          ref={ref}
          className={cn(
            'bg-popover text-popover-foreground min-w-32 rounded-md border p-1 shadow-md outline-none',
            'origin-[var(--transform-origin)] transition-[transform,opacity] duration-100',
            'data-[starting-style]:scale-95 data-[starting-style]:opacity-0',
            'data-[ending-style]:scale-95 data-[ending-style]:opacity-0',
            className,
          )}
          {...props}
        >
          {children}
        </BaseMenu.Popup>
      </BaseMenu.Positioner>
    </BaseMenu.Portal>
  );
});

const DropdownMenuItem = React.forwardRef<
  HTMLDivElement,
  React.ComponentPropsWithoutRef<typeof BaseMenu.Item>
>(function DropdownMenuItem({ className, ...props }, ref) {
  return (
    <BaseMenu.Item
      ref={ref}
      className={cn(
        'focus:bg-accent focus:text-accent-foreground data-[active]:bg-accent/60 flex cursor-default select-none items-center gap-2 rounded-sm px-2 py-1.5 text-sm outline-none data-[disabled]:pointer-events-none data-[disabled]:opacity-50',
        className,
      )}
      {...props}
    />
  );
});

/* ----------------------------------------------------------- context menu */

const ContextMenu = BaseContextMenu.Root;
const ContextMenuTrigger = BaseContextMenu.Trigger;

const ContextMenuContent = React.forwardRef<
  HTMLDivElement,
  React.ComponentPropsWithoutRef<typeof BaseContextMenu.Popup>
>(function ContextMenuContent({ className, children, ...props }, ref) {
  return (
    <BaseContextMenu.Portal>
      <BaseContextMenu.Positioner className="z-50">
        <BaseContextMenu.Popup
          ref={ref}
          className={cn(
            'bg-popover text-popover-foreground rounded-md border p-1 shadow-md outline-none',
            className,
          )}
          {...props}
        >
          {children}
        </BaseContextMenu.Popup>
      </BaseContextMenu.Positioner>
    </BaseContextMenu.Portal>
  );
});

/* ------------------------------------------------------------ scroll area */

/**
 * The Gantt measures overflow once per mount, so it needs Base UI's real
 * ScrollArea (Viewport + Content + Scrollbar) rather than a styled Radix one.
 */
const ScrollAreaViewport = BaseScrollArea.Viewport;
const ScrollAreaContent = BaseScrollArea.Content;
const ScrollAreaCorner = BaseScrollArea.Corner;

/**
 * Root + Viewport in one part, like the shadcn ScrollArea REUI expects.
 * Base UI splits them (Content hangs off the Viewport's context), so a bare
 * `Root` wrapper would leave the Gantt's <ScrollAreaContent> outside the
 * viewport and throw "ScrollAreaViewportContext missing".
 */
const ScrollArea = React.forwardRef<
  HTMLDivElement,
  React.ComponentPropsWithoutRef<typeof BaseScrollArea.Root>
>(function ScrollArea({ children, ...props }, ref) {
  /**
   * Base UI wants Root > (Viewport, Scrollbar, Corner) as *siblings*: the
   * scrollbar is absolutely positioned against Root, so rendering it inside
   * the Viewport would clip it away. The Gantt passes its bars and their
   * scrollbars in one flat child list, so split them here: scrollbars go up
   * to Root, everything else stays inside the Viewport.
   */
  const scrollbars: React.ReactNode[] = [];
  const content: React.ReactNode[] = [];
  React.Children.forEach(children, (child) => {
    if (
      React.isValidElement(child) &&
      (child.type as { isScrollBar?: boolean }).isScrollBar
    ) {
      scrollbars.push(child);
    } else {
      content.push(child);
    }
  });
  return (
    <BaseScrollArea.Root ref={ref} {...props}>
      <BaseScrollArea.Viewport
        data-slot="scroll-area-viewport"
        className="h-full w-full"
      >
        {content}
      </BaseScrollArea.Viewport>
      {scrollbars}
    </BaseScrollArea.Root>
  );
});

const ScrollBar = React.forwardRef<
  HTMLDivElement,
  React.ComponentPropsWithoutRef<typeof BaseScrollArea.Scrollbar>
>(function ScrollBar(
  { className, orientation = 'vertical', children, ...props },
  ref,
) {
  return (
    <BaseScrollArea.Scrollbar
      ref={ref}
      orientation={orientation}
      data-slot="scroll-area-scrollbar"
      className={cn(
        'flex touch-none select-none transition-colors duration-150',
        'data-[orientation=vertical]:w-2 data-[orientation=vertical]:border-s data-[orientation=vertical]:border-s-transparent data-[orientation=vertical]:p-px',
        'data-[orientation=horizontal]:h-2 data-[orientation=horizontal]:flex-col data-[orientation=horizontal]:border-t data-[orientation=horizontal]:border-t-transparent data-[orientation=horizontal]:p-px',
        className,
      )}
      {...props}
    >
      {children ?? (
        <BaseScrollArea.Thumb className="bg-border relative flex-1 rounded-full" />
      )}
    </BaseScrollArea.Scrollbar>
  );
});

// Lets <ScrollArea> recognise its own bars and hoist them under Root.
(ScrollBar as unknown as { isScrollBar?: boolean }).isScrollBar = true;

export {
  ContextMenu,
  ContextMenuContent,
  ContextMenuTrigger,
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuGroup,
  DropdownMenuItem,
  DropdownMenuLabel,
  DropdownMenuTrigger,
  Popover,
  PopoverContent,
  PopoverTrigger,
  ScrollArea,
  ScrollAreaContent,
  ScrollAreaCorner,
  ScrollAreaViewport,
  ScrollBar,
  Tooltip,
  TooltipContent,
  TooltipProvider,
  TooltipTrigger,
};

import type { ComponentPropsWithRef, CSSProperties } from 'react';
import { TableCell, TableRow } from '@/components/ui/table';

/*
 * Skeleton – a single self-contained component file, clean style.
 * Skeleton: a gray shape that stands in for text, an avatar or a button while the data loads; a soft sheen sweeps
 * across it, every skeleton in step. Give it the size of what it replaces – with `line` it sits in a box one text line
 * tall, so a row keeps its height when the words land. Loading: wraps the skeletons of one area, tells screen readers
 * it is busy and fades them in a beat late, so a fast load never flashes them. SkeletonRows: the same idea inside a
 * table body – one row per real row, one bar per column.
 *
 * Styles live in `app/globals.css` under `.ui-sklc` (one block, loaded before any skeleton mounts). They used to be
 * injected by this file through `<style href precedence>`, which only React 19 hoists into <head>; this app runs
 * React 18, so every instance would have duplicated the whole block.
 */

type Length = number | string;

export type SkeletonProps = Omit<ComponentPropsWithRef<'span'>, 'children'> & {
  /** px or any CSS length */
  width?: Length;
  /** The shape's own height – px or any CSS length */
  height?: Length;
  /** Corner radius – px, "50%" for a circle */
  radius?: Length;
  /**
   * Sits the shape in a box as tall as the text line it replaces (true = 1lh, or a length), centered in it –
   * a 10px bar in a 20px line, so the row is exactly as tall as it will be with text
   */
  line?: boolean | Length;
};

export function Skeleton({
  width = '100%',
  height = 12,
  radius,
  line,
  className,
  style,
  ...rest
}: SkeletonProps) {
  const bar = (
    <span
      {...(line ? {} : rest)}
      className={['ui-sklc', line ? null : className].filter(Boolean).join(' ')}
      style={{ width, height, borderRadius: radius, ...(line ? null : style) }}
      aria-hidden="true"
    />
  );

  if (!line) return bar;

  return (
    <span
      {...rest}
      className={['ui-sklc__line', className].filter(Boolean).join(' ')}
      style={
        { height: line === true ? '1lh' : line, ...style } as CSSProperties
      }
      aria-hidden="true"
    >
      {bar}
    </span>
  );
}

export type LoadingProps = Omit<ComponentPropsWithRef<'div'>, 'role'> & {
  /** What loads, for screen readers – "Đang tải danh sách đơn" */
  label?: string;
};

/**
 * Wraps the skeletons that stand in for one area: role="status" with aria-busy, and a fade-in after 150ms.
 * Give it the real layout's class, so the grid or list is the same one the data fills.
 */
export function Loading({
  label = 'Đang tải…',
  className,
  children,
  ...rest
}: LoadingProps) {
  return (
    <div
      {...rest}
      className={['ui-sklc-loading', className].filter(Boolean).join(' ')}
      role="status"
      aria-busy="true"
      aria-label={label}
    >
      {children}
    </div>
  );
}

/*
 * Widths per column, varied per row so a loading table reads as rows of text instead of a wall of equal bars.
 * Fixed values, not random: the server and the client must render the same thing or React complains about hydration.
 */
const BAR_WIDTHS = [
  [72, 46, 60, 34, 52, 40],
  [58, 62, 44, 52, 38, 66],
  [66, 38, 70, 44, 58, 32],
  [50, 56, 52, 60, 46, 48],
  [62, 44, 66, 40, 60, 36],
];

export type SkeletonRowsProps = {
  /** How many columns the real table has – one bar per column, so the head and the rows still line up */
  columns: number;
  /** How many rows to stand in for; 5 fills a page height without pretending to know the real count */
  rows?: number;
  /** Announced once instead of the bars themselves – "Đang tải danh sách chi nhánh" */
  label?: string;
};

/**
 * Skeleton rows for a table body – drop it in place of the "Đang tải..." row:
 * <TableBody>{isLoading ? <SkeletonRows columns={6} /> : rows.map(...)}</TableBody>
 */
export function SkeletonRows({
  columns,
  rows = 5,
  label = 'Đang tải…',
}: SkeletonRowsProps) {
  return (
    <>
      <TableRow className="sr-only">
        <TableCell colSpan={columns} aria-live="polite">
          {label}
        </TableCell>
      </TableRow>
      {Array.from({ length: rows }, (_, row) => (
        <TableRow key={row} className="hover:bg-transparent" aria-hidden="true">
          {Array.from({ length: columns }, (_, column) => (
            <TableCell key={column}>
              <Skeleton
                line
                height={14}
                width={`${BAR_WIDTHS[row % BAR_WIDTHS.length][column % 6]}%`}
              />
            </TableCell>
          ))}
        </TableRow>
      ))}
    </>
  );
}

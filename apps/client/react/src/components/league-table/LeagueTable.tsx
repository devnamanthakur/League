import type { ReactNode } from "react";
import { cn } from "@/lib/utils";

export interface LeagueColumn<T> {
  id: string;
  header: ReactNode;
  cell: (row: T) => ReactNode;
  align?: "start" | "end";
  headerClassName?: string;
  cellClassName?: string;
}

interface LeagueTableProps<T> {
  columns: readonly LeagueColumn<T>[];
  rows: readonly T[];
  getRowKey: (row: T) => string | number;
  caption?: string;
  /** Column rendered as <th scope="row"> instead of <td>. */
  rowHeaderColumnId?: string;
  emptyMessage?: string;
  className?: string;
}

/**
 * Presentation-only table primitive for league data.
 * Callers own fetching, sorting and calculations; this only renders.
 */
export function LeagueTable<T>({
  columns,
  rows,
  getRowKey,
  caption,
  rowHeaderColumnId,
  emptyMessage,
  className,
}: LeagueTableProps<T>) {
  return (
    <div
      className={cn(
        "overflow-x-auto rounded-lg border border-border bg-card text-card-foreground",
        className,
      )}
    >
      <table className="w-full border-collapse text-sm">
        {caption && (
          <caption className="border-b border-border px-4 py-3 text-left font-medium">
            {caption}
          </caption>
        )}
        <thead>
          <tr className="border-b border-border bg-muted/60">
            {columns.map((column) => (
              <th
                key={column.id}
                scope="col"
                className={cn(
                  "px-4 py-2.5 font-medium whitespace-nowrap text-muted-foreground",
                  column.align === "end" ? "text-right" : "text-left",
                  column.headerClassName,
                )}
              >
                {column.header}
              </th>
            ))}
          </tr>
        </thead>
        <tbody>
          {rows.length === 0 ? (
            emptyMessage && (
              <tr>
                <td
                  colSpan={columns.length}
                  className="px-4 py-6 text-center text-muted-foreground"
                >
                  {emptyMessage}
                </td>
              </tr>
            )
          ) : (
            rows.map((row) => (
              <tr
                key={getRowKey(row)}
                className="border-b border-border/70 last:border-b-0 hover:bg-muted/40"
              >
                {columns.map((column) => {
                  const content = column.cell(row);
                  const classes = cn(
                    "px-4 py-2.5 align-middle",
                    column.align === "end" && "text-right tabular-nums",
                    column.cellClassName,
                  );
                  return column.id === rowHeaderColumnId ? (
                    <th
                      key={column.id}
                      scope="row"
                      className={cn(classes, "text-left font-normal")}
                    >
                      {content}
                    </th>
                  ) : (
                    <td key={column.id} className={classes}>
                      {content}
                    </td>
                  );
                })}
              </tr>
            ))
          )}
        </tbody>
      </table>
    </div>
  );
}

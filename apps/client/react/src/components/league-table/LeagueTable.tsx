import type { ReactNode } from "react";
import { Card } from "@/components/ui/card";
import {
  Table,
  TableBody,
  TableCaption,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from "@/components/ui/table";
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
    <Card className={cn("gap-0 overflow-hidden py-0", className)}>
      <Table>
        {caption && (
          <TableCaption className="caption-top mt-0 border-b px-4 py-3 text-left font-medium text-foreground">
            {caption}
          </TableCaption>
        )}
        <TableHeader>
          <TableRow>
            {columns.map((column) => (
              <TableHead
                key={column.id}
                scope="col"
                className={cn(
                  "px-4 text-muted-foreground",
                  column.align === "end" ? "text-right" : "text-left",
                  column.headerClassName,
                )}
              >
                {column.header}
              </TableHead>
            ))}
          </TableRow>
        </TableHeader>
        <TableBody>
          {rows.length === 0
            ? emptyMessage && (
                <TableRow>
                  <TableCell
                    colSpan={columns.length}
                    className="px-4 py-6 text-center text-muted-foreground"
                  >
                    {emptyMessage}
                  </TableCell>
                </TableRow>
              )
            : rows.map((row) => (
                <TableRow key={getRowKey(row)}>
                  {columns.map((column) => {
                    const content = column.cell(row);
                    const classes = cn(
                      "px-4",
                      column.align === "end" && "text-right tabular-nums",
                      column.cellClassName,
                    );
                    return column.id === rowHeaderColumnId ? (
                      <TableHead
                        key={column.id}
                        scope="row"
                        className={cn("h-auto font-normal", classes)}
                      >
                        {content}
                      </TableHead>
                    ) : (
                      <TableCell key={column.id} className={classes}>
                        {content}
                      </TableCell>
                    );
                  })}
                </TableRow>
              ))}
        </TableBody>
      </Table>
    </Card>
  );
}

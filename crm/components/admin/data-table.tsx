"use client";

import * as React from "react";
import { EmptyRow, TBody, THead, Table, TableWrap, Td, Th, Tr } from "@/components/ui/table";
import { cn } from "@/lib/utils";

export type Column<T> = {
  key: string;
  header: string;
  cell: (row: T) => React.ReactNode;
  className?: string;
  hideOnMobile?: boolean;
};

/**
 * Tableau du CRM. Sur téléphone il devient une liste de cartes : la première
 * colonne sert de titre, les autres passent en couples libellé / valeur.
 */
export function DataTable<T extends { id: string }>({
  rows,
  columns,
  empty = "Aucun résultat.",
  onRowClick,
  footer,
}: {
  rows: T[];
  columns: Column<T>[];
  empty?: string;
  onRowClick?: (row: T) => void;
  footer?: React.ReactNode;
}) {
  const [titleColumn, ...restColumns] = columns;
  // Sur téléphone les colonnes masquées du tableau restent lisibles dans la carte.
  const detailColumns = restColumns.filter((column) => column.key !== "actions");
  const actionColumn = restColumns.find((column) => column.key === "actions");

  return (
    <div className="rounded-3xl border border-ink/8 bg-white shadow-[0_2px_10px_rgba(18,43,67,0.04)]">
      {/* Téléphone : une carte par ligne */}
      <ul className="divide-y divide-ink/6 md:hidden">
        {rows.length === 0 ? (
          <li className="px-4 py-12 text-center text-[13px] text-muted">{empty}</li>
        ) : (
          rows.map((row) => (
            <li key={row.id} className="px-3.5 py-3.5">
              <div
                {...(onRowClick
                  ? {
                      role: "button",
                      tabIndex: 0,
                      onClick: () => onRowClick(row),
                      onKeyDown: (event: React.KeyboardEvent) => {
                        if (event.key === "Enter" || event.key === " ") {
                          event.preventDefault();
                          onRowClick(row);
                        }
                      },
                    }
                  : {})}
                className={cn("flex items-start gap-2", onRowClick && "cursor-pointer")}
              >
                <div className="min-w-0 flex-1">{titleColumn.cell(row)}</div>
                {actionColumn ? (
                  <div className="shrink-0 [&_button]:size-9 [&_a]:size-9">
                    {actionColumn.cell(row)}
                  </div>
                ) : null}
              </div>
              {detailColumns.length > 0 ? (
                <dl className="mt-2.5 grid grid-cols-2 gap-x-3 gap-y-2">
                  {detailColumns.map((column) => (
                    <div key={column.key} className="min-w-0">
                      <dt className="text-[9.5px] font-semibold uppercase tracking-[0.1em] text-ink/35">
                        {column.header}
                      </dt>
                      <dd className={cn("mt-0.5 min-w-0 text-[12px] text-ink/75", column.className)}>
                        {column.cell(row)}
                      </dd>
                    </div>
                  ))}
                </dl>
              ) : null}
            </li>
          ))
        )}
      </ul>

      {/* Tablette et desktop : le tableau complet */}
      <div className="hidden md:block">
        <TableWrap>
          <Table>
            <THead>
              <tr>
                {columns.map((column) => (
                  <Th key={column.key} className={cn(column.hideOnMobile && "hidden md:table-cell")}>
                    {column.header}
                  </Th>
                ))}
              </tr>
            </THead>
            <TBody>
              {rows.length === 0 ? (
                <EmptyRow colSpan={columns.length} message={empty} />
              ) : (
                rows.map((row) => (
                  <Tr
                    key={row.id}
                    onClick={onRowClick ? () => onRowClick(row) : undefined}
                    className={onRowClick ? "cursor-pointer" : undefined}
                  >
                    {columns.map((column) => (
                      <Td
                        key={column.key}
                        className={cn(column.className, column.hideOnMobile && "hidden md:table-cell")}
                      >
                        {column.cell(row)}
                      </Td>
                    ))}
                  </Tr>
                ))
              )}
            </TBody>
          </Table>
        </TableWrap>
      </div>
      {footer ? (
        <div className="flex items-center justify-between border-t border-ink/8 px-4 py-3 text-[11.5px] text-muted">
          {footer}
        </div>
      ) : null}
    </div>
  );
}

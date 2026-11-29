import * as React from "react";
import { Card } from "@/components/ui/card";
import { EmptyRow, TBody, THead, Table, TableWrap, Td, Th, Tr } from "@/components/ui/table";
import { cn } from "@/lib/utils";

export type CollectionColumn<T> = {
  label: string;
  value: (row: T) => React.ReactNode;
  className?: string;
};

/**
 * Vue « Liste » d'une collection : un tableau compact, une ligne par
 * enregistrement, où l'on retrouve les mêmes champs que sur la carte pour
 * relire toutes les données d'un coup d'œil.
 */
export function CollectionTable<T>({
  rows,
  columns,
  getKey,
  empty,
  onOpen,
}: {
  rows: T[];
  columns: CollectionColumn<T>[];
  getKey: (row: T) => string;
  empty: string;
  onOpen?: (row: T) => void;
}) {
  return (
    <Card className="overflow-hidden p-0">
      <TableWrap>
        <Table>
          <THead>
            <tr>
              {columns.map((column) => (
                <Th key={column.label} className={column.className}>
                  {column.label}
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
                  key={getKey(row)}
                  onClick={onOpen ? () => onOpen(row) : undefined}
                  className={cn(onOpen && "cursor-pointer")}
                >
                  {columns.map((column) => (
                    <Td key={column.label} className={column.className}>
                      {column.value(row)}
                    </Td>
                  ))}
                </Tr>
              ))
            )}
          </TBody>
        </Table>
      </TableWrap>
    </Card>
  );
}

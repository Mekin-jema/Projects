"use client";

import { ChevronLeft, ChevronRight } from "lucide-react";
import { Button } from "./button";

export function PaginationBar({
  page,
  pageSize,
  total,
  onPage,
  previousLabel,
  nextLabel,
  label,
  rangeLabel,
}: Readonly<{
  page: number;
  pageSize: number;
  total: number;
  onPage: (page: number) => void;
  previousLabel: string;
  nextLabel: string;
  label: string;
  rangeLabel: string;
}>) {
  if (total === 0) return null;
  const pageCount = Math.ceil(total / pageSize);
  const start = page * pageSize + 1;
  const end = Math.min(total, (page + 1) * pageSize);

  return (
    <nav aria-label={label} className="ui-pagination">
      <span>{rangeLabel}</span>
      <div className="ui-pagination-actions">
        <Button
          aria-label={previousLabel}
          disabled={page === 0}
          onClick={() => onPage(Math.max(0, page - 1))}
          size="icon"
          variant="outline"
        >
          <ChevronLeft size={15} />
        </Button>
        <span className="ui-pagination-page">{page + 1} / {pageCount}</span>
        <Button
          aria-label={nextLabel}
          disabled={page >= pageCount - 1}
          onClick={() => onPage(Math.min(pageCount - 1, page + 1))}
          size="icon"
          variant="outline"
        >
          <ChevronRight size={15} />
        </Button>
      </div>
    </nav>
  );
}

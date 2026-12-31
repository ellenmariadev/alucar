import type { MouseEvent } from "react";
import {
  Pagination,
  PaginationContent,
  PaginationEllipsis,
  PaginationItem,
  PaginationLink,
  PaginationNext,
  PaginationPrevious,
} from "@/components/ui/pagination";
import { cn } from "@/lib/utils";

interface CatalogPaginationProps {
  currentPage: number;
  totalPages: number;
  onPageChange: (page: number) => void;
}

function getPaginationItems(currentPage: number, totalPages: number): Array<number | "ellipsis"> {
  const pages = [...new Set([1, totalPages, currentPage - 1, currentPage, currentPage + 1])]
    .filter((page) => page >= 1 && page <= totalPages)
    .sort((a, b) => a - b);

  return pages.flatMap((page, index) => {
    const previousPage = pages[index - 1];
    return previousPage && page - previousPage > 1 ? (["ellipsis", page] as const) : [page];
  });
}

export function CatalogPagination({
  currentPage,
  totalPages,
  onPageChange,
}: CatalogPaginationProps) {
  if (totalPages <= 1) {
    return null;
  }

  const paginationItems = getPaginationItems(currentPage, totalPages);

  function handlePageClick(event: MouseEvent<HTMLAnchorElement>, page: number): void {
    event.preventDefault();
    onPageChange(page);
  }

  return (
    <Pagination className="mt-10">
      <PaginationContent className="gap-1.5">
        <PaginationItem>
          <PaginationPrevious
            href="#catalog"
            aria-disabled={currentPage === 1}
            tabIndex={currentPage === 1 ? -1 : undefined}
            className="size-8 items-center justify-center gap-0 rounded-full border border-white-20 p-0 text-caption aria-disabled:cursor-not-allowed aria-disabled:opacity-50 sm:pl-0 [&_span]:hidden"
            onClick={(event) => {
              if (currentPage > 1) {
                handlePageClick(event, currentPage - 1);
              } else {
                event.preventDefault();
              }
            }}
          />
        </PaginationItem>

        {paginationItems.map((item, index) => (
          <PaginationItem key={item === "ellipsis" ? `ellipsis-${index}` : item}>
            {item === "ellipsis" ? (
              <PaginationEllipsis className="size-8 text-caption text-neutral" />
            ) : (
              <PaginationLink
                href="#catalog"
                isActive={item === currentPage}
                size="sm"
                className={cn(
                  "size-8 items-center justify-center rounded-full p-0 text-caption font-normal leading-none tabular-nums",
                  item === currentPage
                    ? "bg-primary text-primary-foreground hover:bg-primary-dark hover:text-primary-foreground"
                    : "border border-white-20",
                )}
                onClick={(event) => handlePageClick(event, item)}
              >
                {item}
              </PaginationLink>
            )}
          </PaginationItem>
        ))}

        <PaginationItem>
          <PaginationNext
            href="#catalog"
            aria-disabled={currentPage === totalPages}
            tabIndex={currentPage === totalPages ? -1 : undefined}
            className="size-8 items-center justify-center gap-0 rounded-full border border-white-20 p-0 text-caption aria-disabled:cursor-not-allowed aria-disabled:opacity-50 sm:pr-0 [&_span]:hidden"
            onClick={(event) => {
              if (currentPage < totalPages) {
                handlePageClick(event, currentPage + 1);
              } else {
                event.preventDefault();
              }
            }}
          />
        </PaginationItem>
      </PaginationContent>
    </Pagination>
  );
}

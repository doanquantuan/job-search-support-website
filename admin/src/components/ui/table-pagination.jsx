import { ChevronLeft, ChevronRight } from "lucide-react";
import { Button } from "./button";

export function TablePagination({ pagination, loading, onPageChange, children }) {
  const { page, totalPages } = pagination;
  if (totalPages <= 1) return null;

  return (
    <div className="p-3 border-t border-border/60 flex items-center justify-between">
      <span className="text-xs text-muted-foreground">{children}</span>
      <div className="flex items-center gap-1.5">
        <Button
          variant="outline"
          size="sm"
          aria-label="Trang trước"
          disabled={page <= 1 || loading}
          onClick={() => onPageChange(-1)}
          className="h-7 w-7 p-0"
        >
          <ChevronLeft className="h-3.5 w-3.5" />
        </Button>
        <Button
          variant="outline"
          size="sm"
          aria-label="Trang tiếp theo"
          disabled={page >= totalPages || loading}
          onClick={() => onPageChange(1)}
          className="h-7 w-7 p-0"
        >
          <ChevronRight className="h-3.5 w-3.5" />
        </Button>
      </div>
    </div>
  );
}

import { useState, useCallback } from "react";

export function usePagination({ initialPage = 1, initialPerPage = 10, totalItems = 0 } = {}) {
  const [page, setPage] = useState(initialPage);
  const [perPage, setPerPage] = useState(initialPerPage);

  const totalPages = Math.max(1, Math.ceil(totalItems / perPage));
  const hasNext = page < totalPages;
  const hasPrev = page > 1;

  const goToPage = useCallback(
    (newPage) => {
      const p = Math.max(1, Math.min(newPage, totalPages));
      setPage(p);
    },
    [totalPages],
  );

  const nextPage = useCallback(() => {
    if (hasNext) setPage((p) => p + 1);
  }, [hasNext]);

  const prevPage = useCallback(() => {
    if (hasPrev) setPage((p) => p - 1);
  }, [hasPrev]);

  const firstPage = useCallback(() => setPage(1), []);

  const lastPage = useCallback(() => setPage(totalPages), [totalPages]);

  const changePerPage = useCallback((newPerPage) => {
    setPerPage(newPerPage);
    setPage(1);
  }, []);

  const offset = (page - 1) * perPage;

  return {
    page,
    perPage,
    totalPages,
    totalItems,
    hasNext,
    hasPrev,
    offset,
    goToPage,
    nextPage,
    prevPage,
    firstPage,
    lastPage,
    changePerPage,
    setPage,
    setPerPage,
  };
}

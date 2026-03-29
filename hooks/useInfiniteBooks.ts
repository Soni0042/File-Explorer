import { useInfiniteQuery } from '@tanstack/react-query';
import { fetchBooks, ITEMS_PER_PAGE } from '@/lib/openLibrary';

export function useInfiniteBooks(query: string) {
  return useInfiniteQuery({
    queryKey: ['books', query],
    queryFn: ({ pageParam }) => fetchBooks(query, pageParam as number),
    getNextPageParam: (lastPage, allPages) => {
      const totalLoaded = allPages.reduce((sum, p) => sum + p.docs.length, 0);
      if (totalLoaded >= lastPage.numFound) return undefined;
      return allPages.length + 1;
    },
    initialPageParam: 1,
    enabled: query.trim().length > 0,
    staleTime: 1000 * 60 * 5,
    placeholderData: (prev) => prev,
    retry: 2,
  });
}

export function useAllBooks(data: ReturnType<typeof useInfiniteBooks>['data']) {
  return data?.pages.flatMap((p) => p.docs) ?? [];
}

export function useTotalCount(data: ReturnType<typeof useInfiniteBooks>['data']): number {
  return data?.pages[0]?.numFound ?? 0;
}

export function useLoadedCount(data: ReturnType<typeof useInfiniteBooks>['data']): number {
  return data?.pages.reduce((sum, p) => sum + p.docs.length, 0) ?? 0;
}

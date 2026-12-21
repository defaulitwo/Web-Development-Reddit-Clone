import { useEffect, useRef } from "react";

export function useInfiniteScroll({ hasMore, loading, onLoadMore }) {
    const sentinelRef = useRef(null);

    useEffect(() => {
        const node = sentinelRef.current;
        if (!node || !hasMore || loading) return undefined;

        const observer = new IntersectionObserver(
            (entries) => {
                if (entries[0]?.isIntersecting) onLoadMore();
            },
            { rootMargin: "250px 0px" },
        );

        observer.observe(node);
        return () => observer.disconnect();
    }, [hasMore, loading, onLoadMore]);

    return sentinelRef;
}
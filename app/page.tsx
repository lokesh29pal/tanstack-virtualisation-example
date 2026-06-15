"use client";
import { useInfiniteQuery } from "@tanstack/react-query";
import { useEffect, useRef } from "react";
import { useVirtualizer } from '@tanstack/react-virtual';
export default function Home() {

  // fn to fetch the data
  const fetchPokemon = async ({ pageParam = 0 }) => {
    const response = await fetch(
      `https://pokeapi.co/api/v2/pokemon?limit=20&offset=${pageParam}`
    );

    if (!response.ok) throw new Error('Failed to fetch');

    const data = await response.json();

    return {
      results: data.results,
      nextOffset: pageParam + 20,
      hasMore: data.results.length === 20,
      totalFetched: pageParam + data.results.length
    };
  };


  // Reference to the scrollable div
  const scrollRef = useRef(null);

  // Infinite query setup
  const {
    data,
    fetchNextPage,
    hasNextPage,
    isFetchingNextPage,
    status,
    error
  } = useInfiniteQuery({
    queryKey: ['pokemon'],
    queryFn: fetchPokemon,
    initialPageParam: 0,
    getNextPageParam: (lastPage) => {
      return lastPage.hasMore ? lastPage.nextOffset : undefined;
    },

  });

  // Flatten all pages into a single array of items
  const allPokemon = data?.pages.flatMap(page => page.results) ?? [];

  // Calculate total count (approximate - we use what we've loaded)
  const totalItems = allPokemon.length;

  // Setup virtualizer
  const virtualizer = useVirtualizer({
    count: totalItems,
    getScrollElement: () => scrollRef.current,
    estimateSize: () => 60, // Each row is approximately 60px tall
    overscan: 5, // Render 5 extra items above/below viewport for smooth scrolling
  });

  // Load more when we scroll near the end
  useEffect(() => {
    const lastItemIndex = virtualizer.getVirtualItems().at(-1)?.index;

    if (
      lastItemIndex !== undefined &&
      lastItemIndex >= totalItems - 3 && // Within 3 items of the end
      hasNextPage &&
      !isFetchingNextPage
    ) {
      fetchNextPage();
    }
  }, [
    virtualizer.getVirtualItems(),
    totalItems,
    hasNextPage,
    isFetchingNextPage,
    fetchNextPage
  ]);

  // Handle loading/error states
  if (status === 'pending') {
    return <div className="loading">Loading initial pokemon...</div>;
  }

  if (status === 'error') {
    return <div className="error">Error: {error.message}</div>;
  }
  console.log('all pockemon', allPokemon);
  console.log('virtualiser', virtualizer.getVirtualItems());
  return (
    <div className="app ">
      <h1>Pokemon List (Virtualized + Infinite Scroll)</h1>
      <p>Total loaded: {totalItems} pokemon</p>

      {/* Scrollable container */}
      <div
        ref={scrollRef}
        style={{
          height: '500px',
          width: '70%',
          overflowY: 'auto',
          border: '1px solid #ccc',
          borderRadius: '8px',
          position: 'relative'
        }}
      >
        {/* Spacer div that creates the scrollbar size */}
        <div
          style={{
            height: `${virtualizer.getTotalSize()}px`,
            width: '100%',
            position: 'relative'
          }}
        >
          {/* Render only visible items */}
          {virtualizer.getVirtualItems().map((virtualRow) => {
            const pokemon = allPokemon[virtualRow.index];

            return (
              <div
                key={virtualRow.key}
                style={{
                  position: 'absolute',
                  top: 0,
                  left: 0,
                  width: '100%',
                  height: `${virtualRow.size}px`,
                  transform: `translateY(${virtualRow.start}px)`,
                  padding: '10px',
                  borderBottom: '1px solid #eee',
                  backgroundColor: virtualRow.index % 2 === 0 ? '#f9f9f9' : 'white',
                  display: 'flex',
                  alignItems: 'center'
                }}
              >
                <span style={{ fontWeight: 'bold', width: '60px' }}>
                  #{virtualRow.index + 1}
                </span>
                <span style={{ textTransform: 'capitalize' }}>
                  {pokemon.name}
                </span>
              </div>
            );
          })}
        </div>

        {/* Loading indicator at bottom */}
        {isFetchingNextPage && (
          <div style={{
            padding: '20px',
            textAlign: 'center',
            color: '#666'
          }}>
            Loading more pokemon...
          </div>
        )}

        {!hasNextPage && totalItems > 0 && (
          <div style={{
            padding: '20px',
            textAlign: 'center',
            color: '#999'
          }}>
            You have caught them all! (for now)
          </div>
        )}
      </div>
    </div>
  );
}


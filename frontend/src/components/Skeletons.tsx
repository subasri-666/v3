import React from 'react';

export const ProductCardSkeleton: React.FC = () => (
  <div className="flex flex-col gap-3">
    <div className="aspect-[3/4] w-full skeleton" />
    <div className="h-3 w-20 skeleton" />
    <div className="h-4 w-3/4 skeleton" />
    <div className="h-4 w-1/3 skeleton" />
  </div>
);

export const ProductGridSkeleton: React.FC<{ count?: number }> = ({ count = 4 }) => (
  <div className="grid grid-cols-2 lg:grid-cols-4 gap-5 sm:gap-7">
    {Array.from({ length: count }).map((_, i) => (
      <ProductCardSkeleton key={i} />
    ))}
  </div>
);

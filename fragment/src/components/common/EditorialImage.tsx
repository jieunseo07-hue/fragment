import React, { useEffect, useRef, useState } from 'react';

interface EditorialImageProps {
  src?: string;
  alt: string;
  issueNumber?: string;
  fallbackTitle?: string;
  className?: string;
}

export const EditorialImage: React.FC<EditorialImageProps> = ({
  src,
  alt,
  issueNumber,
  fallbackTitle,
  className = '',
}) => {
  const [hasError, setHasError] = useState(false);
  const [isLoaded, setIsLoaded] = useState(false);
  const imgRef = useRef<HTMLImageElement>(null);

  useEffect(() => {
    setHasError(false);
    if (imgRef.current && imgRef.current.complete && imgRef.current.naturalWidth > 0) {
      setIsLoaded(true);
    } else {
      setIsLoaded(false);
    }
  }, [src]);

  if (!src || hasError) {
    return (
      <div
        className={`flex flex-col justify-between p-6 bg-[#ECE8DF] dark:bg-[#242424] text-[#242424] dark:text-[#F5F3EE] border border-[#E3DFD6] dark:border-[#333333] ${className}`}
      >
        <div className="flex items-center justify-between text-[10px] font-mono-index tracking-widest text-[#7A756D] dark:text-[#A5A5A5]">
          <span>{issueNumber || 'FRAGMENT'}</span>
          <span>TEXT PLATE</span>
        </div>
        <div className="my-auto py-5">
          <p className="font-editorial italic text-2xl md:text-3xl leading-snug text-[#242424] dark:text-[#F5F3EE] line-clamp-3">
            {fallbackTitle || alt}
          </p>
        </div>
        <div className="border-t border-[#D6D0C4] dark:border-[#333333] pt-2.5 text-[11px] font-editorial italic text-[#7A756D] dark:text-[#A5A5A5]">
          Collect the little things.
        </div>
      </div>
    );
  }

  return (
    <img
      ref={imgRef}
      src={src}
      alt={alt}
      loading="lazy"
      decoding="async"
      referrerPolicy="no-referrer"
      onLoad={() => setIsLoaded(true)}
      onError={() => setHasError(true)}
      className={`object-cover transition-[opacity,transform] duration-500 ease-[cubic-bezier(0.16,1,0.3,1)] ${
        isLoaded ? 'opacity-100' : 'opacity-0'
      } ${className}`}
    />
  );
};

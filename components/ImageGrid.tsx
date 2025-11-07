
import React from 'react';
import { ASPECT_RATIOS } from '../constants';
import { DownloadIcon } from './icons/DownloadIcon';
import { RegenerateIcon } from './icons/RegenerateIcon';
import { EditIcon } from './icons/EditIcon';

interface ImageGridProps {
  images: (string | null)[];
  isLoading: boolean;
  numImagesToLoad: number;
  aspectRatio: string;
  onDownload: (imageUrl: string, index: number) => void;
  onRegenerate: (index: number) => void;
  onEdit: (index: number) => void;
}

const SkeletonLoader: React.FC<{className?: string}> = ({ className }) => (
    <div className={`bg-gray-200 rounded-lg animate-pulse ${className}`}></div>
);

export const ImageGrid: React.FC<ImageGridProps> = ({ images, isLoading, numImagesToLoad, aspectRatio, onDownload, onRegenerate, onEdit }) => {
    const ratio = ASPECT_RATIOS.find(r => r.value === aspectRatio);
    const aspectRatioClass = ratio?.className || 'aspect-square';

    if (isLoading) {
        return (
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                {Array.from({ length: numImagesToLoad }).map((_, index) => (
                    <SkeletonLoader key={index} className={aspectRatioClass} />
                ))}
            </div>
        );
    }

    if (images.length === 0) {
        return (
            <div className="flex-grow w-full flex items-center justify-center bg-gray-50 rounded-lg">
                <p className="text-gray-500">Your generated images will appear here.</p>
            </div>
        );
    }
  
    return (
        <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            {images.map((imageSrc, index) => (
                <div key={index} className={`bg-gray-100 rounded-lg overflow-hidden shadow-sm group relative ${aspectRatioClass}`}>
                    {imageSrc === null ? (
                         <SkeletonLoader className="w-full h-full" />
                    ) : (
                        <>
                            <img
                                src={imageSrc}
                                alt={`Generated model ${index + 1}`}
                                className="w-full h-full object-cover"
                            />
                            <div className="absolute inset-0 bg-black bg-opacity-0 group-hover:bg-opacity-50 transition-all duration-300 flex items-center justify-center gap-4 opacity-0 group-hover:opacity-100">
                                <button onClick={() => onDownload(imageSrc, index)} title="Download Image" className="p-3 bg-white/80 rounded-full text-gray-800 hover:bg-white hover:scale-110 transition-transform">
                                    <DownloadIcon className="w-6 h-6" />
                                </button>
                                <button onClick={() => onRegenerate(index)} title="Regenerate Image" className="p-3 bg-white/80 rounded-full text-gray-800 hover:bg-white hover:scale-110 transition-transform">
                                    <RegenerateIcon className="w-6 h-6" />
                                </button>
                                <button onClick={() => onEdit(index)} title="Edit Image" className="p-3 bg-white/80 rounded-full text-gray-800 hover:bg-white hover:scale-110 transition-transform">
                                    <EditIcon className="w-6 h-6" />
                                </button>
                            </div>
                        </>
                    )}
                </div>
            ))}
        </div>
    );
};

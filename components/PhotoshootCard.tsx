


import React from 'react';
import { Photoshoot } from '../types';
import { ImageGrid } from './ImageGrid';
import { ErrorMessage } from './ErrorMessage';
import { ZipIcon } from './icons/ZipIcon';
import { TrashIcon } from './icons/TrashIcon';
import { ProductInsightsCard } from './StyleAdvisorCard';
import { ShotDirectorCard } from './PoseDirectorCard';
import { PlusIcon } from './icons/PlusIcon';
import { IMAGE_COUNTS } from '../constants';
import { ChevronDownIcon } from './icons/ChevronDownIcon';
import { RegenerateIcon } from './icons/RegenerateIcon';

interface PhotoshootCardProps {
  photoshoot: Photoshoot;
  onRegenerate: (photoshootId: number, imageIndex: number) => void;
  onDownloadImage: (imageUrl: string, index: number) => void;
  onBulkDownload: (photoshootId: number) => void;
  onDelete: (photoshootId: number) => void;
  onEdit: (photoshootId: number, imageIndex: number, imageUrl: string) => void;
  onGenerateMore: (photoshootId: number) => void;
}

export const PhotoshootCard: React.FC<PhotoshootCardProps> = ({ 
    photoshoot, 
    onRegenerate, 
    onDownloadImage, 
    onBulkDownload,
    onDelete,
    onEdit,
    onGenerateMore,
}) => {
  const { id, options, referenceImageUrls, generatedImages, status, error, isBulkDownloading, isGeneratingMore, model, productInsights, shotSuggestions } = photoshoot;

  const completedImagesCount = generatedImages.filter(img => img !== null).length;
  const totalSlots = generatedImages.length;
  
  const showGenerateMore = status === 'completed' && completedImagesCount < 8;
  
  const isGeneratingAnything = status === 'generating' || isGeneratingMore;

  const isLoadingGrid = status === 'generating' && completedImagesCount === 0;
  const numToLoad = totalSlots;
  
  const showAiCards = status !== 'completed' || productInsights || (options.useShotDirector && shotSuggestions);

  return (
    <div className="bg-white/80 backdrop-blur-sm p-6 rounded-2xl shadow-lg border border-gray-200 w-full flex flex-col">
        <div className="flex justify-between items-start mb-4 gap-4">
             <div className="flex items-start gap-4 min-w-0">
                <div className="relative w-16 h-16 flex-shrink-0">
                  {referenceImageUrls.length > 0 &&
                    <img src={referenceImageUrls[0]} alt="Reference design" className="w-full h-full object-contain rounded-md bg-gray-100 p-1 border" />
                  }
                  {referenceImageUrls.length > 1 && (
                     <span className="absolute -bottom-1 -right-1 bg-gray-700 text-white text-[10px] font-bold px-1.5 py-0.5 rounded-full ring-2 ring-white/80">
                       +{referenceImageUrls.length - 1}
                     </span>
                  )}
                </div>
                <div className="min-w-0">
                    <h3 className="text-lg font-semibold text-gray-800 truncate" title={options.referenceImageFiles[0]?.name}>
                        {options.referenceImageFiles[0]?.name || 'Image Set'}
                    </h3>
                    <div className="flex items-center gap-4 text-sm text-gray-500 mt-1">
                        <span>{`${completedImagesCount}/${totalSlots} images • ${options.aspectRatio}`}</span>
                        {model && (
                            <div className="flex items-center gap-1.5 border-l pl-3">
                                <img src={model.previewImageUrl} alt={model.name} className="w-5 h-5 rounded-full object-cover"/>
                                <span>{model.name}</span>
                            </div>
                        )}
                    </div>
                </div>
            </div>
            <div className="flex items-center gap-2 flex-shrink-0">
                {showGenerateMore && (
                     <button 
                        onClick={() => onGenerateMore(id)} 
                        disabled={isGeneratingAnything}
                        className="flex items-center gap-2 px-3 py-2 text-sm font-medium text-gray-700 bg-gray-100 rounded-lg hover:bg-gray-200 transition-colors disabled:opacity-50 disabled:cursor-wait"
                    >
                        {isGeneratingMore ? 
                            <svg className="animate-spin h-5 w-5 text-gray-700" xmlns="http://www.w3.org/2000/svg" fill="none" viewBox="0 0 24 24"><circle className="opacity-25" cx="12" cy="12" r="10" stroke="currentColor" strokeWidth="4"></circle><path className="opacity-75" fill="currentColor" d="M4 12a8 8 0 018-8V0C5.373 0 0 5.373 0 12h4zm2 5.291A7.962 7.962 0 014 12H0c0 3.042 1.135 5.824 3 7.938l3-2.647z"></path></svg>
                            : <PlusIcon className="w-5 h-5" />
                        }
                        <span className="hidden sm:inline">{isGeneratingMore ? 'Generating...' : 'Generate 2 More'}</span>
                    </button>
                )}
                {status === 'completed' && (
                    <button 
                        onClick={() => onBulkDownload(id)} 
                        disabled={isBulkDownloading || isGeneratingAnything}
                        className="flex items-center gap-2 px-3 py-2 text-sm font-medium text-gray-700 bg-gray-100 rounded-lg hover:bg-gray-200 transition-colors disabled:opacity-50 disabled:cursor-wait"
                    >
                        {isBulkDownloading ? 
                            <svg className="animate-spin h-5 w-5 text-gray-700" xmlns="http://www.w3.org/2000/svg" fill="none" viewBox="0 0 24 24"><circle className="opacity-25" cx="12" cy="12" r="10" stroke="currentColor" strokeWidth="4"></circle><path className="opacity-75" fill="currentColor" d="M4 12a8 8 0 018-8V0C5.373 0 0 5.373 0 12h4zm2 5.291A7.962 7.962 0 014 12H0c0 3.042 1.135 5.824 3 7.938l3-2.647z"></path></svg>
                            : <ZipIcon className="w-5 h-5" />
                        }
                        <span className="hidden sm:inline">{isBulkDownloading ? 'Zipping...' : 'Download All'}</span>
                    </button>
                )}
                <button onClick={() => onDelete(id)} title="Delete Image Set" className="flex items-center gap-2 p-2 text-sm font-medium text-gray-700 bg-gray-100 rounded-lg hover:bg-gray-200 transition-colors">
                    <TrashIcon className="w-5 h-5" />
                </button>
            </div>
        </div>
        
        {status === 'error' && <ErrorMessage message={error || 'An unknown error occurred.'} />}

        <div className="space-y-6">
            {showAiCards && (
                <div className="grid grid-cols-1 gap-4">
                    {(status !== 'completed' || productInsights) && (
                        <ProductInsightsCard insights={productInsights} isLoading={isGeneratingAnything && !productInsights} />
                    )}
                    {(status !== 'completed' || (options.useShotDirector && shotSuggestions)) && (
                        <ShotDirectorCard shots={shotSuggestions} isLoading={isGeneratingAnything && !shotSuggestions} />
                    )}
                </div>
            )}
            
            <div>
                <ImageGrid 
                    images={generatedImages}
                    isLoading={isLoadingGrid}
                    numImagesToLoad={numToLoad}
                    aspectRatio={options.aspectRatio}
                    onDownload={onDownloadImage}
                    onRegenerate={(imageIndex) => onRegenerate(id, imageIndex)}
                    onEdit={(imageIndex) => onEdit(id, imageIndex, generatedImages[imageIndex]!)}
                />
            </div>
        </div>
    </div>
  );
};

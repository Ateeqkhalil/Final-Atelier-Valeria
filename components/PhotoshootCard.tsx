


import React, { useState } from 'react';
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
  onGenerateFullSet: (photoshootId: number, numImages: number) => void;
}

export const PhotoshootCard: React.FC<PhotoshootCardProps> = ({ 
    photoshoot, 
    onRegenerate, 
    onDownloadImage, 
    onBulkDownload,
    onDelete,
    onEdit,
    onGenerateMore,
    onGenerateFullSet,
}) => {
  const { id, options, referenceImageUrls, generatedImages, status, error, isBulkDownloading, isGeneratingMore, model, productInsights, shotSuggestions } = photoshoot;
  const [numImagesForSet, setNumImagesForSet] = useState(4);

  const completedImagesCount = generatedImages.filter(img => img !== null).length;
  const totalSlots = generatedImages.length;
  
  const showGenerateMore = status === 'completed' && completedImagesCount < 8;
  
  const isGeneratingAnything = status === 'generating' || status === 'generating_preview' || isGeneratingMore;

  const handleGenerateSetClick = () => {
    onGenerateFullSet(id, numImagesForSet);
  };
  
  const handleRegeneratePreview = () => {
    onRegenerate(id, 0);
  }

  const isLoadingGrid = status === 'generating_preview' || (status === 'generating' && completedImagesCount === 0);
  const imagesForGrid = status === 'preview' ? generatedImages.slice(0, 1) : generatedImages;
  const numToLoad = status === 'generating_preview' ? 1 : totalSlots;
  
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
                    images={imagesForGrid}
                    isLoading={isLoadingGrid}
                    numImagesToLoad={numToLoad}
                    aspectRatio={options.aspectRatio}
                    onDownload={onDownloadImage}
                    onRegenerate={(imageIndex) => onRegenerate(id, imageIndex)}
                    onEdit={(imageIndex) => onEdit(id, imageIndex, generatedImages[imageIndex]!)}
                />
            </div>
        </div>
         {status === 'preview' && (
             <div className="border-t-2 border-dashed border-gray-300 mt-6 pt-5">
                <div className="text-center mb-4">
                    <h4 className="text-md font-semibold text-gray-800">Step 2: Complete Your Photoshoot</h4>
                    <p className="text-sm text-gray-600">Like the preview? Choose the total images needed and generate the full set.</p>
                </div>
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-4 items-end">
                    <div className="relative">
                        <label htmlFor={`numImages-${id}`} className="block text-sm font-medium text-gray-700 mb-2 text-left">
                          Total number of images
                        </label>
                        <select
                            id={`numImages-${id}`}
                            value={numImagesForSet}
                            onChange={(e) => setNumImagesForSet(Number(e.target.value))}
                            className="appearance-none w-full pl-4 pr-10 py-3 bg-gray-50 hover:bg-gray-100 text-gray-900 border border-gray-300 focus:outline-none focus:ring-2 focus:ring-offset-2 focus:ring-gray-500 sm:text-sm rounded-xl transition-colors duration-200 cursor-pointer"
                        >
                            {IMAGE_COUNTS.map(count => <option key={count} value={count}>{count}</option>)}
                        </select>
                         <div className="pointer-events-none absolute bottom-3 right-0 flex items-center pr-4">
                            <ChevronDownIcon className="h-5 w-5 text-gray-400" />
                        </div>
                    </div>
                    <div className="flex flex-col-reverse sm:flex-row gap-3">
                        <button onClick={handleRegeneratePreview} className="w-full flex items-center justify-center gap-2 px-3 py-3 text-sm font-medium text-gray-700 bg-gray-200/80 rounded-lg hover:bg-gray-300/80 transition-colors">
                           <RegenerateIcon className="w-5 h-5"/>
                           Regenerate Preview
                        </button>
                        <button onClick={handleGenerateSetClick} className="w-full bg-gray-800 text-white font-bold py-3 px-4 rounded-xl shadow-md hover:bg-gray-700 transition-colors">
                           Generate Full Set
                        </button>
                    </div>
                </div>
             </div>
         )}
    </div>
  );
};
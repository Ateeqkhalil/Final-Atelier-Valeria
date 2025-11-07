
import React, { useState, useRef, useEffect } from 'react';
import { Modal } from './Modal';
import { ErrorMessage } from '../ErrorMessage';
import { SparklesIcon } from '../icons/SparklesIcon';

interface AccessorizeModalProps {
  isOpen: boolean;
  onClose: () => void;
  imageToEditUrl: string;
  onApply: (prompt: string) => Promise<void>;
  onApplyCrop: (croppedDataUrl: string) => Promise<void>;
  onUndo: () => void;
  canUndo: boolean;
}

const suggestions = [
  "Add a delicate gold necklace",
  "Add classic black sunglasses",
  "Place a brown leather tote bag in her hand",
  "Change the shoes to white sneakers",
];

type Crop = { x: number; y: number; width: number; height: number; };
type DragState = { startX: number; startY: number; startCrop: Crop; handle: string | null; };

export const AccessorizeModal: React.FC<AccessorizeModalProps> = ({ isOpen, onClose, imageToEditUrl, onApply, onApplyCrop, onUndo, canUndo }) => {
  const [activeTab, setActiveTab] = useState<'ai' | 'crop'>('ai');
  const [prompt, setPrompt] = useState('');
  const [isApplying, setIsApplying] = useState(false);
  const [error, setError] = useState<string | null>(null);

  // Cropper state
  const imageRef = useRef<HTMLImageElement>(null);
  const containerRef = useRef<HTMLDivElement>(null);
  const [crop, setCrop] = useState<Crop>({ x: 0, y: 0, width: 0, height: 0 });
  const [dragState, setDragState] = useState<DragState | null>(null);

  const resetState = () => {
    setActiveTab('ai');
    setPrompt('');
    setError(null);
    setIsApplying(false);
    setCrop({ x: 0, y: 0, width: 0, height: 0 });
    setDragState(null);
  };

  const handleClose = () => {
    resetState();
    onClose();
  };
  
  const initCrop = () => {
    if (imageRef.current) {
        const image = imageRef.current;
        
        const setInitialCropState = () => {
            const { naturalWidth, naturalHeight } = image;
            const { width: displayWidth, height: displayHeight } = image.getBoundingClientRect();
            
            if (!displayWidth || !displayHeight || !naturalWidth || !naturalHeight) return;

            const naturalAspectRatio = naturalWidth / naturalHeight;
            const displayAspectRatio = displayWidth / displayHeight;

            let renderedWidth, renderedHeight, offsetX, offsetY;

            if (naturalAspectRatio > displayAspectRatio) {
                // Image is wider than container, letterboxed top/bottom
                renderedHeight = displayWidth / naturalAspectRatio;
                renderedWidth = displayWidth;
                offsetY = (displayHeight - renderedHeight) / 2;
                offsetX = 0;
            } else {
                // Image is taller than container, letterboxed left/right
                renderedWidth = displayHeight * naturalAspectRatio;
                renderedHeight = displayHeight;
                offsetX = (displayWidth - renderedWidth) / 2;
                offsetY = 0;
            }

            setCrop({
                x: offsetX + renderedWidth * 0.1,
                y: offsetY + renderedHeight * 0.1,
                width: renderedWidth * 0.8,
                height: renderedHeight * 0.8,
            });
        };
        
        if (image.complete && image.naturalWidth > 0) {
            setInitialCropState();
        } else {
            image.onload = setInitialCropState;
        }
    }
  };

  useEffect(() => {
    if (isOpen && activeTab === 'crop') {
        // A small delay ensures the browser has calculated the image's display dimensions
        const timer = setTimeout(() => initCrop(), 50);
        return () => clearTimeout(timer);
    }
  }, [isOpen, activeTab, imageToEditUrl]);

  const handleAiApply = async () => {
    if (!prompt.trim()) {
      setError('Please enter an editing instruction.');
      return;
    }
    setError(null);
    setIsApplying(true);
    try {
      await onApply(prompt);
      handleClose();
    } catch (err) {
      setError(err instanceof Error ? err.message : 'An unexpected error occurred.');
      setIsApplying(false);
    }
  };

  const getCroppedImageDataUrl = (): string | undefined => {
    const image = imageRef.current;
    if (!image || !image.complete || image.naturalWidth === 0) {
      setError('Image not loaded yet.');
      return;
    }

    const { naturalWidth, naturalHeight } = image;
    const { width: displayWidth, height: displayHeight } = image.getBoundingClientRect();
    
    // Calculate the actual rendered dimensions and offsets of the image due to 'object-contain'
    const naturalAspectRatio = naturalWidth / naturalHeight;
    const displayAspectRatio = displayWidth / displayHeight;

    let renderedWidth = displayWidth;
    let renderedHeight = displayHeight;
    let offsetX = 0;
    let offsetY = 0;

    if (naturalAspectRatio > displayAspectRatio) {
      // Image is wider than its container, letterboxed top/bottom
      renderedHeight = displayWidth / naturalAspectRatio;
      offsetY = (displayHeight - renderedHeight) / 2;
    } else {
      // Image is taller than its container, letterboxed left/right
      renderedWidth = displayHeight * naturalAspectRatio;
      offsetX = (displayWidth - renderedWidth) / 2;
    }

    // `crop` is relative to the display box. Find the intersection of the crop box and the rendered image area.
    const intersectLeft = Math.max(crop.x, offsetX);
    const intersectTop = Math.max(crop.y, offsetY);
    const intersectRight = Math.min(crop.x + crop.width, offsetX + renderedWidth);
    const intersectBottom = Math.min(crop.y + crop.height, offsetY + renderedHeight);

    if (intersectRight <= intersectLeft || intersectBottom <= intersectTop) {
        setError("Crop area is outside the image.");
        return;
    }

    // Convert intersection to be relative to the rendered image
    const finalCropX = intersectLeft - offsetX;
    const finalCropY = intersectTop - offsetY;
    const finalCropWidth = intersectRight - intersectLeft;
    const finalCropHeight = intersectBottom - intersectTop;

    // Scale these coordinates to the natural image size
    const scaleX = naturalWidth / renderedWidth;
    const scaleY = naturalHeight / renderedHeight;

    const sourceX = finalCropX * scaleX;
    const sourceY = finalCropY * scaleY;
    const sourceWidth = finalCropWidth * scaleX;
    const sourceHeight = finalCropHeight * scaleY;

    // Draw to canvas
    const canvas = document.createElement('canvas');
    canvas.width = sourceWidth;
    canvas.height = sourceHeight;
    const ctx = canvas.getContext('2d');

    if (!ctx) {
      setError('Could not get canvas context.');
      return;
    }

    ctx.drawImage(
      image,
      sourceX,
      sourceY,
      sourceWidth,
      sourceHeight,
      0,
      0,
      sourceWidth,
      sourceHeight
    );

    return canvas.toDataURL('image/png');
  };

  const handleCropApply = async () => {
    setIsApplying(true);
    setError(null);
    try {
      const croppedImageUrl = getCroppedImageDataUrl();
      if (croppedImageUrl) {
        await onApplyCrop(croppedImageUrl);
        handleClose();
      }
    } catch(err) {
      setError(err instanceof Error ? err.message : 'Failed to apply crop.');
      setIsApplying(false);
    }
  };
  
  const handleUndo = () => {
    if (isApplying) return;
    onUndo();
  };

  const handleCropMouseDown = (e: React.MouseEvent<HTMLDivElement>, handle: string | null = 'move') => {
    e.preventDefault();
    e.stopPropagation();
    if (!containerRef.current) return;
    const rect = containerRef.current.getBoundingClientRect();
    const startX = e.clientX - rect.left;
    const startY = e.clientY - rect.top;
    setDragState({ startX, startY, startCrop: crop, handle });
  };
  
  const handleMouseMove = (e: MouseEvent) => {
    if (!dragState || !containerRef.current) return;
    e.preventDefault();
    e.stopPropagation();
    const rect = containerRef.current.getBoundingClientRect();
    const currentX = e.clientX - rect.left;
    const currentY = e.clientY - rect.top;
    const deltaX = currentX - dragState.startX;
    const deltaY = currentY - dragState.startY;

    let newCrop = { ...dragState.startCrop };

    switch (dragState.handle) {
      case 'move':
        newCrop.x = Math.max(0, Math.min(dragState.startCrop.x + deltaX, rect.width - newCrop.width));
        newCrop.y = Math.max(0, Math.min(dragState.startCrop.y + deltaY, rect.height - newCrop.height));
        break;
      case 'se':
        newCrop.width = Math.max(20, Math.min(dragState.startCrop.width + deltaX, rect.width - newCrop.x));
        newCrop.height = Math.max(20, Math.min(dragState.startCrop.height + deltaY, rect.height - newCrop.y));
        break;
      case 'sw':
        newCrop.width = Math.max(20, dragState.startCrop.width - deltaX);
        newCrop.x = Math.max(0, dragState.startCrop.x + deltaX);
        newCrop.height = Math.max(20, Math.min(dragState.startCrop.height + deltaY, rect.height - newCrop.y));
        break;
      case 'ne':
        newCrop.width = Math.max(20, Math.min(dragState.startCrop.width + deltaX, rect.width - newCrop.x));
        newCrop.height = Math.max(20, dragState.startCrop.height - deltaY);
        newCrop.y = Math.max(0, dragState.startCrop.y + deltaY);
        break;
      case 'nw':
        newCrop.width = Math.max(20, dragState.startCrop.width - deltaX);
        newCrop.x = Math.max(0, dragState.startCrop.x + deltaX);
        newCrop.height = Math.max(20, dragState.startCrop.height - deltaY);
        newCrop.y = Math.max(0, dragState.startCrop.y + deltaY);
        break;
    }
    setCrop(newCrop);
  };
  
  const handleMouseUp = () => {
    setDragState(null);
  };

  useEffect(() => {
    if (dragState) {
      document.addEventListener('mousemove', handleMouseMove);
      document.addEventListener('mouseup', handleMouseUp);
    }
    return () => {
      document.removeEventListener('mousemove', handleMouseMove);
      document.removeEventListener('mouseup', handleMouseUp);
    };
  }, [dragState]);

  return (
    <Modal isOpen={isOpen} onClose={handleClose} title="Accessorize & Edit Image">
       <div className="flex border-b border-gray-200 mb-6">
          <button
              onClick={() => setActiveTab('ai')}
              className={`-mb-px px-4 py-3 text-sm font-semibold transition-colors ${activeTab === 'ai' ? 'border-b-2 border-gray-800 text-gray-800' : 'text-gray-500 hover:text-gray-700 border-b-2 border-transparent'}`}
          >
              AI Edit
          </button>
          <button
              onClick={() => setActiveTab('crop')}
              className={`-mb-px px-4 py-3 text-sm font-semibold transition-colors ${activeTab === 'crop' ? 'border-b-2 border-gray-800 text-gray-800' : 'text-gray-500 hover:text-gray-700 border-b-2 border-transparent'}`}
          >
              Crop
          </button>
      </div>
      
      {activeTab === 'ai' && (
        <div className="space-y-6">
            <div className="w-full aspect-[9/16] bg-gray-100 rounded-lg overflow-hidden mx-auto max-w-sm border">
                <img src={imageToEditUrl} alt="Image to edit" className="w-full h-full object-cover" />
            </div>
            
            <div>
                <label htmlFor="editPrompt" className="block text-sm font-medium text-gray-700 mb-2">
                Editing Instruction
                </label>
                <textarea
                id="editPrompt"
                rows={2}
                value={prompt}
                onChange={(e) => setPrompt(e.target.value)}
                className="w-full pl-4 pr-4 py-3 bg-gray-50 text-gray-900 border border-gray-300 focus:outline-none focus:ring-2 focus:ring-offset-2 focus:ring-gray-500 sm:text-sm rounded-xl"
                placeholder="e.g., 'Add a delicate gold necklace'"
                />
                <div className="flex flex-wrap gap-2 mt-2">
                {suggestions.map(suggestion => (
                    <button
                        key={suggestion}
                        onClick={() => setPrompt(suggestion)}
                        className="px-3 py-1.5 text-xs font-medium text-gray-700 bg-gray-200/80 rounded-lg hover:bg-gray-300/80 transition-colors"
                    >
                        {suggestion}
                    </button>
                ))}
            </div>
            </div>

            {error && <ErrorMessage message={error} />}

            <div className="pt-2">
              <div className="flex flex-col-reverse sm:flex-row gap-3">
                  <button
                    onClick={handleAiApply}
                    disabled={isApplying || !prompt}
                    className="w-full flex items-center justify-center bg-gray-800 text-white font-bold py-3 px-6 rounded-xl shadow-md hover:bg-gray-700 disabled:bg-gray-400 disabled:cursor-wait transition-colors"
                  >
                    {isApplying ? (
                      <>
                        <svg className="animate-spin -ml-1 mr-3 h-5 w-5 text-white" xmlns="http://www.w3.org/2000/svg" fill="none" viewBox="0 0 24 24">
                          <circle className="opacity-25" cx="12" cy="12" r="10" stroke="currentColor" strokeWidth="4"></circle>
                          <path className="opacity-75" fill="currentColor" d="M4 12a8 8 0 018-8V0C5.373 0 0 5.373 0 12h4zm2 5.291A7.962 7.962 0 014 12H0c0 3.042 1.135 5.824 3 7.938l3-2.647z"></path>
                        </svg>
                        Applying...
                      </>
                    ) : (
                        <>
                            <SparklesIcon className="w-5 h-5 -ml-1 mr-2" />
                            Apply AI Edit
                        </>
                    )}
                  </button>
                  {canUndo && (
                    <button
                      onClick={handleUndo}
                      disabled={isApplying}
                      className="w-full sm:w-auto px-6 py-3 bg-gray-200/80 text-gray-700 font-semibold rounded-xl hover:bg-gray-300/80 disabled:opacity-50 transition-colors"
                    >
                      Undo
                    </button>
                  )}
                </div>
            </div>
        </div>
      )}
      
      {activeTab === 'crop' && (
        <div className="space-y-6">
           <div ref={containerRef} className="relative w-full aspect-[9/16] bg-gray-100 rounded-lg overflow-hidden mx-auto max-w-sm border select-none">
              <img ref={imageRef} src={imageToEditUrl} alt="Image to crop" className="w-full h-full object-contain" />
              {crop.width > 0 && (
                <div 
                  onMouseDown={(e) => handleCropMouseDown(e)}
                  className="absolute cursor-move"
                  style={{
                    left: crop.x,
                    top: crop.y,
                    width: crop.width,
                    height: crop.height,
                    boxShadow: '0 0 0 9999px rgba(0,0,0,0.6)',
                  }}
                >
                   <div className="w-full h-full border-2 border-dashed border-white/80">
                     <div onMouseDown={(e) => handleCropMouseDown(e, 'nw')} className="absolute -top-1.5 -left-1.5 w-3 h-3 bg-white rounded-full cursor-nwse-resize"></div>
                     <div onMouseDown={(e) => handleCropMouseDown(e, 'ne')} className="absolute -top-1.5 -right-1.5 w-3 h-3 bg-white rounded-full cursor-nesw-resize"></div>
                     <div onMouseDown={(e) => handleCropMouseDown(e, 'sw')} className="absolute -bottom-1.5 -left-1.5 w-3 h-3 bg-white rounded-full cursor-nesw-resize"></div>
                     <div onMouseDown={(e) => handleCropMouseDown(e, 'se')} className="absolute -bottom-1.5 -right-1.5 w-3 h-3 bg-white rounded-full cursor-nwse-resize"></div>
                   </div>
                </div>
              )}
           </div>

           {error && <ErrorMessage message={error} />}
           
           <div className="pt-2">
              <div className="flex flex-col-reverse sm:flex-row gap-3">
                  <button
                    onClick={handleCropApply}
                    disabled={isApplying || crop.width === 0}
                    className="w-full flex items-center justify-center bg-gray-800 text-white font-bold py-3 px-6 rounded-xl shadow-md hover:bg-gray-700 disabled:bg-gray-400 disabled:cursor-wait transition-colors"
                  >
                    {isApplying ? (
                      <>
                        <svg className="animate-spin -ml-1 mr-3 h-5 w-5 text-white" xmlns="http://www.w3.org/2000/svg" fill="none" viewBox="0 0 24 24">
                          <circle className="opacity-25" cx="12" cy="12" r="10" stroke="currentColor" strokeWidth="4"></circle>
                          <path className="opacity-75" fill="currentColor" d="M4 12a8 8 0 018-8V0C5.373 0 0 5.373 0 12h4zm2 5.291A7.962 7.962 0 014 12H0c0 3.042 1.135 5.824 3 7.938l3-2.647z"></path>
                        </svg>
                        Applying...
                      </>
                    ) : (
                      'Apply Crop'
                    )}
                  </button>
                  {canUndo && (
                    <button
                      onClick={handleUndo}
                      disabled={isApplying}
                      className="w-full sm:w-auto px-6 py-3 bg-gray-200/80 text-gray-700 font-semibold rounded-xl hover:bg-gray-300/80 disabled:opacity-50 transition-colors"
                    >
                      Undo
                    </button>
                  )}
                </div>
            </div>

        </div>
      )}
    </Modal>
  );
};

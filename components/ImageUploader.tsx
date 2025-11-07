import React, { useRef } from 'react';
import { UploadIcon } from './icons/UploadIcon';
import { CloseIcon } from './icons/CloseIcon';

interface ImageUploaderProps {
  onFilesChange: (files: File[]) => void;
  imageUrls: string[];
  files: File[];
}

export const ImageUploader: React.FC<ImageUploaderProps> = ({ onFilesChange, imageUrls, files }) => {
  const fileInputRef = useRef<HTMLInputElement>(null);

  const handleFileChange = (event: React.ChangeEvent<HTMLInputElement>) => {
    const newFiles = event.target.files ? Array.from(event.target.files) : [];
    if (newFiles.length > 0) {
      // Avoid duplicates based on name and size
      // Fix: Explicitly type callback parameters to resolve type inference issue.
      const uniqueNewFiles = newFiles.filter((nf: File) => !files.some((f: File) => f.name === nf.name && f.size === nf.size));
      onFilesChange([...files, ...uniqueNewFiles]);
    }
    // Reset the input value to allow re-uploading the same file after removing it
    if (fileInputRef.current) {
        fileInputRef.current.value = "";
    }
  };

  const handleRemoveFile = (indexToRemove: number) => {
    const newFiles = files.filter((_, index) => index !== indexToRemove);
    onFilesChange(newFiles);
  };

  const handleClick = () => {
    fileInputRef.current?.click();
  };

  return (
    <div>
      <input
        type="file"
        ref={fileInputRef}
        onChange={handleFileChange}
        className="hidden"
        accept="image/png, image/jpeg, image/webp"
        multiple
      />
      
      {imageUrls.length > 0 && (
        <div className="grid grid-cols-3 gap-2 mb-2">
          {imageUrls.map((url, index) => (
            <div key={`${files[index]?.name}-${index}`} className="relative group aspect-square">
              <img src={url} alt={`Reference Preview ${index + 1}`} className="w-full h-full object-contain rounded-lg bg-gray-100 border" />
              <button 
                 onClick={(e) => { e.stopPropagation(); handleRemoveFile(index); }}
                 className="absolute top-1 right-1 bg-black/60 text-white rounded-full p-1 opacity-0 group-hover:opacity-100 transition-opacity focus:opacity-100"
                 aria-label="Remove image"
              >
                 <CloseIcon className="w-3 h-3" />
              </button>
            </div>
          ))}
        </div>
      )}

      <div
        onClick={handleClick}
        className="mt-1 flex flex-col justify-center items-center px-6 pt-5 pb-6 border-2 border-gray-300 border-dashed rounded-lg cursor-pointer hover:border-gray-400 transition-colors"
      >
        <UploadIcon className="mx-auto h-12 w-12 text-gray-400" />
        <div className="flex text-sm text-gray-600">
          <span className="relative bg-white rounded-md font-medium text-gray-800 hover:text-gray-600 focus-within:outline-none focus-within:ring-2 focus-within:ring-offset-2 focus-within:ring-indigo-500">
            {imageUrls.length > 0 ? 'Upload more' : 'Upload files'}
          </span>
          <p className="pl-1">or drag and drop</p>
        </div>
        <p className="text-xs text-gray-500">PNG, JPG, WEBP up to 10MB</p>
      </div>
    </div>
  );
};

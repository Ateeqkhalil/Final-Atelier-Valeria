
import React, { useState } from 'react';
import { Modal } from './Modal';
import { ErrorMessage } from '../ErrorMessage';
import { CustomModel, GeminiPart } from '../../types';
import { fileToDataUrl, fileToGeminiPart } from '../../services/geminiService';
import { ImageUploader } from '../ImageUploader';

interface CreateModelModalProps {
  isOpen: boolean;
  onClose: () => void;
  onSaveModel: (model: CustomModel) => void;
  generatePreview: (prompt: string) => Promise<{ imageUrl: string; imagePart: GeminiPart }>;
}

const promptSuggestions = [
  { 
    name: "Elegant Female Model",
    prompt: "A tall, slim model with a Mediterranean–Eastern European appearance, elegant figure, and defined facial features. She has long, dark brown hair styled in loose waves."
  },
  {
    name: "Modern Male Model",
    prompt: "A male model with a strong jawline, short-cropped dark hair, and a lightly tanned, athletic build. He has a confident and relaxed expression."
  }
];

export const CreateModelModal: React.FC<CreateModelModalProps> = ({ isOpen, onClose, onSaveModel, generatePreview }) => {
  const [creationMode, setCreationMode] = useState<'describe' | 'upload'>('describe');
  
  const [modelName, setModelName] = useState('');
  const [modelPrompt, setModelPrompt] = useState('');
  const [modelImageFile, setModelImageFile] = useState<File | null>(null);
  const [modelImageUrl, setModelImageUrl] = useState<string | null>(null);

  const [error, setError] = useState<string | null>(null);
  const [isSaving, setIsSaving] = useState(false);
  
  const resetState = () => {
      setCreationMode('describe');
      setModelName('');
      setModelPrompt('');
      setModelImageFile(null);
      setModelImageUrl(null);
      setError(null);
      setIsSaving(false);
  };

  const handleClose = () => {
    resetState();
    onClose();
  };

  const handleSuggestionClick = (name: string, prompt: string) => {
    setModelName(name);
    setModelPrompt(prompt);
  };
  
  const handleModelImageUpload = (files: File[]) => {
    const file = files[0];
    if (file) {
      setModelImageFile(file);
      if(modelImageUrl) {
        URL.revokeObjectURL(modelImageUrl);
      }
      setModelImageUrl(URL.createObjectURL(file));
      setError(null);
    }
  };

  const handleSave = async () => {
    if (!modelName.trim()) {
      setError('Model name is required.');
      return;
    }
    setError(null);
    setIsSaving(true);

    try {
      let newModel: CustomModel;

      if (creationMode === 'upload') {
        if (!modelImageFile) {
          setError('Please upload a model image.');
          setIsSaving(false);
          return;
        }
        const dataUrl = await fileToDataUrl(modelImageFile);
        const imagePart = await fileToGeminiPart(modelImageFile);
        newModel = {
          id: Date.now(),
          name: modelName,
          prompt: `Uploaded model: ${modelImageFile.name}`,
          previewImageUrl: dataUrl,
          previewImagePart: imagePart,
        };
      } else { // 'describe' mode
        if (!modelPrompt.trim()) {
          setError('Model description prompt is required.');
          setIsSaving(false);
          return;
        }
        const { imageUrl, imagePart } = await generatePreview(modelPrompt);
        newModel = {
          id: Date.now(),
          name: modelName,
          prompt: modelPrompt,
          previewImageUrl: imageUrl,
          previewImagePart: imagePart,
        };
      }
      
      onSaveModel(newModel);
      handleClose();

    } catch (err) {
      console.error(err);
      setError(err instanceof Error ? err.message : 'Failed to save model.');
    } finally {
      setIsSaving(false);
    }
  };

  const buttonText = creationMode === 'upload' 
    ? (isSaving ? 'Saving...' : 'Save Model')
    : (isSaving ? 'Generating Preview...' : 'Generate Preview & Save Model');

  return (
    <Modal isOpen={isOpen} onClose={handleClose} title="Create a New Model">
      <div className="flex border-b border-gray-200 mb-6">
          <button
              onClick={() => setCreationMode('describe')}
              className={`-mb-px px-4 py-3 text-sm font-semibold transition-colors ${creationMode === 'describe' ? 'border-b-2 border-gray-800 text-gray-800' : 'text-gray-500 hover:text-gray-700 border-b-2 border-transparent'}`}
          >
              Describe Model
          </button>
          <button
              onClick={() => setCreationMode('upload')}
              className={`-mb-px px-4 py-3 text-sm font-semibold transition-colors ${creationMode === 'upload' ? 'border-b-2 border-gray-800 text-gray-800' : 'text-gray-500 hover:text-gray-700 border-b-2 border-transparent'}`}
          >
              Upload Image
          </button>
      </div>

      <div className="space-y-6">
        {creationMode === 'describe' ? (
          <>
            <div>
              <label htmlFor="modelName" className="block text-sm font-medium text-gray-700 mb-1">
                Model Name
              </label>
              <input
                type="text"
                id="modelName"
                value={modelName}
                onChange={(e) => setModelName(e.target.value)}
                className="w-full pl-4 pr-4 py-3 bg-gray-50 text-gray-900 border border-gray-300 focus:outline-none focus:ring-2 focus:ring-offset-2 focus:ring-gray-500 sm:text-sm rounded-xl"
                placeholder="e.g., 'Valeria'"
              />
            </div>
            <div>
              <label htmlFor="modelPrompt" className="block text-sm font-medium text-gray-700 mb-1">
                Model Description Prompt
              </label>
              <textarea
                id="modelPrompt"
                rows={4}
                value={modelPrompt}
                onChange={(e) => setModelPrompt(e.target.value)}
                className="w-full pl-4 pr-4 py-3 bg-gray-50 text-gray-900 border border-gray-300 focus:outline-none focus:ring-2 focus:ring-offset-2 focus:ring-gray-500 sm:text-sm rounded-xl"
                placeholder="e.g., 'A model with blonde hair, blue eyes, and freckles...'"
              />
            </div>
            <div>
              <p className="text-sm font-medium text-gray-700 mb-2">Suggestions</p>
              <div className="flex gap-2">
                {promptSuggestions.map(s => (
                  <button 
                    key={s.name}
                    onClick={() => handleSuggestionClick(s.name, s.prompt)}
                    className="px-3 py-1.5 text-sm text-gray-700 bg-gray-200/80 rounded-lg hover:bg-gray-300/80 transition-colors"
                  >
                    {s.name}
                  </button>
                ))}
              </div>
            </div>
          </>
        ) : (
          <>
            <div>
              <label htmlFor="modelNameUpload" className="block text-sm font-medium text-gray-700 mb-1">
                Model Name
              </label>
              <input
                type="text"
                id="modelNameUpload"
                value={modelName}
                onChange={(e) => setModelName(e.target.value)}
                className="w-full pl-4 pr-4 py-3 bg-gray-50 text-gray-900 border border-gray-300 focus:outline-none focus:ring-2 focus:ring-offset-2 focus:ring-gray-500 sm:text-sm rounded-xl"
                placeholder="e.g., 'My Studio Model'"
              />
            </div>
            <div>
              <label className="block text-sm font-medium text-gray-700 mb-1">
                Model Image
              </label>
              {/* Fix: Correctly use ImageUploader for single file upload by providing the right props */}
              <ImageUploader 
                onFilesChange={handleModelImageUpload} 
                imageUrls={modelImageUrl ? [modelImageUrl] : []}
                files={modelImageFile ? [modelImageFile] : []}
              />
            </div>
          </>
        )}

        {error && <ErrorMessage message={error} />}

        <div className="pt-2">
          <button
            onClick={handleSave}
            disabled={isSaving}
            className="w-full flex items-center justify-center bg-gray-800 text-white font-bold py-3 px-6 rounded-xl shadow-md hover:bg-gray-700 disabled:bg-gray-400 disabled:cursor-wait transition-colors"
          >
            {isSaving && (
              <svg className="animate-spin -ml-1 mr-3 h-5 w-5 text-white" xmlns="http://www.w3.org/2000/svg" fill="none" viewBox="0 0 24 24">
                <circle className="opacity-25" cx="12" cy="12" r="10" stroke="currentColor" strokeWidth="4"></circle>
                <path className="opacity-75" fill="currentColor" d="M4 12a8 8 0 018-8V0C5.373 0 0 5.373 0 12h4zm2 5.291A7.962 7.962 0 014 12H0c0 3.042 1.135 5.824 3 7.938l3-2.647z"></path>
              </svg>
            )}
            {buttonText}
          </button>
        </div>
      </div>
    </Modal>
  );
};


import React, { useState, useCallback, useEffect } from 'react';
import { Header } from './components/Header';
import { ImageUploader } from './components/ImageUploader';
import { OptionsSelector } from './components/OptionsSelector';
import { ErrorMessage } from './components/ErrorMessage';
import { PhotoshootCard } from './components/PhotoshootCard';
import { generateProductImages, regenerateImage, fileToGeminiPart, generateModelPreview, dataUrlToGeminiPart, generateProductInsights, editImage, generateShotSuggestions, generateAmbianceSuggestions, CLOTHES_PROMPT_CONFIG } from './services/geminiService';
import { GenerationOptions, Photoshoot, CustomModel, GeminiPart } from './types';
import { IMAGE_COUNTS, ASPECT_RATIOS, AMBIANCE_PRESETS, LIGHTING_STYLES } from './constants';
import { RefreshIcon } from './components/icons/RefreshIcon';
import { UserIcon } from './components/icons/UserIcon';
import { SelectModelModal } from './components/modals/SelectModelModal';
import { CreateModelModal } from './components/modals/CreateModelModal';
import { AccessorizeModal } from './components/modals/AccessorizeModal';
import { CategorySelector } from './components/CategorySelector';
import { LoginScreen } from './components/LoginScreen';

declare const JSZip: any;

interface EditingImageState {
  photoshootId: number;
  index: number;
  url: string;
}

const clothesDefaultOptions = {
    numImages: 4,
    aspectRatio: '9:16',
    useModelFromDesign: false,
    ambiancePrompt: 'Pristine, pure white background and floor, with professional, bright, and even studio lighting. The lighting must create a clear, realistic reflection of the model and outfit on the white floor (white cyclorama style). The overall environment must feel clean, bright, and ultra-professional.',
    lightingStyle: 'bright_airy',
    useShotDirector: false,
    customShots: CLOTHES_PROMPT_CONFIG.steps.join('\n'),
};

const App: React.FC = () => {
  const [isAuthenticated, setIsAuthenticated] = useState(false);
  const [loginError, setLoginError] = useState('');

  const [options, setOptions] = useState<GenerationOptions>({
    category: 'clothes',
    referenceImageFiles: [],
    ...clothesDefaultOptions,
  });
  
  const [customModels, setCustomModels] = useState<CustomModel[]>([]);
  const [selectedModel, setSelectedModel] = useState<CustomModel | null>(null);

  const [isSelectModelModalOpen, setSelectModelModalOpen] = useState(false);
  const [isCreateModelModalOpen, setCreateModelModalOpen] = useState(false);
  const [editingImage, setEditingImage] = useState<EditingImageState | null>(null);

  const [referenceImageUrls, setReferenceImageUrls] = useState<string[]>([]);
  const [photoshoots, setPhotoshoots] = useState<Photoshoot[]>([]);
  const [isGenerating, setIsGenerating] = useState<boolean>(false);
  const [globalError, setGlobalError] = useState<string | null>(null);

  const [aiAmbiancePresets, setAiAmbiancePresets] = useState<{name: string, prompt: string}[]>([]);
  const [isGeneratingAmbiance, setIsGeneratingAmbiance] = useState<boolean>(false);

  useEffect(() => {
    try {
      const sessionData = localStorage.getItem('userSession');
      if (sessionData) {
        const { timestamp } = JSON.parse(sessionData);
        const oneWeekInMilliseconds = 7 * 24 * 60 * 60 * 1000;
        if (Date.now() - timestamp < oneWeekInMilliseconds) {
          setIsAuthenticated(true);
        } else {
          localStorage.removeItem('userSession');
        }
      }
    } catch (error) {
      console.error("Failed to parse or validate session from localStorage", error);
      localStorage.removeItem('userSession');
    }
  }, []);

  useEffect(() => {
    try {
      const savedModels = localStorage.getItem('customModels');
      if (savedModels) {
        setCustomModels(JSON.parse(savedModels));
      }
    } catch (error) {
      console.error("Failed to load custom models from localStorage", error);
    }
  }, []);

  useEffect(() => {
    const generateAmbiance = async () => {
      if (!options.useShotDirector || options.referenceImageFiles.length === 0) {
        setAiAmbiancePresets([]);
        return;
      }

      setIsGeneratingAmbiance(true);
      setAiAmbiancePresets([]);
      try {
        const productParts = await Promise.all(options.referenceImageFiles.map(fileToGeminiPart));
        const suggestions = await generateAmbianceSuggestions(productParts);
        setAiAmbiancePresets(suggestions);
      } catch (error) {
        console.error("Failed to generate ambiance suggestions:", error);
      } finally {
        setIsGeneratingAmbiance(false);
      }
    };

    generateAmbiance();
  }, [options.referenceImageFiles, options.useShotDirector, options.category]);
  
  const handleLogin = (username: string, password: string): void => {
    // In a real-world application, password hashing (e.g., bcrypt) should be used for security.
    //const correctPassword = 'timtimsim'; // This was previously process.env.LOGIN_PASSWORD which may not be set.
    const correctPassword = process.env.LOGIN_PASSWORD;
    if (username.toLowerCase() === 'timtimsim' && password === correctPassword) {
      setIsAuthenticated(true);
      setLoginError('');
      try {
        const session = { timestamp: Date.now() };
        localStorage.setItem('userSession', JSON.stringify(session));
      } catch (error) {
        console.error("Failed to save session to localStorage", error);
        setGlobalError("Could not save your login session. Your browser's storage might be full or private mode is enabled.");
      }
    } else {
      setLoginError('Invalid credentials. Please try again.');
    }
  };

  const handleClearAll = () => {
    setOptions({ 
      category: 'clothes',
      referenceImageFiles: [], 
      ...clothesDefaultOptions,
    });
    referenceImageUrls.forEach(URL.revokeObjectURL);
    setReferenceImageUrls([]);
    setPhotoshoots([]);
    setIsGenerating(false);
    setGlobalError(null);
    setSelectedModel(null);
    setAiAmbiancePresets([]);
    setIsGeneratingAmbiance(false);
  };

  const handleLogout = () => {
    setIsAuthenticated(false);
    try {
      localStorage.removeItem('userSession');
    } catch (error) {
      console.error("Failed to remove session from localStorage", error);
    }
    handleClearAll();
  };

  const handleCategoryChange = (newCategory: 'clothes' | 'shoes') => {
    setOptions(prev => ({
        ...prev,
        category: newCategory,
        ...(newCategory === 'clothes' ? clothesDefaultOptions : { // Defaults for 'shoes'
            numImages: 4,
            aspectRatio: '9:16',
            useModelFromDesign: true,
            ambiancePrompt: 'A professional studio with a plain off-white wall.',
            lightingStyle: 'dark_evening',
            useShotDirector: true,
            customShots: '',
        })
    }));
  };

  const handleSaveModel = (newModel: CustomModel) => {
    const updatedModels = [...customModels, newModel];
    setCustomModels(updatedModels);
    setSelectedModel(newModel);
    try {
      const modelsToStore = updatedModels.map(model => {
        const { previewImagePart, ...rest } = model;
        return rest;
      });
      localStorage.setItem('customModels', JSON.stringify(modelsToStore));
    } catch (error) {
      console.error("Failed to save custom models to localStorage", error);
      setGlobalError("Failed to save model: Your browser's storage might be full. Please clear some space or delete unused models.");
    }
  };
  
  const handleSelectModel = (model: CustomModel) => {
    setSelectedModel(model);
    setSelectModelModalOpen(false);
  };

  const handleFilesChange = (files: File[]) => {
    referenceImageUrls.forEach(URL.revokeObjectURL);
    setOptions(prev => ({ ...prev, referenceImageFiles: files }));
    setReferenceImageUrls(files.map(file => URL.createObjectURL(file)));
    setGlobalError(null);
  };

  const handleGeneratePreview = useCallback(async () => {
    if (options.referenceImageFiles.length === 0) {
      setGlobalError('Please upload at least one reference image first.');
      return;
    }

    setIsGenerating(true);
    setGlobalError(null);

    const newId = Date.now();
    const currentOptions = { ...options };
    const currentReferenceUrls = referenceImageUrls;

    try {
      let modelForPhotoshoot = selectedModel;
      if (modelForPhotoshoot && !modelForPhotoshoot.previewImagePart) {
        const modelPart = await dataUrlToGeminiPart(modelForPhotoshoot.previewImageUrl);
        modelForPhotoshoot = { ...modelForPhotoshoot, previewImagePart: modelPart };
        setSelectedModel(modelForPhotoshoot);
        setCustomModels(prev => prev.map(m => m.id === modelForPhotoshoot!.id ? modelForPhotoshoot! : m));
      }

      const newPhotoshoot: Photoshoot = {
        id: newId,
        options: currentOptions,
        referenceImageUrls: currentReferenceUrls,
        ...(modelForPhotoshoot && { model: modelForPhotoshoot }),
        generatedImages: [null],
        status: 'generating_preview',
        error: null,
        productInsights: null,
        shotSuggestions: null,
      };
      setPhotoshoots(prev => [newPhotoshoot, ...prev]);

      const productParts = await Promise.all(currentOptions.referenceImageFiles.map(fileToGeminiPart));

      let allShots: string[] = [];
      const MAX_SHOTS = 8;
        
      if (currentOptions.useShotDirector) {
        if (currentOptions.category === 'clothes') {
            const defaultClothesShots = CLOTHES_PROMPT_CONFIG.steps;
            let additionalShots: string[] = [];
            if (MAX_SHOTS > defaultClothesShots.length) {
                additionalShots = await generateShotSuggestions(productParts, MAX_SHOTS - defaultClothesShots.length, currentOptions.ambiancePrompt, defaultClothesShots);
            }
            allShots = [...defaultClothesShots, ...additionalShots];
        } else { // shoes
            allShots = await generateShotSuggestions(productParts, MAX_SHOTS, currentOptions.ambiancePrompt);
        }
      } else {
          const customShots = currentOptions.customShots.split('\n').filter(s => s.trim() !== '');
          if (customShots.length === 0) {
              throw new Error("Please provide at least one custom shot description when AI Shot Director is disabled.");
          }
          
          let additionalShots: string[] = [];
          if (customShots.length < MAX_SHOTS) {
              additionalShots = await generateShotSuggestions(productParts, MAX_SHOTS - customShots.length, currentOptions.ambiancePrompt, customShots);
          }
          allShots = [...customShots, ...additionalShots];
      }

      const shotsForPreview = allShots.slice(0, 1);
      
      const [previewResult, insightsResult] = await Promise.allSettled([
        regenerateImage(currentOptions, productParts, modelForPhotoshoot?.previewImagePart, 0, shotsForPreview),
        generateProductInsights(productParts)
      ]);

      if (previewResult.status === 'rejected') throw previewResult.reason;

      const previewImage = previewResult.value;
      const insights = insightsResult.status === 'fulfilled' ? insightsResult.value : "Could not generate product insights.";
      
      setPhotoshoots(prev => prev.map(p => p.id === newId ? { 
        ...p, 
        status: 'preview', 
        generatedImages: [previewImage], 
        productInsights: insights, 
        shotSuggestions: allShots 
      } : p));

    } catch (err) {
      console.error(err);
      const errorMessage = err instanceof Error ? err.message : 'An unknown error occurred during preview generation.';
      setPhotoshoots(prev => prev.map(p => p.id === newId ? { ...p, status: 'error', error: errorMessage } : p));
    } finally {
      setIsGenerating(false);
    }
  }, [options, referenceImageUrls, selectedModel]);

  const handleGenerateFullSet = useCallback(async (photoshootId: number, finalNumImages: number) => {
    const photoshoot = photoshoots.find(p => p.id === photoshootId);
    if (!photoshoot || photoshoot.status !== 'preview' || !photoshoot.generatedImages[0]) return;

    setPhotoshoots(prev => prev.map(p => p.id === photoshootId ? {
      ...p,
      status: 'generating',
      options: { ...p.options, numImages: finalNumImages },
      generatedImages: [p.generatedImages[0], ...Array(finalNumImages - 1).fill(null)]
    } : p));

    try {
      const productParts = await Promise.all(photoshoot.options.referenceImageFiles.map(fileToGeminiPart));
      const previewImageAsModelPart = await dataUrlToGeminiPart(photoshoot.generatedImages[0]!);
      const allShots = photoshoot.shotSuggestions || [];
      const shotsForFullSet = allShots.slice(1, finalNumImages);

      if (shotsForFullSet.length < finalNumImages - 1) {
          console.warn("Not enough unique shot suggestions for the requested number of images. Poses may repeat.");
      }

      const newImages = await generateProductImages(
        { ...photoshoot.options, numImages: finalNumImages },
        productParts,
        shotsForFullSet,
        previewImageAsModelPart
      );

      setPhotoshoots(prev => prev.map(p => p.id === photoshootId ? {
        ...p,
        status: 'completed',
        generatedImages: [p.generatedImages[0], ...newImages].slice(0, finalNumImages)
      } : p));

    } catch (err) {
      console.error("Failed to generate full set:", err);
      const errorMessage = err instanceof Error ? err.message : 'An unknown error occurred.';
      setPhotoshoots(prev => prev.map(p => p.id === photoshootId ? {
        ...p, status: 'error', error: `Failed to generate the full set. ${errorMessage}`
      } : p));
    }
  }, [photoshoots]);

  const handleOptionChange = <K extends keyof GenerationOptions>(key: K, value: GenerationOptions[K]) => {
     setOptions(prev => ({ ...prev, [key]: value }));
  };

  const handleDownloadImage = (imageUrl: string, index: number) => {
    const link = document.createElement('a');
    link.href = imageUrl;
    link.download = `atelier-valeria-generated-${index + 1}.png`;
    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);
  };

  const handleRegenerateImage = useCallback(async (photoshootId: number, indexToRegenerate: number) => {
    const photoshoot = photoshoots.find(p => p.id === photoshootId);
    if (!photoshoot) return;

    const isRegeneratingPreview = photoshoot.status === 'preview';

    setPhotoshoots(prev => prev.map(p => {
        if (p.id !== photoshootId) return p;
        const newImages = p.generatedImages.map((img, i) => i === indexToRegenerate ? null : img);
        return { ...p, status: isRegeneratingPreview ? 'generating_preview' : p.status, generatedImages: newImages };
    }));

    try {
        const productParts = await Promise.all(photoshoot.options.referenceImageFiles.map(fileToGeminiPart));
        let modelPartForRegen: GeminiPart | undefined;
        
        if (isRegeneratingPreview) {
            // For preview, use the selected model or generate from scratch
             modelPartForRegen = photoshoot.model?.previewImagePart ? 
                await dataUrlToGeminiPart(photoshoot.model.previewImageUrl) : undefined;
        } else {
            // For subsequent images, always use the first image as the model reference for consistency
            modelPartForRegen = photoshoot.generatedImages[0] ? await dataUrlToGeminiPart(photoshoot.generatedImages[0]) : undefined;
        }

        const shotsToUse = photoshoot.shotSuggestions || [];
        const newImage = await regenerateImage(photoshoot.options, productParts, modelPartForRegen, indexToRegenerate, shotsToUse);
        
        setPhotoshoots(prev => prev.map(p => {
            if (p.id !== photoshootId) return p;
            const newImages = p.generatedImages.map((img, i) => i === indexToRegenerate ? newImage : img);
            return { ...p, status: isRegeneratingPreview ? 'preview' : p.status, generatedImages: newImages };
        }));

    } catch (err) {
        console.error(err);
        const errorMessage = `Failed to regenerate image ${indexToRegenerate + 1}.`;
        setPhotoshoots(prev => prev.map(p => {
            if (p.id !== photoshootId) return p;
            const originalImage = photoshoot.generatedImages[indexToRegenerate]; // This will be null, but what if we want to revert?
            const newImages = p.generatedImages.map((img, i) => i === indexToRegenerate ? originalImage : img); // Revert to skeleton
            return { ...p, status: isRegeneratingPreview ? 'preview' : p.status, error: errorMessage, generatedImages: newImages };
        }));
    }
  }, [photoshoots]);

  const handleGenerateMore = useCallback(async (photoshootId: number) => {
    const photoshoot = photoshoots.find(p => p.id === photoshootId);
    if (!photoshoot || photoshoot.status !== 'completed' || photoshoot.isGeneratingMore) return;

    const NUM_NEW_IMAGES = 2;
    const currentCount = photoshoot.generatedImages.filter(img => img !== null).length;
    const newTotal = currentCount + NUM_NEW_IMAGES;
    const MAX_IMAGES = 8;
    if (newTotal > MAX_IMAGES) return;

    setPhotoshoots(prev => prev.map(p => p.id === photoshootId ? { ...p, isGeneratingMore: true, generatedImages: [...p.generatedImages, ...Array(NUM_NEW_IMAGES).fill(null)] } : p));

    try {
        const productParts = await Promise.all(photoshoot.options.referenceImageFiles.map(fileToGeminiPart));
        
        // Always use the first image as the consistent model reference
        const modelPartForGeneration = photoshoot.generatedImages[0] ? await dataUrlToGeminiPart(photoshoot.generatedImages[0]) : undefined;
       
        const allShots = photoshoot.shotSuggestions || [];
        const shotsToUse = allShots.slice(currentCount, newTotal);

        const newImages = await generateProductImages(photoshoot.options, productParts, shotsToUse, modelPartForGeneration);
        setPhotoshoots(prev => prev.map(p => p.id === photoshootId ? { ...p, generatedImages: [...p.generatedImages.slice(0, currentCount), ...newImages] } : p));
    } catch (err) {
        console.error("Failed to generate more images:", err);
        setPhotoshoots(prev => prev.map(p => p.id === photoshootId ? { ...p, error: "Failed to generate additional images.", generatedImages: p.generatedImages.slice(0, currentCount) } : p));
    } finally {
        setPhotoshoots(prev => prev.map(p => p.id === photoshootId ? { ...p, isGeneratingMore: false } : p));
    }
  }, [photoshoots]);

  const handleDeletePhotoshoot = (id: number) => {
    setPhotoshoots(prev => prev.filter(p => p.id !== id));
  };
  
  const handleOpenEditModal = (photoshootId: number, imageIndex: number, imageUrl: string) => {
    setEditingImage({ photoshootId, index: imageIndex, url: imageUrl });
  };

  const handleApplyEdit = useCallback(async (prompt: string) => {
    if (!editingImage) return;
    const { photoshootId, index, url: originalUrl } = editingImage;
    setPhotoshoots(prev => prev.map(p => p.id === photoshootId ? { ...p, generatedImages: p.generatedImages.map((img, i) => i === index ? null : img) } : p));
    setEditingImage(null);
    try {
        const originalImagePart = await dataUrlToGeminiPart(originalUrl);
        const newImageUrl = await editImage(originalImagePart, prompt);
        setPhotoshoots(prev => prev.map(p => {
            if (p.id !== photoshootId) return p;
            const newHistory = { ...(p.editHistory || {}) };
            if (!newHistory[index]) newHistory[index] = [];
            newHistory[index].push(originalUrl);
            return { ...p, generatedImages: p.generatedImages.map((img, i) => i === index ? newImageUrl : img), editHistory: newHistory };
        }));
    } catch (err) {
        console.error(err);
        const errorMessage = `Failed to apply edit. Please try again.`;
        setPhotoshoots(prev => prev.map(p => p.id === photoshootId ? { ...p, error: errorMessage, generatedImages: p.generatedImages.map((img, i) => i === index ? originalUrl : img) } : p));
    }
  }, [editingImage]);

  const handleApplyCrop = useCallback(async (croppedDataUrl: string) => {
    if (!editingImage) return;
    const { photoshootId, index, url: originalUrl } = editingImage;
    
    setEditingImage(null);
    
    setPhotoshoots(prev => prev.map(p => {
        if (p.id !== photoshootId) return p;

        const newHistory = { ...(p.editHistory || {}) };
        if (!newHistory[index]) newHistory[index] = [];
        newHistory[index].push(originalUrl);

        return { 
            ...p, 
            generatedImages: p.generatedImages.map((img, i) => i === index ? croppedDataUrl : img), 
            editHistory: newHistory 
        };
    }));
  }, [editingImage]);

  const handleUndoEdit = useCallback(() => {
    if (!editingImage) return;
    const { photoshootId, index } = editingImage;
    setPhotoshoots(prev => prev.map(p => {
        if (p.id !== photoshootId) return p;
        const history = p.editHistory?.[index];
        if (!history || history.length === 0) return p;
        const lastVersion = history.pop();
        const newHistory = { ...p.editHistory, [index]: history };
        setEditingImage(prev => prev ? { ...prev, url: lastVersion! } : null);
        return { ...p, generatedImages: p.generatedImages.map((img, i) => i === index ? lastVersion : img), editHistory: newHistory };
    }));
  }, [editingImage]);

  const handleBulkDownload = async (photoshootId: number) => {
    const photoshoot = photoshoots.find(p => p.id === photoshootId);
    if (!photoshoot || !photoshoot.generatedImages.some(img => img !== null) || typeof JSZip === 'undefined') return;
    setPhotoshoots(prev => prev.map(p => p.id === photoshootId ? { ...p, isBulkDownloading: true } : p));
    setGlobalError(null);
    try {
      const zip = new JSZip();
      const imagePromises = photoshoot.generatedImages.map(async (imageUrl, index) => {
        if (!imageUrl) return;
        const response = await fetch(imageUrl);
        const blob = await response.blob();
        zip.file(`atelier-valeria-${index + 1}.png`, blob);
      });
      await Promise.all(imagePromises);
      const content = await zip.generateAsync({ type: 'blob' });
      const link = document.createElement('a');
      link.href = URL.createObjectURL(content);
      link.download = `atelier-valeria-images-${photoshoot.id}.zip`;
      document.body.appendChild(link);
      link.click();
      document.body.removeChild(link);
      URL.revokeObjectURL(link.href);
    } catch (err) {
      console.error(err);
      setGlobalError('Failed to create zip file. Please try downloading images individually.');
    } finally {
      setPhotoshoots(prev => prev.map(p => p.id === photoshootId ? { ...p, isBulkDownloading: false } : p));
    }
  };

  const generateButtonText = '5. Generate Preview';

  if (!isAuthenticated) {
    return <LoginScreen onLogin={handleLogin} error={loginError} />;
  }

  return (
    <>
      <div className="min-h-screen font-sans text-gray-800">
        <Header onLogout={handleLogout} />
        <main className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-12">
          <div className="grid grid-cols-1 lg:grid-cols-3 gap-12">
            <div className="lg:col-span-1 space-y-8">
              <CategorySelector selectedCategory={options.category} onSelectCategory={handleCategoryChange} />
              
              <div className="bg-white/80 backdrop-blur-sm p-6 rounded-2xl shadow-lg border border-gray-200">
                  <h2 className="text-xl font-semibold text-gray-700 mb-4">2. Choose Your Model (Optional)</h2>
                  {selectedModel ? (
                    <div className="flex items-center gap-4">
                      <img src={selectedModel.previewImageUrl} alt={selectedModel.name} className="w-20 h-20 object-cover rounded-lg border" />
                      <div className="flex-grow">
                        <p className="font-semibold text-gray-800">{selectedModel.name}</p>
                        <div className="flex items-center gap-2">
                          <button onClick={() => setSelectModelModalOpen(true)} className="text-sm text-gray-600 hover:text-gray-900 font-medium">Change</button>
                          <span className="text-gray-300">|</span>
                          <button onClick={() => setSelectedModel(null)} className="text-sm text-gray-600 hover:text-gray-900 font-medium">Remove</button>
                        </div>
                      </div>
                    </div>
                  ) : (
                    <button 
                      onClick={() => customModels.length > 0 ? setSelectModelModalOpen(true) : setCreateModelModalOpen(true)}
                      className="w-full flex items-center justify-center gap-2 px-4 py-3 border-2 border-dashed border-gray-300 rounded-lg text-gray-600 hover:border-gray-400 hover:text-gray-800 transition-colors"
                    >
                      <UserIcon className="w-5 h-5" />
                      <span>{customModels.length > 0 ? 'Choose a Model' : 'Create a Custom Model'}</span>
                    </button>
                  )}
              </div>

              <div className="bg-white/80 backdrop-blur-sm p-6 rounded-2xl shadow-lg border border-gray-200">
                <h2 className="text-xl font-semibold text-gray-700 mb-4">3. Upload Product Images</h2>
                <p className="text-sm text-gray-500 mb-4">For best results, upload images from multiple angles (e.g., front, side, back) if available.</p>
                <ImageUploader onFilesChange={handleFilesChange} imageUrls={referenceImageUrls} files={options.referenceImageFiles} />
                {referenceImageUrls.length > 0 && !selectedModel && (
                  <div className="mt-4 pt-4 border-t border-gray-200">
                    <label className="flex items-center space-x-3 cursor-pointer">
                      <input type="checkbox" checked={options.useModelFromDesign} onChange={(e) => handleOptionChange('useModelFromDesign', e.target.checked)} className="h-5 w-5 rounded border-gray-300 text-gray-800 focus:ring-gray-700"/>
                      <span className="text-sm font-medium text-gray-700">Use person from product image (if present)</span>
                    </label>
                  </div>
                )}
              </div>

              <div className="bg-white/80 backdrop-blur-sm p-6 rounded-2xl shadow-lg border border-gray-200">
                  <h2 className="text-xl font-semibold text-gray-700 mb-4">4. Photoshoot Details</h2>
                  <OptionsSelector options={options} setOption={handleOptionChange} imageCounts={IMAGE_COUNTS} aspectRatios={ASPECT_RATIOS} ambiancePresets={AMBIANCE_PRESETS} lightingStyles={LIGHTING_STYLES} aiAmbiancePresets={aiAmbiancePresets} isGeneratingAmbiance={isGeneratingAmbiance}/>
              </div>

              <div className="sticky top-28 space-y-2">
                  <button onClick={handleGeneratePreview} disabled={options.referenceImageFiles.length === 0 || isGenerating} className="w-full bg-gray-800 text-white font-bold py-4 px-6 rounded-xl shadow-md hover:bg-gray-700 disabled:bg-gray-400 disabled:cursor-not-allowed transition-all duration-300 ease-in-out transform hover:scale-105 flex items-center justify-center space-x-2">
                      {isGenerating && (<svg className="animate-spin -ml-1 mr-3 h-5 w-5 text-white" xmlns="http://www.w3.org/2000/svg" fill="none" viewBox="0 0 24 24"><circle className="opacity-25" cx="12" cy="12" r="10" stroke="currentColor" strokeWidth="4"></circle><path className="opacity-75" fill="currentColor" d="M4 12a8 8 0 018-8V0C5.373 0 0 5.373 0 12h4zm2 5.291A7.962 7.962 0 014 12H0c0 3.042 1.135 5.824 3 7.938l3-2.647z"></path></svg>)}
                      <span>{isGenerating ? 'Generating Preview...' : generateButtonText}</span>
                  </button>
                  {photoshoots.length > 0 && (
                      <button onClick={handleClearAll} className="w-full flex items-center justify-center gap-2 px-3 py-2 text-sm font-medium text-gray-700 bg-gray-200/80 rounded-lg hover:bg-gray-300/80 transition-colors">
                          <RefreshIcon className="w-5 h-5" />
                          <span>Clear All</span>
                      </button>
                  )}
              </div>
            </div>
            <div className="lg:col-span-2 space-y-8">
                {globalError && <ErrorMessage message={globalError} />}
                {photoshoots.length === 0 && (
                  <div className="bg-white/80 backdrop-blur-sm p-6 rounded-2xl shadow-lg border border-gray-200 w-full flex flex-col h-full min-h-[300px] items-center justify-center">
                      <h2 className="text-xl font-semibold text-gray-700 mb-2">Image Generation History</h2>
                      <p className="text-gray-500">Your generated image sets will appear here.</p>
                  </div>
                )}
                {photoshoots.map(photoshoot => (
                    <PhotoshootCard key={photoshoot.id} photoshoot={photoshoot} onRegenerate={handleRegenerateImage} onDownloadImage={handleDownloadImage} onBulkDownload={handleBulkDownload} onDelete={handleDeletePhotoshoot} onEdit={handleOpenEditModal} onGenerateMore={handleGenerateMore} onGenerateFullSet={handleGenerateFullSet} />
                ))}
            </div>
          </div>
        </main>
      </div>

      <SelectModelModal isOpen={isSelectModelModalOpen} onClose={() => setSelectModelModalOpen(false)} models={customModels} onSelectModel={handleSelectModel} onOpenCreateModel={() => { setSelectModelModalOpen(false); setCreateModelModalOpen(true); }}/>
      <CreateModelModal isOpen={isCreateModelModalOpen} onClose={() => setCreateModelModalOpen(false)} onSaveModel={handleSaveModel} generatePreview={generateModelPreview}/>
      {editingImage && (<AccessorizeModal isOpen={!!editingImage} onClose={() => setEditingImage(null)} imageToEditUrl={editingImage.url} onApply={handleApplyEdit} onApplyCrop={handleApplyCrop} onUndo={handleUndoEdit} canUndo={!!photoshoots.find(p => p.id === editingImage.photoshootId)?.editHistory?.[editingImage.index]?.length}/>)}
    </>
  );
};

export default App;

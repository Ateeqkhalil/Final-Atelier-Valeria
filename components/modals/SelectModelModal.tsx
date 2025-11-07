
import React from 'react';
import { Modal } from './Modal';
import { CustomModel } from '../../types';
import { PlusIcon } from '../icons/PlusIcon';
import { UserIcon } from '../icons/UserIcon';

interface SelectModelModalProps {
  isOpen: boolean;
  onClose: () => void;
  models: CustomModel[];
  onSelectModel: (model: CustomModel) => void;
  onOpenCreateModel: () => void;
}

export const SelectModelModal: React.FC<SelectModelModalProps> = ({
  isOpen,
  onClose,
  models,
  onSelectModel,
  onOpenCreateModel,
}) => {
  return (
    <Modal isOpen={isOpen} onClose={onClose} title="Choose a Model" size="xl">
      <div className="grid grid-cols-2 sm:grid-cols-3 md:grid-cols-4 gap-4">
        {models.map((model) => (
          <button
            key={model.id}
            onClick={() => onSelectModel(model)}
            className="group relative aspect-[9/16] rounded-lg overflow-hidden focus:outline-none focus:ring-2 focus:ring-offset-2 focus:ring-offset-pink-50 focus:ring-gray-800"
          >
            <img src={model.previewImageUrl} alt={model.name} className="w-full h-full object-cover transition-transform group-hover:scale-105" />
            <div className="absolute inset-0 bg-gradient-to-t from-black/70 to-transparent" />
            <p className="absolute bottom-2 left-2 right-2 text-white text-sm font-semibold truncate text-center">{model.name}</p>
          </button>
        ))}
        <button
          onClick={onOpenCreateModel}
          className="flex flex-col items-center justify-center aspect-[9/16] p-4 border-2 border-dashed border-gray-300 rounded-lg text-gray-500 hover:border-gray-400 hover:text-gray-700 transition-colors focus:outline-none focus:ring-2 focus:ring-offset-2 focus:ring-offset-pink-50 focus:ring-gray-800"
        >
          <PlusIcon className="w-8 h-8 mb-2" />
          <span className="text-sm font-semibold text-center">Create New Model</span>
        </button>
      </div>
       {models.length === 0 && (
         <div className="col-span-full flex flex-col items-center justify-center text-center p-10 bg-gray-100/50 rounded-lg">
             <UserIcon className="w-12 h-12 text-gray-400 mb-2" />
            <h3 className="text-lg font-semibold text-gray-700">No models yet</h3>
            <p className="text-gray-500 mt-1">Click 'Create New Model' to get started.</p>
        </div>
       )}
    </Modal>
  );
};

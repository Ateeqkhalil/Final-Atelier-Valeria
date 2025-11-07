
import React from 'react';

const ClothesIcon: React.FC<React.SVGProps<SVGSVGElement>> = (props) => (
    <svg {...props} viewBox="0 0 24 24" strokeWidth="1.5" stroke="currentColor" fill="none" xmlns="http://www.w3.org/2000/svg">
        <path d="M9 3.25V5.5C9 6.32843 9.67157 7 10.5 7H13.5C14.3284 7 15 6.32843 15 5.5V3.25" strokeLinecap="round" strokeLinejoin="round"/>
        <path d="M7.5 7H16.5L18 20.75H6L7.5 7Z" strokeLinecap="round" strokeLinejoin="round"/>
    </svg>
);

const ShoesIcon: React.FC<React.SVGProps<SVGSVGElement>> = (props) => (
    <svg {...props} viewBox="0 0 24 24" strokeWidth="1.5" stroke="currentColor" fill="none" xmlns="http://www.w3.org/2000/svg">
       <path d="M18 18.25C18.4142 18.25 18.75 17.9142 18.75 17.5V17.5C18.75 15.0147 16.7353 13 14.25 13H12.75C11.6454 13 10.75 12.1046 10.75 11V11C10.75 9.89543 11.6454 9 12.75 9H13.5" strokeLinecap="round" strokeLinejoin="round"/>
       <path d="M4.5 20.75V20.75C6.15685 20.75 7.5 19.4069 7.5 17.75V17.75C7.5 16.0931 8.84315 14.75 10.5 14.75H18.5C19.8807 14.75 21 15.8693 21 17.25V17.25C21 18.2165 20.2165 19 19.25 19H5.25C4.83579 19 4.5 19.3358 4.5 19.75V20.75" strokeLinecap="round" strokeLinejoin="round"/>
    </svg>
);


interface CategorySelectorProps {
  selectedCategory: 'clothes' | 'shoes';
  onSelectCategory: (category: 'clothes' | 'shoes') => void;
}

export const CategorySelector: React.FC<CategorySelectorProps> = ({ selectedCategory, onSelectCategory }) => {
  const baseClasses = "flex-1 flex flex-col items-center justify-center gap-2 p-4 rounded-lg border-2 transition-all duration-200 focus:outline-none focus:ring-2 focus:ring-offset-2 focus:ring-offset-pink-50 focus:ring-gray-800";
  const selectedClasses = "bg-gray-800 border-gray-800 text-white shadow-lg";
  const unselectedClasses = "bg-white/80 border-gray-300 text-gray-700 hover:border-gray-400 hover:bg-white";

  return (
    <div className="bg-white/80 backdrop-blur-sm p-6 rounded-2xl shadow-lg border border-gray-200">
        <h2 className="text-xl font-semibold text-gray-700 mb-4">1. Choose Photoshoot Type</h2>
        <div className="flex gap-4">
            <button onClick={() => onSelectCategory('clothes')} className={`${baseClasses} ${selectedCategory === 'clothes' ? selectedClasses : unselectedClasses}`}>
                <ClothesIcon className="w-8 h-8"/>
                <span className="font-semibold">Clothes</span>
            </button>
            <button onClick={() => onSelectCategory('shoes')} className={`${baseClasses} ${selectedCategory === 'shoes' ? selectedClasses : unselectedClasses}`}>
                <ShoesIcon className="w-8 h-8"/>
                <span className="font-semibold">Shoes</span>
            </button>
        </div>
    </div>
  );
};

import React from 'react';

interface ModalProps {
  isOpen: boolean;
  title: string;
  children: React.ReactNode;
  actions?: React.ReactNode;
}

const Modal: React.FC<ModalProps> = ({ isOpen, title, children, actions }) => {
  if (!isOpen) return null;

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/70 backdrop-blur-sm p-4">
      <div className="bg-white rounded-2xl shadow-2xl max-w-md w-full overflow-hidden transform transition-all scale-100">
        <div className="bg-slate-800 p-4">
          <h2 className="text-xl font-bold text-white text-center">{title}</h2>
        </div>
        <div className="p-6 text-slate-800 text-lg">
          {children}
        </div>
        {actions && (
          <div className="p-4 bg-slate-50 flex justify-end gap-3 border-t">
            {actions}
          </div>
        )}
      </div>
    </div>
  );
};

export default Modal;
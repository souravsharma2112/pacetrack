import { useCallback } from 'react';
import { modalService, ShowModalOptions } from '@/services/modalService';
import { useAppSelector } from './redux';

export const useModal = () => {
  const modal = useAppSelector(state => state.ui.modal);

  const showModal = useCallback((options: ShowModalOptions) => {
    modalService.show(options);
  }, []);

  const hideModal = useCallback(() => {
    modalService.hide();
  }, []);

  return {
    modal,
    isVisible: modal !== null,
    showModal,
    hideModal,
  };
};

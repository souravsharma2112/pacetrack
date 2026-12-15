import React from 'react';
import CustomModal from '@/components/ui/CustomModal';
import { useAppSelector } from '@/hooks';
import { modalService } from '@/services/modalService';

const GlobalModal = () => {
  const modal = useAppSelector(state => state.ui.modal);

  if (!modal) {
    return null;
  }

  return (
    <CustomModal
      visible={true}
      title={modal.title}
      message={modal.message}
      variant={modal.variant}
      dismissible={modal.dismissible}
      onClose={() => modalService.hide()}
      buttons={modal.buttons.map(btn => ({
        id: btn.id,
        label: btn.label,
        variant: btn.variant,
        onPress: () => modalService.invokeButton(btn.id),
      }))}
    />
  );
};

export default GlobalModal;

import { CustomModalButton, ModalVariant } from '@/components/ui/CustomModal';
import { store } from '@/store';
import { closeModal, openModal } from '@/store/slices/uiSlice';
import { generateId } from '@/utils/formatters';

export interface ShowModalOptions {
  title: string;
  message?: string;
  variant?: ModalVariant;
  dismissible?: boolean;
  buttons?: CustomModalButton[];
}

const callbackRegistry = new Map<string, () => void>();

export const modalService = {
  show(options: ShowModalOptions) {
    callbackRegistry.clear();
    const modalId = generateId('modal');
    const buttons =
      options.buttons && options.buttons.length > 0
        ? options.buttons
        : [{ label: 'OK', variant: 'primary' as const }];

    const serializedButtons = buttons.map((btn, index) => {
      const btnId = btn.id ?? `${modalId}_btn_${index}`;
      if (btn.onPress) {
        callbackRegistry.set(btnId, btn.onPress);
      }
      return {
        id: btnId,
        label: btn.label,
        variant: btn.variant,
      };
    });

    store.dispatch(
      openModal({
        id: modalId,
        title: options.title,
        message: options.message,
        variant: options.variant ?? 'info',
        dismissible: options.dismissible ?? true,
        buttons: serializedButtons,
      })
    );
  },

  invokeButton(buttonId: string) {
    const callback = callbackRegistry.get(buttonId);
    callbackRegistry.clear();
    store.dispatch(closeModal());
    callback?.();
  },

  hide() {
    callbackRegistry.clear();
    store.dispatch(closeModal());
  },
};

import { createSlice, PayloadAction } from '@reduxjs/toolkit';
import { ModalButtonVariant, ModalVariant } from '@/components/ui/CustomModal';

export interface SerializedModalButton {
  id: string;
  label: string;
  variant?: ModalButtonVariant;
}

export interface ModalPayload {
  id: string;
  title: string;
  message?: string;
  variant?: ModalVariant;
  dismissible?: boolean;
  buttons: SerializedModalButton[];
}

interface UIState {
  modal: ModalPayload | null;
}

const initialState: UIState = {
  modal: null,
};

const uiSlice = createSlice({
  name: 'ui',
  initialState,
  reducers: {
    openModal(state, action: PayloadAction<ModalPayload>) {
      state.modal = action.payload;
    },
    closeModal(state) {
      state.modal = null;
    },
  },
});

export const { openModal, closeModal } = uiSlice.actions;
export default uiSlice.reducer;

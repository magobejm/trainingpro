import { useState } from 'react';
import type { BlockType } from './RoutinePlanner.types';
import type { BlockPick } from './RoutinePlanner.helpers';

export function useRoutinePlannerUIState() {
  const [editingId, setEditingId] = useState<null | string>(null);
  const [saveSuccess, setSaveSuccess] = useState(false);
  const [deletingId, setDeletingId] = useState<null | string>(null);
  const [pickerType, setPickerType] = useState<BlockType | null>(null);
  const [showWarmupTemplatePicker, setShowWarmupTemplatePicker] = useState(false);
  const [showSaveModal, setShowSaveModal] = useState(false);

  const [copyMode, setCopyMode] = useState(false);
  const [copiedBlocks, setCopiedBlocks] = useState<BlockPick[]>([]);

  return {
    copyMode,
    setCopyMode,
    copiedBlocks,
    setCopiedBlocks,
    deletingId,
    editingId,
    pickerType,
    showSaveModal,
    showWarmupTemplatePicker,
    saveSuccess,
    setDeletingId,
    setEditingId,
    setPickerType,
    setShowSaveModal,
    setShowWarmupTemplatePicker,
    setSaveSuccess,
  };
}

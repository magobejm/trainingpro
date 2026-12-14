import { useRef, useState } from 'react';
import { finishCoachEditor, type CoachEditorState } from './coach-editor-state';
/** Each open gets an identity, even if the same new form/resource is reopened. */
export function useCoachEditor<T>(initial: T | null = null) {
  const sequence = useRef(initial === null ? 0 : 1);
  const [state, setState] = useState<CoachEditorState<T>>(initial === null ? null : { value: initial, token: 1 });
  const token = state?.token;
  const select = (value: T | null) => setState(value === null ? null : { value, token: ++sequence.current });
  const close = () => setState((current) => finishCoachEditor(current, token));
  return { value: state?.value ?? null, select, close, token };
}

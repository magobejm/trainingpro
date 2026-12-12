import { useToast } from '@trainerpro/ui';
import { useTranslation } from 'react-i18next';
import { useState } from 'react';
import {
  useCreateClientMutation,
  useResetClientPasswordMutation,
  type CreateClientResult,
} from '../../data/hooks/useClientMutations';
import { listAvailableAvatarUrls } from '../../data/avatar-default';

type CreateMutation = ReturnType<typeof useCreateClientMutation>;
type ResetMutation = ReturnType<typeof useResetClientPasswordMutation>;

type FormState = {
  onMutationSuccess: () => void;
  onMutationError: () => void;
  availableAvatars: string[];
  avatarUrl: string;
  email: string;
  firstName: string;
  lastName: string;
  modalVisible: boolean;
  objectiveId: string;
  requestIntake: boolean;
  result: CreateClientResult | null;
  setAvatarUrl: (value: string) => void;
  setEmail: (value: string) => void;
  setFirstName: (value: string) => void;
  setLastName: (value: string) => void;
  setModalVisible: (value: boolean) => void;
  setObjectiveId: (value: string) => void;
  setRequestIntake: (value: boolean) => void;
  setResult: (value: CreateClientResult | null) => void;
};

export function useClientCreateForm(createMutation: CreateMutation) {
  const resetPasswordMutation = useResetClientPasswordMutation();
  const toast = useToast();
  const { t } = useTranslation();
  const state = {
    ...useFormState(),
    onMutationSuccess: () => {
      toast.success(t('common.mutationSuccess'));
    },
    onMutationError: () => {
      toast.error(t('common.mutationError'));
    },
  };
  const actions = createFormActions(createMutation, resetPasswordMutation, state);
  return {
    ...actions,
    ...state,
    isCreating: createMutation.isPending,
    isFormValid: hasRequiredFields(state),
    isResettingPassword: resetPasswordMutation.isPending,
  };
}

function useFormState(): Omit<FormState, 'onMutationSuccess' | 'onMutationError'> {
  const emailState = useEmailState();
  const nameState = useNameState();
  const avatarState = useAvatarState();
  const objectiveState = useObjectiveState();
  const modalState = useModalResultState();
  const intakeState = useIntakeState();
  return { ...avatarState, ...emailState, ...intakeState, ...nameState, ...objectiveState, ...modalState };
}

function useEmailState() {
  const [email, setEmail] = useState('');
  return { email, setEmail };
}

function useIntakeState() {
  const [requestIntake, setRequestIntake] = useState(true);
  return { requestIntake, setRequestIntake };
}

function useNameState() {
  const [firstName, setFirstName] = useState('');
  const [lastName, setLastName] = useState('');
  return { firstName, lastName, setFirstName, setLastName };
}

function useAvatarState() {
  const availableAvatars = listAvailableAvatarUrls();
  const [avatarUrl, setAvatarUrl] = useState(availableAvatars[0] ?? '');
  return { availableAvatars, avatarUrl, setAvatarUrl };
}

function useObjectiveState() {
  const [objectiveId, setObjectiveId] = useState('');
  return { objectiveId, setObjectiveId };
}

function useModalResultState() {
  const [modalVisible, setModalVisible] = useState(false);
  const [result, setResult] = useState<CreateClientResult | null>(null);
  return { modalVisible, result, setModalVisible, setResult };
}

function createFormActions(createMutation: CreateMutation, resetMutation: ResetMutation, state: FormState) {
  return {
    onClearResult: () => state.setResult(null),
    onCloseModal: () => {
      state.setModalVisible(false);
    },
    onCreate: () =>
      createClient(createMutation, state, () => {
        state.setAvatarUrl(state.availableAvatars[0] ?? '');
        state.setEmail('');
        state.setFirstName('');
        state.setLastName('');
        state.setObjectiveId('');
        state.setModalVisible(false);
      }),
    onOpenModal: () => {
      resetFormState(state);
      state.setModalVisible(true);
    },
    onResetPassword: () => resetClientPassword(resetMutation, state),
  };
}

function resetFormState(state: FormState): void {
  state.setAvatarUrl(state.availableAvatars[0] ?? '');
  state.setEmail('');
  state.setFirstName('');
  state.setLastName('');
  state.setObjectiveId('');
  state.setResult(null);
}

function createClient(createMutation: CreateMutation, state: FormState, onSuccess: () => void): void {
  if (!hasRequiredFields(state)) {
    return;
  }
  createMutation.mutate(
    {
      avatarUrl: state.avatarUrl || undefined,
      email: state.email,
      firstName: state.firstName,
      lastName: state.lastName,
      objectiveId: state.objectiveId || undefined,
      requestIntake: state.requestIntake,
    },
    {
      onError: state.onMutationError,
      onSuccess: (created) => {
        state.onMutationSuccess();
        state.setResult(created);
        onSuccess();
      },
    },
  );
}

function resetClientPassword(resetMutation: ResetMutation, state: FormState): void {
  if (!state.result) {
    return;
  }
  resetMutation.mutate(state.result.client.id, {
    onError: state.onMutationError,
    onSuccess: (payload) => {
      state.onMutationSuccess();
      state.setResult({
        ...state.result!,
        credentials: {
          temporaryPassword: payload.temporaryPassword,
          userCreated: false,
        },
      });
    },
  });
}

function hasRequiredFields(state: FormState): boolean {
  return state.email.trim().length > 0 && state.firstName.trim().length > 0 && state.lastName.trim().length > 0;
}

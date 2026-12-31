import { useCreateCoachMutation } from '../useCoachMutations';

const mockPost = jest.fn();

jest.mock('@tanstack/react-query', () => ({
  useMutation: (options: unknown) => options,
  useQueryClient: () => ({ invalidateQueries: jest.fn() }),
}));
jest.mock('../../api-client', () => ({ createApiClient: () => ({ post: mockPost }) }));
jest.mock('../../../store/auth.store', () => ({
  useAuthStore: (select: (state: Record<string, string>) => unknown) =>
    select({ accessToken: 'token', activeRole: 'admin' }),
}));

it('sends the coach name together with the email', () => {
  const mutation = useCreateCoachMutation() as unknown as { mutationFn: (input: unknown) => unknown };
  const input = { email: 'a@b.co', firstName: 'Ana', lastName: 'Ruiz' };

  mutation.mutationFn(input);

  expect(mockPost).toHaveBeenCalledWith('/coaches', input);
});

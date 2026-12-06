import { useMutation } from '@tanstack/react-query';
import assistantApiRequest from '@/apiRequest/assistant';
import { AssistantRequestType } from '@/app/ValidationSchemas/assistant.schema';

/**
 * One explicit, user-triggered assistant request.
 *
 * `retry: false` is deliberate: every request consumes a Mistral/Vibe budget and
 * must never be replayed automatically. No polling and no mount-time request.
 */
export const useAssistantMessageMutation = () => {
  return useMutation({
    mutationFn: (data: AssistantRequestType) => assistantApiRequest.send(data),
    retry: false,
  });
};

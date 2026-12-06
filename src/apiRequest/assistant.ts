import http from '@/lib/http';
import {
  AssistantRequestType,
  AssistantResponseType,
} from '@/app/ValidationSchemas/assistant.schema';

const assistantApiRequest = {
  /**
   * POST /assistant/messages. Never send provider keys, role or userId: the
   * backend derives them from the access token and DB. `branchId` is a UI scope.
   */
  send: (body: AssistantRequestType) =>
    http.post<AssistantResponseType>('/assistant/messages', body),
};

export default assistantApiRequest;

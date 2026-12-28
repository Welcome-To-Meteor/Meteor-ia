import type { MetClient } from '../core/client.js';
import { RUN_CREATE_TIMEOUT_MS } from './runs.js';

/** Una función que usó el Met en una conversación de prueba, sin credenciales. */
export interface TestConversationFunction {
  nombre: string;
  estado: string | null;
  entrada: unknown;
  resultado: unknown;
  error?: string;
  creada: string | null;
}

export interface TestConversation {
  id: number;
  met_id: number | null;
  secondary_met_ids: number[];
  contact_fields: Record<string, unknown>;
  created_at: string | null;
  aviso: string;
  messages: Array<{ id: number; role: string; content: string; created_at: string | null }>;
  functions: TestConversationFunction[];
}

export interface TestConversationReply {
  conversation_id: number;
  reply: string;
  is_error: boolean;
  met: string | null;
  functions: TestConversationFunction[];
  aviso: string;
}

export interface CreateTestConversationParams {
  /** El Met que responde. */
  metId: number;
  /** Mets secundarios del equipo, como en un canal. */
  secondaryMetIds?: number[];
  /** Campos de prueba del contacto (nunca un contacto real). */
  contactFields?: Record<string, string | number | boolean | null>;
  workspaceId?: number;
}

/**
 * `met.testConversations` — probar un Met como si un cliente le escribiera por
 * un canal, con memoria de las funciones que ya usó en la conversación.
 *
 * Es la diferencia con `met.runs.create`: un run no recuerda las funciones de
 * los turnos anteriores; aquí sí, igual que en WhatsApp o en el chat de pruebas
 * del panel. Cada conversación es de tu llave (hasta 5) y nunca toca la del panel.
 *
 * Las funciones se ejecutan de verdad y cada mensaje gasta Energía. Scopes:
 * `runs:execute` para crear, enviar, reiniciar y borrar; `runs:read` para leer.
 */
export class TestConversationsResource {
  constructor(private readonly client: MetClient) {}

  private ws(workspaceId?: number): number {
    return this.client.resolveWorkspace(workspaceId);
  }

  /** Crea una conversación vacía con un Met. No gasta Energía. */
  create(params: CreateTestConversationParams): Promise<TestConversation> {
    return this.client.request<TestConversation>('POST', `/workspaces/${this.ws(params.workspaceId)}/test-conversations`, {
      body: {
        met_id: params.metId,
        ...(params.secondaryMetIds ? { secondary_met_ids: params.secondaryMetIds } : {}),
        ...(params.contactFields ? { contact_fields: params.contactFields } : {}),
      },
    });
  }

  /** Las conversaciones de prueba de tu llave, más nuevas primero. */
  list(workspaceId?: number): Promise<{ data: TestConversation[] }> {
    return this.client.request<{ data: TestConversation[] }>('GET', `/workspaces/${this.ws(workspaceId)}/test-conversations`);
  }

  /** Mensajes y funciones usadas de una conversación. */
  get(conversationId: number, workspaceId?: number): Promise<TestConversation> {
    return this.client.request<TestConversation>('GET', `/workspaces/${this.ws(workspaceId)}/test-conversations/${conversationId}`);
  }

  /**
   * Envía un mensaje y espera la respuesta del Met. Gasta Energía. Espera como
   * `runs.create()`: `opts.timeout`, el del cliente si lo pasaste, o 15 min. En Node,
   * el `fetch` corta a los 5 min sin respuesta: si el turno tarda más, lee la
   * respuesta con `get(conversationId)` en vez de enviar el mensaje otra vez.
   */
  send(
    conversationId: number,
    text: string,
    workspaceId?: number,
    opts: { timeout?: number; signal?: AbortSignal } = {},
  ): Promise<TestConversationReply> {
    return this.client.request<TestConversationReply>('POST', `/workspaces/${this.ws(workspaceId)}/test-conversations/${conversationId}/messages`, {
      timeout: opts.timeout ?? (this.client.timeoutExplicito ? undefined : RUN_CREATE_TIMEOUT_MS),
      ...(opts.signal ? { signal: opts.signal } : {}),
      body: { text },
    });
  }

  /** Borra los mensajes; conserva los Mets y los campos. */
  reset(conversationId: number, workspaceId?: number): Promise<TestConversation> {
    return this.client.request<TestConversation>('POST', `/workspaces/${this.ws(workspaceId)}/test-conversations/${conversationId}/reset`);
  }

  /** Borra la conversación y sus mensajes. */
  delete(conversationId: number, workspaceId?: number): Promise<{ id: number; deleted: true }> {
    return this.client.request<{ id: number; deleted: true }>('DELETE', `/workspaces/${this.ws(workspaceId)}/test-conversations/${conversationId}`);
  }
}

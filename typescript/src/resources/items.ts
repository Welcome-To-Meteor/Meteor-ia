import type { ContentBlockRemovedResponseDto, ContentBlockResponseDto, ItemCommentFileAttachmentDto, ItemCommentMessageResponseDto, ItemCommentResponseDto, ItemCommentRowResponseDto, ItemContentResponseDto, ItemContentUploadResponseDto, ItemImageUploadResponseDto, ItemImportResultDto, ItemLinkResponseDto, ItemMessageResponseDto, ItemOkResponseDto, ItemPaginationDto, ItemSearchResultDto, ItemThumbnailResponseDto } from '../core/schema.gen.js';
import type { MetClient } from '../core/client.js';
import type {
  CreateItemParams,
  ImportItemsParams,
  Item,
  ItemStatus,
  ListItemsParams,
  Paginated,
  PatchItemParams,
  UpdateItemParams,
} from './types.js';

type Consulta = Record<string, string | number | boolean | undefined>;
type PaginaDeItems = { data: Item[]; pagination?: ItemPaginationDto };

/** `{ ciudad: 'Bogotá', fecha: { gte: '…' } }` → `filter[ciudad]=…&filter[fecha][gte]=…`. */
function consultaDeItems(params: ListItemsParams): Consulta {
  const q: Consulta = { limit: params.limit, page: params.page, status: params.status, sort: params.sort, after: params.starting_after };
  for (const [campo, cond] of Object.entries(params.filter ?? {})) {
    if (cond === undefined || cond === null) continue;
    if (typeof cond !== 'object') {
      q[`filter[${campo}]`] = cond;
      continue;
    }
    for (const [op, valor] of Object.entries(cond)) {
      if (valor !== undefined) q[`filter[${campo}][${op}]`] = Array.isArray(valor) ? valor.join(',') : valor;
    }
  }
  return q;
}

/** La base corta una página en 1.000 filas: pedir más haría creer que esa era la última. */
const MAX_POR_PAGINA = 1000;
/** El tope del buscador en el servidor: con más, la página llega corta y parecería la última. */
const MAX_BUSQUEDA = 50;

async function aBase64(source: Blob | ArrayBuffer | ArrayBufferView): Promise<string> {
  const buffer = source instanceof Blob ? await source.arrayBuffer() : source;
  const bytes = ArrayBuffer.isView(buffer)
    ? new Uint8Array(buffer.buffer, buffer.byteOffset, buffer.byteLength)
    : new Uint8Array(buffer);
  let binario = '';
  for (let i = 0; i < bytes.length; i += 0x8000) binario += String.fromCharCode(...bytes.subarray(i, i + 0x8000));
  return btoa(binario);
}

function toBlob(source: Blob | ArrayBuffer | ArrayBufferView, contentType?: string): Blob {
  return source instanceof Blob ? source : new Blob([source as BlobPart], contentType ? { type: contentType } : {});
}

/** `met.items.comments` — comentarios de un item. */
class ItemCommentsResource {
  constructor(private readonly client: MetClient) {}

  list(itemId: number): Promise<ItemCommentResponseDto[]> {
    return this.client.request('GET', `/items/${itemId}/comments`);
  }

  /**
   * Itera TODOS los comentarios del item, del más antiguo al más nuevo
   * (auto-paginado). Con `field` recorre el hilo de esa celda.
   */
  iterate(itemId: number, params: { field?: string; limit?: number } = {}): AsyncGenerator<ItemCommentResponseDto> {
    return this.client.paginateList(`/items/${itemId}/comments`, { field: params.field, limit: params.limit });
  }

  create(itemId: number, body: Record<string, unknown>): Promise<ItemCommentRowResponseDto> {
    return this.client.request('POST', `/items/${itemId}/comments`, { body });
  }

  delete(itemId: number, commentId: number): Promise<ItemCommentMessageResponseDto> {
    return this.client.request('DELETE', `/items/${itemId}/comments/${commentId}`);
  }

  /** Adjunta un archivo a un comentario (multipart). */
  upload(
    itemId: number,
    source: Blob | ArrayBuffer | ArrayBufferView,
    opts: { filename: string; contentType?: string },
  ): Promise<ItemCommentFileAttachmentDto> {
    const form = new FormData();
    form.append('file', toBlob(source, opts.contentType), opts.filename);
    return this.client.request('POST', `/items/${itemId}/comments/upload`, { body: form });
  }
}

/** `met.items.content` — bloques de contenido (documento) de un item. */
class ItemContentResource {
  constructor(private readonly client: MetClient) {}

  get(itemId: number): Promise<ItemContentResponseDto> {
    return this.client.request('GET', `/items/${itemId}/content`);
  }

  /** Reemplaza el contenido completo. */
  replace(itemId: number, body: Record<string, unknown>): Promise<ContentBlockResponseDto[]> {
    return this.client.request('PUT', `/items/${itemId}/content`, { body });
  }

  addBlock(itemId: number, body: Record<string, unknown>): Promise<ContentBlockResponseDto> {
    return this.client.request('POST', `/items/${itemId}/content/blocks`, { body });
  }

  updateBlock(itemId: number, blockId: string, body: Record<string, unknown>): Promise<ContentBlockResponseDto> {
    return this.client.request('PATCH', `/items/${itemId}/content/blocks/${blockId}`, { body });
  }

  removeBlock(itemId: number, blockId: string): Promise<ContentBlockRemovedResponseDto> {
    return this.client.request('DELETE', `/items/${itemId}/content/blocks/${blockId}`);
  }

  reorder(itemId: number, order: string[]): Promise<ContentBlockResponseDto[]> {
    return this.client.request('POST', `/items/${itemId}/content/reorder`, { body: { order } });
  }

  /** Sube una imagen para insertar en el contenido (multipart). */
  uploadImage(
    itemId: number,
    source: Blob | ArrayBuffer | ArrayBufferView,
    opts: { filename: string; contentType?: string },
  ): Promise<ItemContentUploadResponseDto> {
    const form = new FormData();
    form.append('file', toBlob(source, opts.contentType), opts.filename);
    return this.client.request('POST', `/items/${itemId}/content/upload-image`, { body: form });
  }
}

/** `met.items.links` — vínculos entre items. */
class ItemLinksResource {
  constructor(private readonly client: MetClient) {}

  list(itemId: number): Promise<ItemLinkResponseDto[]> {
    return this.client.request('GET', `/items/${itemId}/links`);
  }

  /** Itera TODOS los vínculos del item, en los dos sentidos (auto-paginado). */
  iterate(itemId: number, params: { limit?: number } = {}): AsyncGenerator<ItemLinkResponseDto> {
    return this.client.paginateList(`/items/${itemId}/links`, { limit: params.limit });
  }

  create(itemId: number, body: Record<string, unknown>): Promise<ItemLinkResponseDto> {
    return this.client.request('POST', `/items/${itemId}/links`, { body });
  }

  delete(linkId: number): Promise<ItemMessageResponseDto> {
    return this.client.request('DELETE', `/item-links/${linkId}`);
  }
}

/**
 * `met.items` — registros de una colección (scopes `items:read`/`items:write`).
 * Cada item pertenece a una colección (o es "huérfano" a nivel workspace).
 * Sub-recursos: `items.comments`, `items.content`, `items.links`.
 */
export class ItemsResource {
  /** Comentarios de un item. */
  readonly comments: ItemCommentsResource;
  /** Bloques de contenido (documento) de un item. */
  readonly content: ItemContentResource;
  /** Vínculos entre items. */
  readonly links: ItemLinksResource;

  constructor(private readonly client: MetClient) {
    this.comments = new ItemCommentsResource(client);
    this.content = new ItemContentResource(client);
    this.links = new ItemLinksResource(client);
  }

  /**
   * Una página de items de una colección, del más reciente al más viejo. Filtra y ordena
   * en el servidor:
   *
   * ```ts
   * await met.items.list(12, { filter: { estado: 'abierto', fecha: { gte: '2027-01-01' } }, sort: '-fecha' });
   * ```
   */
  async list(collectionId: number, params: ListItemsParams = {}): Promise<Paginated<Item>> {
    const limit = params.limit === undefined ? undefined : Math.min(params.limit, MAX_POR_PAGINA);
    const { data, pagination } = await this.client.request<PaginaDeItems>('GET', `/collections/${collectionId}/items`, {
      query: consultaDeItems({ ...params, limit }),
      conSobre: true,
    });
    // Con cursor el servidor no cuenta (`total` en 0): hay más si la página vino llena. El
    // `limit` de la respuesta manda si el servidor recortó el que se pidió.
    if (params.starting_after !== undefined && !params.sort) {
      const llena = Math.min(limit ?? 50, pagination?.limit || Infinity);
      return { data, has_more: data.length > 0 && data.length >= llena };
    }
    if (!pagination) return { data, has_more: false };
    return { data, has_more: pagination.page < pagination.pages, total: pagination.total };
  }

  /**
   * Itera TODOS los items de una colección (auto-paginado), del más viejo al más nuevo.
   * Acepta los mismos filtros que `list`. Con `sort` recorre por número de página: si
   * alguien agrega ítems mientras tanto, uno puede repetirse o faltar.
   */
  async *iterate(collectionId: number, params: Omit<ListItemsParams, 'page' | 'starting_after'> = {}): AsyncGenerator<Item> {
    const limit = Math.min(params.limit ?? 100, 500);
    let page = 1;
    let desde: number | undefined = params.sort ? undefined : 0;
    // eslint-disable-next-line no-constant-condition
    while (true) {
      const pagina = await this.list(collectionId, { ...params, limit, ...(desde === undefined ? { page } : { starting_after: desde }) });
      yield* pagina.data;
      if (!pagina.has_more || pagina.data.length === 0) return;
      page++;
      if (desde !== undefined) desde = pagina.data[pagina.data.length - 1].id;
    }
  }

  retrieve(id: number): Promise<Item> {
    return this.client.request<Item>('GET', `/items/${id}`);
  }

  /** Items huérfanos (sin colección) del workspace. */
  findOrphans(params: { limit?: number; workspaceId?: number } = {}): Promise<Item[]> {
    return this.client.request<Item[]>('GET', '/items/orphans', { query: { limit: params.limit } });
  }

  /**
   * Busca items por su **título** en todas las colecciones del workspace: los campos
   * `name`, `nombre`, `title` o `titulo`. No mira los demás campos y es léxica, no
   * semántica. Cada resultado trae `id`, `name` y su colección, **sin `data`**: para los
   * valores usa `retrieve(id)`, y para buscar por otro campo, `list` con `filter`.
   */
  search(query: string, params: { limit?: number; workspaceId?: number } = {}): Promise<ItemSearchResultDto[]> {
    const ws = this.client.resolveWorkspace(params.workspaceId);
    return this.client.request('GET', `/workspaces/${ws}/items/search`, {
      query: { q: query, limit: params.limit },
    });
  }

  /** Recorre todos los resultados de una búsqueda (hasta 50 por página). */
  iterateSearch(
    query: string,
    params: { limit?: number; workspaceId?: number } = {},
  ): AsyncGenerator<ItemSearchResultDto> {
    const ws = this.client.resolveWorkspace(params.workspaceId);
    return this.client.paginateOffset<ItemSearchResultDto>(`/workspaces/${ws}/items/search`, {
      limit: Math.min(params.limit ?? MAX_BUSQUEDA, MAX_BUSQUEDA),
      modo: 'page',
      query: { q: query },
    });
  }

  /** Crea un item: `create(12, { data: { nombre: 'Ana' } })`. Los valores van dentro de `data`. */
  create(collectionId: number, body: CreateItemParams): Promise<Item> {
    return this.client.request<Item>('POST', `/collections/${collectionId}/items`, { body });
  }

  /**
   * Crea un item huérfano (sin colección) a nivel workspace.
   *
   * @deprecated Deja de responder el 2027-04-08. Usa `create` (`POST /collections/{collectionId}/items`).
   */
  createOrphan(body: Record<string, unknown>, params: { workspaceId?: number } = {}): Promise<Item> {
    const ws = this.client.resolveWorkspace(params.workspaceId);
    return this.client.request<Item>('POST', `/workspaces/${ws}/items`, { body });
  }

  /**
   * Importa hasta 5.000 items en una llamada. Con `keyField` actualiza el que ya existe
   * en vez de duplicarlo: `import(12, { keyField: 'sku', rows })`.
   */
  import(collectionId: number, body: ImportItemsParams): Promise<ItemImportResultDto> {
    return this.client.request('POST', `/collections/${collectionId}/items/import`, { body });
  }

  /** Reemplaza `data` completo (PUT): lo que no mandes se pierde. Para cambiar unas claves, `patchMerge`. */
  update(collectionId: number, id: number, body: UpdateItemParams): Promise<Item> {
    return this.client.request<Item>('PUT', `/collections/${collectionId}/items/${id}`, { body });
  }

  /**
   * Merge parcial del item (PATCH): solo pisa los campos enviados. Con `expectedUpdatedAt`
   * escribe solo si nadie lo cambió desde que lo leíste (si no, 409).
   */
  patchMerge(collectionId: number, id: number, body: PatchItemParams): Promise<Item> {
    return this.client.request<Item>('PATCH', `/collections/${collectionId}/items/${id}`, { body });
  }

  /**
   * Actualiza un solo campo del item.
   *
   * @deprecated Deja de responder el 2027-04-08. Usa `patchMerge` (`PATCH /collections/{collectionId}/items/{id}` con `data`).
   */
  patchField(collectionId: number, id: number, field: string, value: unknown): Promise<Item> {
    return this.client.request<Item>('PATCH', `/collections/${collectionId}/items/${id}/field`, {
      body: { field, value },
    });
  }

  /** Pausa (`vacation`) o reactiva (`active`) el item. */
  setStatus(id: number, status: ItemStatus): Promise<Item> {
    return this.client.request<Item>('PATCH', `/items/${id}/status`, { body: { status } });
  }

  /** Fija el código legible del item. */
  setCode(id: number, code: string): Promise<Item> {
    return this.client.request<Item>('PATCH', `/items/${id}/code`, { body: { code } });
  }

  /** Cambia la visibilidad del item (`private`/`listed`/`public`). */
  setVisibility(id: number, visibility: string): Promise<Item> {
    return this.client.request<Item>('PATCH', `/items/${id}/visibility`, { body: { visibility } });
  }

  /** Sube una imagen asociada al item (multipart). */
  uploadImage(
    id: number,
    source: Blob | ArrayBuffer | ArrayBufferView,
    opts: { filename: string; contentType?: string },
  ): Promise<ItemImageUploadResponseDto> {
    const form = new FormData();
    form.append('file', toBlob(source, opts.contentType), opts.filename);
    return this.client.request('POST', `/items/${id}/upload-image`, { body: form });
  }

  /** Sube/reemplaza la miniatura del item. Solo PNG, hasta 5 MB. */
  async uploadThumbnail(
    id: number,
    png: Blob | ArrayBuffer | ArrayBufferView,
    _opts?: { filename: string; contentType?: string },
  ): Promise<ItemThumbnailResponseDto> {
    return this.client.request('POST', `/items/${id}/thumbnail`, {
      body: { data_url: `data:image/png;base64,${await aBase64(png)}` },
    });
  }

  clearThumbnail(id: number): Promise<ItemOkResponseDto> {
    return this.client.request('DELETE', `/items/${id}/thumbnail`);
  }

  delete(id: number): Promise<ItemMessageResponseDto> {
    return this.client.request('DELETE', `/items/${id}`);
  }
}

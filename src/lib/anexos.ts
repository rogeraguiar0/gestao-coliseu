import { supabase } from "./supabase";

// ---------------------------------------------------------------------
// Limites (o bucket no Supabase também barra: 10 MB, só imagens)
// ---------------------------------------------------------------------
export const MAX_ORIGINAL = 10 * 1024 * 1024; // foto escolhida, antes de comprimir
export const MAX_POR_ITEM = 5;
const LADO_MAXIMO = 1280; // px, no lado maior
const ALVO_BYTES = 300 * 1024; // a foto comprimida tenta ficar abaixo disso
const TIPOS_ACEITOS = ["image/webp", "image/jpeg", "image/png"];

export type Anexo = {
  id: string;
  caminho: string;
  nome: string;
  tipo: string;
  tamanho: number;
  criado_em: string;
};

export function tamanhoLegivel(bytes: number) {
  if (bytes < 1024) return `${bytes} B`;
  if (bytes < 1024 * 1024) return `${Math.round(bytes / 1024)} KB`;
  return `${(bytes / 1024 / 1024).toFixed(1)} MB`;
}

const EXTENSAO: Record<string, string> = {
  "image/webp": "webp",
  "image/jpeg": "jpg",
  "image/png": "png",
};

// ---------------------------------------------------------------------
// Compressão no navegador: reduz o lado maior e salva em WebP (ou JPEG
// nos navegadores que não geram WebP), baixando a qualidade até caber.
// ---------------------------------------------------------------------
export async function comprimirImagem(
  arquivo: File
): Promise<{ blob: Blob; extensao: string }> {
  if (!arquivo.type.startsWith("image/")) {
    throw new Error(`"${arquivo.name}" não é uma imagem.`);
  }

  if (arquivo.size > MAX_ORIGINAL) {
    throw new Error(`"${arquivo.name}" passa de 10 MB.`);
  }

  let imagem: ImageBitmap;

  try {
    imagem = await createImageBitmap(arquivo, {
      imageOrientation: "from-image",
    });
  } catch {
    throw new Error(
      `Não foi possível ler "${arquivo.name}". Use uma foto JPG, PNG ou WebP.`
    );
  }

  const escala = Math.min(1, LADO_MAXIMO / Math.max(imagem.width, imagem.height));
  const largura = Math.max(1, Math.round(imagem.width * escala));
  const altura = Math.max(1, Math.round(imagem.height * escala));

  const canvas = document.createElement("canvas");
  canvas.width = largura;
  canvas.height = altura;

  const contexto = canvas.getContext("2d");

  if (!contexto) {
    imagem.close();
    throw new Error("Seu navegador não conseguiu preparar a imagem.");
  }

  contexto.drawImage(imagem, 0, 0, largura, altura);
  imagem.close();

  const gerar = (tipo: string, qualidade: number) =>
    new Promise<Blob | null>((resolve) =>
      canvas.toBlob(resolve, tipo, qualidade)
    );

  let melhor: Blob | null = null;

  for (const qualidade of [0.82, 0.7, 0.58, 0.45]) {
    let blob = await gerar("image/webp", qualidade);

    // navegador sem WebP devolve PNG (grande): usa JPEG no lugar
    if (!blob || blob.type !== "image/webp") {
      blob = await gerar("image/jpeg", qualidade);
    }

    if (blob) melhor = blob;
    if (melhor && melhor.size <= ALVO_BYTES) break;
  }

  if (!melhor || !TIPOS_ACEITOS.includes(melhor.type)) {
    throw new Error(`Não foi possível preparar "${arquivo.name}".`);
  }

  // foto que já era pequena e não precisou ser reduzida: mantém a original
  if (
    escala === 1 &&
    TIPOS_ACEITOS.includes(arquivo.type) &&
    arquivo.size <= melhor.size
  ) {
    return { blob: arquivo, extensao: EXTENSAO[arquivo.type] };
  }

  return { blob: melhor, extensao: EXTENSAO[melhor.type] };
}

// ---------------------------------------------------------------------
// Envio, listagem, links e exclusão
// ---------------------------------------------------------------------
// randomUUID só existe em contexto seguro (https ou localhost); fora dele usa getRandomValues
function novoUuid(): string {
  if (typeof crypto.randomUUID === "function") return crypto.randomUUID();
  const b = crypto.getRandomValues(new Uint8Array(16));
  b[6] = (b[6] & 0x0f) | 0x40;
  b[8] = (b[8] & 0x3f) | 0x80;
  const h = Array.from(b, (x) => x.toString(16).padStart(2, "0")).join("");
  return `${h.slice(0, 8)}-${h.slice(8, 12)}-${h.slice(12, 16)}-${h.slice(16, 20)}-${h.slice(20)}`;
}

export async function enviarAnexo(ocorrenciaId: string, arquivo: File) {
  const { blob, extensao } = await comprimirImagem(arquivo);
  const caminho = `ocorrencias/${ocorrenciaId}/${novoUuid()}.${extensao}`;

  const envio = await supabase.storage
    .from("anexos")
    .upload(caminho, blob, { contentType: blob.type, upsert: false });

  if (envio.error) {
    throw new Error(`Não foi possível enviar "${arquivo.name}": ${envio.error.message}`);
  }

  const { error } = await supabase.rpc("registrar_anexo", {
    p_ocorrencia_id: ocorrenciaId,
    p_caminho: caminho,
    p_nome: arquivo.name,
  });

  if (error) {
    // não deixa arquivo solto se o registro foi recusado
    await supabase.storage.from("anexos").remove([caminho]);
    throw new Error(error.message);
  }
}

export async function listarAnexos(ocorrenciaId: string): Promise<Anexo[]> {
  const { data, error } = await supabase
    .from("anexos")
    .select("id, caminho, nome, tipo, tamanho, criado_em")
    .eq("ocorrencia_id", ocorrenciaId)
    .order("criado_em");

  if (error) throw new Error(error.message);

  return (data ?? []) as Anexo[];
}

/** Links que valem por 1 hora (o bucket é privado). */
export async function linksTemporarios(caminhos: string[]) {
  const mapa: Record<string, string> = {};

  if (caminhos.length === 0) return mapa;

  const { data, error } = await supabase.storage
    .from("anexos")
    .createSignedUrls(caminhos, 3600);

  if (error) throw new Error(error.message);

  for (const item of data ?? []) {
    if (item.path && item.signedUrl) mapa[item.path] = item.signedUrl;
  }

  return mapa;
}

export async function excluirAnexo(anexoId: string) {
  const { data, error } = await supabase.rpc("excluir_anexo", {
    p_id: anexoId,
  });

  if (error) throw new Error(error.message);

  // o banco devolve o caminho; agora apaga o arquivo
  if (typeof data === "string") {
    await supabase.storage.from("anexos").remove([data]);
  }
}

/** Chamar antes de excluir a ocorrência: o banco apaga os registros, mas não os arquivos. */
export async function removerArquivosDaOcorrencia(ocorrenciaId: string) {
  try {
    const anexos = await listarAnexos(ocorrenciaId);

    if (anexos.length > 0) {
      await supabase.storage
        .from("anexos")
        .remove(anexos.map((a) => a.caminho));
    }
  } catch {
    // se falhar, a ocorrência ainda pode ser excluída; no pior caso sobra um arquivo pequeno
  }
}
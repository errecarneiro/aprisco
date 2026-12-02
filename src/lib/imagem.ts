/** Reduz a foto no próprio celular antes de enviar (quadrada, até 640px, JPEG) */
export async function prepararFoto(arquivo: File, lado = 640): Promise<Blob> {
  const bitmap = await createImageBitmap(arquivo).catch(() => null)
  const fonte: CanvasImageSource & { width: number; height: number } = bitmap ?? (await carregarImagem(arquivo))
  const menor = Math.min(fonte.width, fonte.height)
  const tamanho = Math.min(lado, menor)
  const canvas = document.createElement("canvas")
  canvas.width = tamanho
  canvas.height = tamanho
  const g = canvas.getContext("2d")
  if (!g) throw new Error("Não foi possível preparar a foto.")
  // recorte central quadrado
  g.drawImage(fonte, (fonte.width - menor) / 2, (fonte.height - menor) / 2, menor, menor, 0, 0, tamanho, tamanho)
  bitmap?.close()
  return new Promise((ok, erro) => canvas.toBlob((b) => (b ? ok(b) : erro(new Error("Não foi possível preparar a foto."))), "image/jpeg", 0.85))
}

function carregarImagem(arquivo: File) {
  return new Promise<HTMLImageElement>((ok, erro) => {
    const img = new Image()
    img.onload = () => ok(img)
    img.onerror = () => erro(new Error("Esse arquivo não é uma foto."))
    img.src = URL.createObjectURL(arquivo)
  })
}

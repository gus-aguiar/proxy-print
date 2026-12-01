/// <reference lib="webworker" />
import { buildPdf, type ImageBytes, type PdfOptions } from './lib/pdf'

export type WorkerIn = { images: ImageBytes[]; options: PdfOptions }
export type WorkerOut = { type: 'progress'; done: number; total: number } | { type: 'done'; pdf: Uint8Array } | { type: 'error'; message: string }

self.onmessage = async (e: MessageEvent<WorkerIn>) => {
  const post = (m: WorkerOut, t: Transferable[] = []) => (self as unknown as DedicatedWorkerGlobalScope).postMessage(m, t)
  try {
    const pdf = await buildPdf(e.data.images, e.data.options, (done, total) => post({ type: 'progress', done, total }))
    post({ type: 'done', pdf }, [pdf.buffer])
  } catch (err) {
    post({ type: 'error', message: (err as Error).message })
  }
}

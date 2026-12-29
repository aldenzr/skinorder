/* builds the symbol's distance fields off the page's thread */
import { buildField } from './logoField'
self.onmessage = async (e: MessageEvent<{ d: string; unit: number }>) => {
  try {
    const f = await buildField(e.data.d, e.data.unit)
    delete f.dbg
    ;(self as unknown as Worker).postMessage({ ok: true, f }, [f.env.buffer])
  } catch (err) {
    ;(self as unknown as Worker).postMessage({ ok: false, err: String(err) })
  }
}

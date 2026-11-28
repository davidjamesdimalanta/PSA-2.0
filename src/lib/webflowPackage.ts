import type { WaveConfig } from '../types'
import { serializeExportConfig } from './configExport'
import { createWebflowEmbed } from './webflowExport'

const encoder = new TextEncoder()
const crcTable = Uint32Array.from({ length: 256 }, (_, value) => {
  for (let bit = 0; bit < 8; bit += 1) value = value & 1 ? 0xedb88320 ^ (value >>> 1) : value >>> 1
  return value >>> 0
})

function crc32(bytes: Uint8Array) {
  let crc = 0xffffffff
  for (const value of bytes) crc = crcTable[(crc ^ value) & 0xff] ^ (crc >>> 8)
  return (crc ^ 0xffffffff) >>> 0
}

/** Four UTF-8 files, stored without compression; no ZIP runtime dependency. */
function createZip(files: Record<string, string>) {
  const localParts: BlobPart[] = []
  const centralParts: Uint8Array<ArrayBuffer>[] = []
  let localSize = 0
  let centralSize = 0

  for (const [path, text] of Object.entries(files)) {
    const name = encoder.encode(path)
    const data = encoder.encode(text)
    if (data.length > 0xffffffff || localSize + data.length > 0xffffffff) {
      throw new Error('This configuration exceeds the Webflow package size limit.')
    }
    const checksum = crc32(data)
    const local = new Uint8Array(30 + name.length)
    const localView = new DataView(local.buffer)
    localView.setUint32(0, 0x04034b50, true)
    localView.setUint16(4, 20, true)
    localView.setUint16(6, 0x0800, true)
    localView.setUint16(12, 0x21, true) // 1 January 1980, a valid deterministic ZIP date.
    localView.setUint32(14, checksum, true)
    localView.setUint32(18, data.length, true)
    localView.setUint32(22, data.length, true)
    localView.setUint16(26, name.length, true)
    local.set(name, 30)
    localParts.push(local, data)

    const central = new Uint8Array(46 + name.length)
    const centralView = new DataView(central.buffer)
    centralView.setUint32(0, 0x02014b50, true)
    centralView.setUint16(4, 20, true)
    centralView.setUint16(6, 20, true)
    centralView.setUint16(8, 0x0800, true)
    centralView.setUint16(14, 0x21, true)
    centralView.setUint32(16, checksum, true)
    centralView.setUint32(20, data.length, true)
    centralView.setUint32(24, data.length, true)
    centralView.setUint16(28, name.length, true)
    centralView.setUint32(42, localSize, true)
    central.set(name, 46)
    centralParts.push(central)
    localSize += local.length + data.length
    centralSize += central.length
  }

  const end = new Uint8Array(22)
  const endView = new DataView(end.buffer)
  endView.setUint32(0, 0x06054b50, true)
  endView.setUint16(8, centralParts.length, true)
  endView.setUint16(10, centralParts.length, true)
  endView.setUint32(12, centralSize, true)
  endView.setUint32(16, localSize, true)
  return new Blob([...localParts, ...centralParts, end], { type: 'application/zip' })
}

/** Small Webflow markup plus the exact standalone GPU runtime in a separate file. */
export function createWebflowPackage(config: WaveConfig): Blob {
  const fullEmbed = createWebflowEmbed(config)
  const openingTag = '<script type="module">'
  const scriptStart = fullEmbed.indexOf(openingTag)
  const scriptEnd = fullEmbed.lastIndexOf('</script>')
  if (scriptStart < 0 || scriptEnd < scriptStart) {
    throw new Error('The runtime could not be separated from the embed. Please export again.')
  }

  const runtime = fullEmbed.slice(scriptStart + openingTag.length, scriptEnd)
  const markup = fullEmbed.slice(0, scriptStart)
    + '<!-- For Webflow, replace ./morph-field.js with the public URL of the uploaded JS file. -->\n'
    + '<script type="module" src="./morph-field.js"></script>\n'
  if (encoder.encode(markup).length >= 50_000) {
    throw new Error('The embed markup exceeds the safe limit for Webflow’s 50,000-character Code Embed.')
  }

  const readme = `# Morph Field — Webflow package

This package separates the small Code Embed markup from the full graphics runtime.
The runtime includes this configuration, the Studio shader, and any truck/mine target data.
No Pronto or Caterpillar assets need to be downloaded separately for the generated morph.

## Files

- embed.html: paste only this file's contents into a Webflow Code Embed element.
- morph-field.js: the full ES module runtime; host this file separately.
- config.json: the exact Studio configuration for safekeeping and code integration.

## Publish in Webflow

1. Upload morph-field.js to a static host or CDN you control. Use a unique folder or
   filename for this visual so a later export does not overwrite a different one.
2. Copy its actual public HTTPS URL. It must return JavaScript, not a download page,
   login page, or HTML preview. Serve it with a JavaScript MIME type. If it is on a
   different domain, the host must allow your site's origin through CORS.
3. Open embed.html and replace ./morph-field.js in the script src attribute with
   that URL. The relative path supplied in this package is for local/same-folder
   hosting; it does not mean the file has already been uploaded to Webflow.
4. Add a Code Embed element in Webflow and paste the edited embed.html contents.
   Give its parent a real height. The supplied wrapper has a 480 px minimum height;
   adjust that minimum to suit your placement. Keep the inner fixed reference width
   to retain the Studio composition and avoid stretching the wave or truck.
5. Publish to your staging domain and test hover, pointer interaction, and sizing.
   Designer preview may not run third-party scripts the same way a published page does.

The file uses the same pinned Three.js module import as Copy embed, served from
cdn.jsdelivr.net. Your content security policy must allow that module and your JS host.
Ask your host to enable gzip or Brotli for the JS response to reduce download size.

## Multiple visuals and updates

Generate a separate package for each placement. Keep each embed's generated element
IDs and its matching JS file together. Give each runtime a unique URL: JavaScript
modules execute once per URL, so reusing one file for several copies will not create
independent canvases. For an update, upload the new runtime and replace the matching
embed markup as well. Editing config.json alone does not change morph-field.js;
apply the desired settings in the Studio and download a fresh package instead.

## Local preview

Serve the extracted folder with a local HTTP server, then visit embed.html. Its
default ./morph-field.js path works when both files are served from the same folder.
Opening embed.html directly as a file may fail because browser ES modules use CORS.

This download does not publish or upload anything. No hosted URL is assumed.

Webflow documents its 50,000-character limit and recommends externally hosted
scripts for longer code: https://help.webflow.com/hc/en-us/articles/33961332238611-Custom-code-embed
`

  return createZip({
    'embed.html': markup,
    'morph-field.js': runtime,
    'config.json': serializeExportConfig(config),
    'README.md': readme,
  })
}

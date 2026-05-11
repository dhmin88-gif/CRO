import type {Orientation, SlideDraft, ThemePreset} from './types';

const EMU_PER_INCH = 914400;

interface PptxOptions {
  orientation: Orientation;
  slides: SlideDraft[];
  theme: ThemePreset;
  topic: string;
}

interface ZipEntry {
  name: string;
  data: Uint8Array;
  crc: number;
}

const encoder = new TextEncoder();

const crcTable = (() => {
  const table = new Uint32Array(256);
  for (let i = 0; i < 256; i += 1) {
    let c = i;
    for (let k = 0; k < 8; k += 1) {
      c = c & 1 ? 0xedb88320 ^ (c >>> 1) : c >>> 1;
    }
    table[i] = c >>> 0;
  }
  return table;
})();

function crc32(data: Uint8Array): number {
  let crc = 0xffffffff;
  for (const byte of data) {
    crc = crcTable[(crc ^ byte) & 0xff] ^ (crc >>> 8);
  }
  return (crc ^ 0xffffffff) >>> 0;
}

function xmlEscape(value: string): string {
  return value
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;')
    .replace(/'/g, '&apos;');
}

function hex(value: string): string {
  return value.replace('#', '').toUpperCase();
}

function inches(value: number): number {
  return Math.round(value * EMU_PER_INCH);
}

function slideSize(orientation: Orientation) {
  return orientation === 'landscape'
    ? {width: inches(13.333), height: inches(7.5)}
    : {width: inches(7.5), height: inches(13.333)};
}

function textRun(text: string, fontSize: number, color: string, bold = false) {
  return `<a:r><a:rPr lang="ko-KR" sz="${fontSize * 100}"${bold ? ' b="1"' : ''}><a:solidFill><a:srgbClr val="${hex(color)}"/></a:solidFill><a:latin typeface="Aptos"/><a:ea typeface="Malgun Gothic"/></a:rPr><a:t>${xmlEscape(text)}</a:t></a:r>`;
}

function textBox(id: number, x: number, y: number, w: number, h: number, paragraphs: string[], fontSize: number, color: string, bold = false) {
  const body = paragraphs
    .map((paragraph) => `<a:p>${textRun(paragraph, fontSize, color, bold)}<a:endParaRPr lang="ko-KR" sz="${fontSize * 100}"/></a:p>`)
    .join('');

  return `<p:sp><p:nvSpPr><p:cNvPr id="${id}" name="Text ${id}"/><p:cNvSpPr txBox="1"/><p:nvPr/></p:nvSpPr><p:spPr><a:xfrm><a:off x="${x}" y="${y}"/><a:ext cx="${w}" cy="${h}"/></a:xfrm><a:prstGeom prst="rect"><a:avLst/></a:prstGeom><a:noFill/><a:ln><a:noFill/></a:ln></p:spPr><p:txBody><a:bodyPr wrap="square" anchor="t"/><a:lstStyle/>${body}</p:txBody></p:sp>`;
}

function rect(id: number, x: number, y: number, w: number, h: number, color: string, alpha = 100000) {
  const alphaNode = alpha < 100000 ? `<a:alpha val="${alpha}"/>` : '';
  return `<p:sp><p:nvSpPr><p:cNvPr id="${id}" name="Shape ${id}"/><p:cNvSpPr/><p:nvPr/></p:nvSpPr><p:spPr><a:xfrm><a:off x="${x}" y="${y}"/><a:ext cx="${w}" cy="${h}"/></a:xfrm><a:prstGeom prst="roundRect"><a:avLst/></a:prstGeom><a:solidFill><a:srgbClr val="${hex(color)}">${alphaNode}</a:srgbClr></a:solidFill><a:ln><a:noFill/></a:ln></p:spPr></p:sp>`;
}

function slideXml(slide: SlideDraft, index: number, options: PptxOptions) {
  const {width, height} = slideSize(options.orientation);
  const margin = Math.round(Math.min(width, height) * 0.075);
  const isCover = index === 0;
  const titleSize = options.orientation === 'landscape' ? (isCover ? 34 : 25) : (isCover ? 30 : 23);
  const bodySize = options.orientation === 'landscape' ? 15 : 14;
  const visualX = options.orientation === 'landscape' ? Math.round(width * 0.61) : margin;
  const visualY = options.orientation === 'landscape' ? Math.round(height * 0.22) : Math.round(height * 0.56);
  const visualW = options.orientation === 'landscape' ? Math.round(width * 0.31) : width - margin * 2;
  const visualH = options.orientation === 'landscape' ? Math.round(height * 0.58) : Math.round(height * 0.28);
  const textW = options.orientation === 'landscape' ? Math.round(width * 0.5) : width - margin * 2;
  const accentW = options.orientation === 'landscape' ? Math.round(width * 0.022) : width;
  const accentH = options.orientation === 'landscape' ? height : Math.round(height * 0.018);

  const bulletParagraphs = slide.bullets.map((bullet) => `• ${bullet}`);
  const shapes = [
    rect(2, 0, 0, width, height, options.theme.background),
    rect(3, 0, 0, accentW, accentH, options.theme.primary),
    rect(4, visualX, visualY, visualW, visualH, options.theme.surface, 92000),
    rect(5, visualX + Math.round(visualW * 0.08), visualY + Math.round(visualH * 0.12), Math.round(visualW * 0.84), Math.round(visualH * 0.08), options.theme.accent),
    rect(6, visualX + Math.round(visualW * 0.08), visualY + Math.round(visualH * 0.32), Math.round(visualW * 0.56), Math.round(visualH * 0.08), options.theme.secondary, 86000),
    rect(7, visualX + Math.round(visualW * 0.08), visualY + Math.round(visualH * 0.52), Math.round(visualW * 0.72), Math.round(visualH * 0.08), options.theme.primary, 76000),
    textBox(8, margin, margin, textW, Math.round(height * 0.17), [slide.label], 9, options.theme.accent, true),
    textBox(9, margin, margin + Math.round(height * 0.08), textW, Math.round(height * 0.22), [slide.title], titleSize, options.theme.text, true),
    textBox(10, margin, margin + Math.round(height * 0.27), textW, Math.round(height * 0.13), [slide.subtitle], bodySize, options.theme.muted),
    textBox(11, margin, margin + Math.round(height * 0.43), textW, Math.round(height * 0.38), bulletParagraphs, bodySize, options.theme.text),
    textBox(12, visualX + Math.round(visualW * 0.1), visualY + Math.round(visualH * 0.72), Math.round(visualW * 0.8), Math.round(visualH * 0.18), [slide.visualHint], 11, options.theme.muted, true),
    textBox(13, width - margin - inches(1.2), height - margin, inches(1.2), inches(0.25), [`${index + 1}/${options.slides.length}`], 9, options.theme.muted),
  ].join('');

  return `<?xml version="1.0" encoding="UTF-8" standalone="yes"?><p:sld xmlns:a="http://schemas.openxmlformats.org/drawingml/2006/main" xmlns:r="http://schemas.openxmlformats.org/officeDocument/2006/relationships" xmlns:p="http://schemas.openxmlformats.org/presentationml/2006/main"><p:cSld><p:spTree><p:nvGrpSpPr><p:cNvPr id="1" name=""/><p:cNvGrpSpPr/><p:nvPr/></p:nvGrpSpPr><p:grpSpPr><a:xfrm><a:off x="0" y="0"/><a:ext cx="0" cy="0"/><a:chOff x="0" y="0"/><a:chExt cx="0" cy="0"/></a:xfrm></p:grpSpPr>${shapes}</p:spTree></p:cSld><p:clrMapOvr><a:masterClrMapping/></p:clrMapOvr></p:sld>`;
}

function contentTypes(slideCount: number) {
  const slideOverrides = Array.from({length: slideCount}, (_, i) => `<Override PartName="/ppt/slides/slide${i + 1}.xml" ContentType="application/vnd.openxmlformats-officedocument.presentationml.slide+xml"/>`).join('');
  return `<?xml version="1.0" encoding="UTF-8" standalone="yes"?><Types xmlns="http://schemas.openxmlformats.org/package/2006/content-types"><Default Extension="rels" ContentType="application/vnd.openxmlformats-package.relationships+xml"/><Default Extension="xml" ContentType="application/xml"/><Override PartName="/docProps/app.xml" ContentType="application/vnd.openxmlformats-officedocument.extended-properties+xml"/><Override PartName="/docProps/core.xml" ContentType="application/vnd.openxmlformats-package.core-properties+xml"/><Override PartName="/ppt/presentation.xml" ContentType="application/vnd.openxmlformats-officedocument.presentationml.presentation.main+xml"/><Override PartName="/ppt/theme/theme1.xml" ContentType="application/vnd.openxmlformats-officedocument.theme+xml"/><Override PartName="/ppt/slideMasters/slideMaster1.xml" ContentType="application/vnd.openxmlformats-officedocument.presentationml.slideMaster+xml"/><Override PartName="/ppt/slideLayouts/slideLayout1.xml" ContentType="application/vnd.openxmlformats-officedocument.presentationml.slideLayout+xml"/>${slideOverrides}</Types>`;
}

function presentationXml(options: PptxOptions) {
  const {width, height} = slideSize(options.orientation);
  const slideIds = options.slides.map((_, i) => `<p:sldId id="${256 + i}" r:id="rId${i + 2}"/>`).join('');
  return `<?xml version="1.0" encoding="UTF-8" standalone="yes"?><p:presentation xmlns:a="http://schemas.openxmlformats.org/drawingml/2006/main" xmlns:r="http://schemas.openxmlformats.org/officeDocument/2006/relationships" xmlns:p="http://schemas.openxmlformats.org/presentationml/2006/main"><p:sldMasterIdLst><p:sldMasterId id="2147483648" r:id="rId1"/></p:sldMasterIdLst><p:sldIdLst>${slideIds}</p:sldIdLst><p:sldSz cx="${width}" cy="${height}" type="custom"/><p:notesSz cx="6858000" cy="9144000"/><p:defaultTextStyle/></p:presentation>`;
}

function presentationRels(slideCount: number) {
  const slideRels = Array.from({length: slideCount}, (_, i) => `<Relationship Id="rId${i + 2}" Type="http://schemas.openxmlformats.org/officeDocument/2006/relationships/slide" Target="slides/slide${i + 1}.xml"/>`).join('');
  return `<?xml version="1.0" encoding="UTF-8" standalone="yes"?><Relationships xmlns="http://schemas.openxmlformats.org/package/2006/relationships"><Relationship Id="rId1" Type="http://schemas.openxmlformats.org/officeDocument/2006/relationships/slideMaster" Target="slideMasters/slideMaster1.xml"/>${slideRels}</Relationships>`;
}

const rootRels = `<?xml version="1.0" encoding="UTF-8" standalone="yes"?><Relationships xmlns="http://schemas.openxmlformats.org/package/2006/relationships"><Relationship Id="rId1" Type="http://schemas.openxmlformats.org/officeDocument/2006/relationships/officeDocument" Target="ppt/presentation.xml"/><Relationship Id="rId2" Type="http://schemas.openxmlformats.org/package/2006/relationships/metadata/core-properties" Target="docProps/core.xml"/><Relationship Id="rId3" Type="http://schemas.openxmlformats.org/officeDocument/2006/relationships/extended-properties" Target="docProps/app.xml"/></Relationships>`;
const slideMaster = `<?xml version="1.0" encoding="UTF-8" standalone="yes"?><p:sldMaster xmlns:a="http://schemas.openxmlformats.org/drawingml/2006/main" xmlns:r="http://schemas.openxmlformats.org/officeDocument/2006/relationships" xmlns:p="http://schemas.openxmlformats.org/presentationml/2006/main"><p:cSld><p:spTree><p:nvGrpSpPr><p:cNvPr id="1" name=""/><p:cNvGrpSpPr/><p:nvPr/></p:nvGrpSpPr><p:grpSpPr><a:xfrm><a:off x="0" y="0"/><a:ext cx="0" cy="0"/><a:chOff x="0" y="0"/><a:chExt cx="0" cy="0"/></a:xfrm></p:grpSpPr></p:spTree></p:cSld><p:clrMap bg1="lt1" tx1="dk1" bg2="lt2" tx2="dk2" accent1="accent1" accent2="accent2" accent3="accent3" accent4="accent4" accent5="accent5" accent6="accent6" hlink="hlink" folHlink="folHlink"/><p:sldLayoutIdLst><p:sldLayoutId id="2147483649" r:id="rId1"/></p:sldLayoutIdLst><p:txStyles><p:titleStyle/><p:bodyStyle/><p:otherStyle/></p:txStyles></p:sldMaster>`;
const slideMasterRels = `<?xml version="1.0" encoding="UTF-8" standalone="yes"?><Relationships xmlns="http://schemas.openxmlformats.org/package/2006/relationships"><Relationship Id="rId1" Type="http://schemas.openxmlformats.org/officeDocument/2006/relationships/slideLayout" Target="../slideLayouts/slideLayout1.xml"/><Relationship Id="rId2" Type="http://schemas.openxmlformats.org/officeDocument/2006/relationships/theme" Target="../theme/theme1.xml"/></Relationships>`;
const slideLayout = `<?xml version="1.0" encoding="UTF-8" standalone="yes"?><p:sldLayout xmlns:a="http://schemas.openxmlformats.org/drawingml/2006/main" xmlns:r="http://schemas.openxmlformats.org/officeDocument/2006/relationships" xmlns:p="http://schemas.openxmlformats.org/presentationml/2006/main" type="blank" preserve="1"><p:cSld name="Blank"><p:spTree><p:nvGrpSpPr><p:cNvPr id="1" name=""/><p:cNvGrpSpPr/><p:nvPr/></p:nvGrpSpPr><p:grpSpPr><a:xfrm><a:off x="0" y="0"/><a:ext cx="0" cy="0"/><a:chOff x="0" y="0"/><a:chExt cx="0" cy="0"/></a:xfrm></p:grpSpPr></p:spTree></p:cSld><p:clrMapOvr><a:masterClrMapping/></p:clrMapOvr></p:sldLayout>`;
const slideLayoutRels = `<?xml version="1.0" encoding="UTF-8" standalone="yes"?><Relationships xmlns="http://schemas.openxmlformats.org/package/2006/relationships"><Relationship Id="rId1" Type="http://schemas.openxmlformats.org/officeDocument/2006/relationships/slideMaster" Target="../slideMasters/slideMaster1.xml"/></Relationships>`;
const theme = `<?xml version="1.0" encoding="UTF-8" standalone="yes"?><a:theme xmlns:a="http://schemas.openxmlformats.org/drawingml/2006/main" name="Draft Theme"><a:themeElements><a:clrScheme name="Draft"><a:dk1><a:srgbClr val="111827"/></a:dk1><a:lt1><a:srgbClr val="FFFFFF"/></a:lt1><a:dk2><a:srgbClr val="1F2937"/></a:dk2><a:lt2><a:srgbClr val="F8FAFC"/></a:lt2><a:accent1><a:srgbClr val="2563EB"/></a:accent1><a:accent2><a:srgbClr val="7C3AED"/></a:accent2><a:accent3><a:srgbClr val="14B8A6"/></a:accent3><a:accent4><a:srgbClr val="F97316"/></a:accent4><a:accent5><a:srgbClr val="E11D48"/></a:accent5><a:accent6><a:srgbClr val="64748B"/></a:accent6><a:hlink><a:srgbClr val="2563EB"/></a:hlink><a:folHlink><a:srgbClr val="7C3AED"/></a:folHlink></a:clrScheme><a:fontScheme name="Aptos"><a:majorFont><a:latin typeface="Aptos Display"/><a:ea typeface="Malgun Gothic"/></a:majorFont><a:minorFont><a:latin typeface="Aptos"/><a:ea typeface="Malgun Gothic"/></a:minorFont></a:fontScheme><a:fmtScheme name="Draft"><a:fillStyleLst><a:solidFill><a:schemeClr val="phClr"/></a:solidFill></a:fillStyleLst><a:lnStyleLst><a:ln w="6350"><a:solidFill><a:schemeClr val="phClr"/></a:solidFill></a:ln></a:lnStyleLst><a:effectStyleLst><a:effectStyle><a:effectLst/></a:effectStyle></a:effectStyleLst><a:bgFillStyleLst><a:solidFill><a:schemeClr val="phClr"/></a:solidFill></a:bgFillStyleLst></a:fmtScheme></a:themeElements></a:theme>`;

function coreXml(topic: string) {
  const now = new Date().toISOString();
  return `<?xml version="1.0" encoding="UTF-8" standalone="yes"?><cp:coreProperties xmlns:cp="http://schemas.openxmlformats.org/package/2006/metadata/core-properties" xmlns:dc="http://purl.org/dc/elements/1.1/" xmlns:dcterms="http://purl.org/dc/terms/" xmlns:dcmitype="http://purl.org/dc/dcmitype/" xmlns:xsi="http://www.w3.org/2001/XMLSchema-instance"><dc:title>${xmlEscape(topic)} PPT 시안</dc:title><dc:creator>PPT 시안 제작기</dc:creator><cp:lastModifiedBy>PPT 시안 제작기</cp:lastModifiedBy><dcterms:created xsi:type="dcterms:W3CDTF">${now}</dcterms:created><dcterms:modified xsi:type="dcterms:W3CDTF">${now}</dcterms:modified></cp:coreProperties>`;
}

function appXml(slideCount: number) {
  return `<?xml version="1.0" encoding="UTF-8" standalone="yes"?><Properties xmlns="http://schemas.openxmlformats.org/officeDocument/2006/extended-properties" xmlns:vt="http://schemas.openxmlformats.org/officeDocument/2006/docPropsVTypes"><Application>PPT 시안 제작기</Application><PresentationFormat>Custom</PresentationFormat><Slides>${slideCount}</Slides><Company></Company></Properties>`;
}

function addFile(entries: ZipEntry[], name: string, content: string) {
  const data = encoder.encode(content);
  entries.push({name, data, crc: crc32(data)});
}

function writeUint16(buffer: Uint8Array, offset: number, value: number) {
  buffer[offset] = value & 0xff;
  buffer[offset + 1] = (value >>> 8) & 0xff;
}

function writeUint32(buffer: Uint8Array, offset: number, value: number) {
  buffer[offset] = value & 0xff;
  buffer[offset + 1] = (value >>> 8) & 0xff;
  buffer[offset + 2] = (value >>> 16) & 0xff;
  buffer[offset + 3] = (value >>> 24) & 0xff;
}

function createZip(entries: ZipEntry[]) {
  const fileRecords: Uint8Array[] = [];
  const centralRecords: Uint8Array[] = [];
  let offset = 0;

  for (const entry of entries) {
    const name = encoder.encode(entry.name);
    const local = new Uint8Array(30 + name.length + entry.data.length);
    writeUint32(local, 0, 0x04034b50);
    writeUint16(local, 4, 20);
    writeUint16(local, 6, 0);
    writeUint16(local, 8, 0);
    writeUint16(local, 10, 0);
    writeUint16(local, 12, 0);
    writeUint32(local, 14, entry.crc);
    writeUint32(local, 18, entry.data.length);
    writeUint32(local, 22, entry.data.length);
    writeUint16(local, 26, name.length);
    local.set(name, 30);
    local.set(entry.data, 30 + name.length);
    fileRecords.push(local);

    const central = new Uint8Array(46 + name.length);
    writeUint32(central, 0, 0x02014b50);
    writeUint16(central, 4, 20);
    writeUint16(central, 6, 20);
    writeUint16(central, 8, 0);
    writeUint16(central, 10, 0);
    writeUint16(central, 12, 0);
    writeUint16(central, 14, 0);
    writeUint32(central, 16, entry.crc);
    writeUint32(central, 20, entry.data.length);
    writeUint32(central, 24, entry.data.length);
    writeUint16(central, 28, name.length);
    writeUint32(central, 42, offset);
    central.set(name, 46);
    centralRecords.push(central);
    offset += local.length;
  }

  const centralSize = centralRecords.reduce((sum, record) => sum + record.length, 0);
  const end = new Uint8Array(22);
  writeUint32(end, 0, 0x06054b50);
  writeUint16(end, 8, entries.length);
  writeUint16(end, 10, entries.length);
  writeUint32(end, 12, centralSize);
  writeUint32(end, 16, offset);

  return new Blob([...fileRecords, ...centralRecords, end], {
    type: 'application/vnd.openxmlformats-officedocument.presentationml.presentation',
  });
}

export function buildPptx(options: PptxOptions) {
  const entries: ZipEntry[] = [];
  addFile(entries, '[Content_Types].xml', contentTypes(options.slides.length));
  addFile(entries, '_rels/.rels', rootRels);
  addFile(entries, 'docProps/core.xml', coreXml(options.topic));
  addFile(entries, 'docProps/app.xml', appXml(options.slides.length));
  addFile(entries, 'ppt/presentation.xml', presentationXml(options));
  addFile(entries, 'ppt/_rels/presentation.xml.rels', presentationRels(options.slides.length));
  addFile(entries, 'ppt/theme/theme1.xml', theme);
  addFile(entries, 'ppt/slideMasters/slideMaster1.xml', slideMaster);
  addFile(entries, 'ppt/slideMasters/_rels/slideMaster1.xml.rels', slideMasterRels);
  addFile(entries, 'ppt/slideLayouts/slideLayout1.xml', slideLayout);
  addFile(entries, 'ppt/slideLayouts/_rels/slideLayout1.xml.rels', slideLayoutRels);
  options.slides.forEach((slide, index) => addFile(entries, `ppt/slides/slide${index + 1}.xml`, slideXml(slide, index, options)));
  return createZip(entries);
}

export function downloadPptx(blob: Blob, topic: string) {
  const safeTopic = topic.trim().replace(/[\\/:*?"<>|]/g, '').replace(/\s+/g, '-').slice(0, 40) || 'presentation-draft';
  const url = URL.createObjectURL(blob);
  const anchor = document.createElement('a');
  anchor.href = url;
  anchor.download = `${safeTopic}-ppt-draft.pptx`;
  document.body.appendChild(anchor);
  anchor.click();
  anchor.remove();
  URL.revokeObjectURL(url);
}

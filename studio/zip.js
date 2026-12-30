// 압축하지 않는 ZIP을 만든다. 이름은 영문이고 크기는 수십 MB까지라 가장 단순한 형식이면 된다
// zip([{ name, data: Uint8Array }]) → Blob
window.zip = (files) => {
  const table = Uint32Array.from({ length: 256 }, (_, n) => { for (let k = 0; k < 8; k++) n = n & 1 ? 0xedb88320 ^ (n >>> 1) : n >>> 1; return n; });
  const crc = (d) => { let c = ~0; for (const b of d) c = table[(c ^ b) & 255] ^ (c >>> 8); return ~c >>> 0; };
  const now = new Date(), time = (now.getHours() << 11) | (now.getMinutes() << 5) | (now.getSeconds() >> 1), day = ((now.getFullYear() - 1980) << 9) | ((now.getMonth() + 1) << 5) | now.getDate();
  // [값, 바이트 수]를 이어 붙인다
  const pack = (fields) => { const v = new DataView(new ArrayBuffer(fields.reduce((n, [, s]) => n + s, 0))); let at = 0; for (const [x, s] of fields) { s === 4 ? v.setUint32(at, x, true) : v.setUint16(at, x, true); at += s; } return v.buffer; };
  const body = [], index = []; let at = 0, indexSize = 0;
  for (const { name, data } of files) {
    const n = new TextEncoder().encode(name), same = [[20, 2], [0x800, 2], [0, 2], [time, 2], [day, 2], [crc(data), 4], [data.length, 4], [data.length, 4], [n.length, 2], [0, 2]];
    body.push(pack([[0x04034b50, 4], ...same]), n, data);
    index.push(pack([[0x02014b50, 4], [20, 2], ...same, [0, 2], [0, 2], [0, 2], [0, 4], [at, 4]]), n);
    at += 30 + n.length + data.length; indexSize += 46 + n.length;
  }
  return new Blob([...body, ...index, pack([[0x06054b50, 4], [0, 2], [0, 2], [files.length, 2], [files.length, 2], [indexSize, 4], [at, 4], [0, 2]])], { type: 'application/zip' });
};

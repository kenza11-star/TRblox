export async function verifyNativeExport(data,projectId,revision,cryptoApi=globalThis.crypto){
 if(data?.changed!==true||data.projectId!==projectId||data.revision!==revision)throw Error('Project revision changed. Refresh and try again.');
 if(typeof data.xml!=='string'||typeof data.filename!=='string'||!/^[-_a-zA-Z0-9]+\.rbxlx$/.test(data.filename)||!Array.isArray(data.compatibility?.warnings))throw Error('Invalid native export');
 const bytes=new TextEncoder().encode(data.xml);
 if(bytes.byteLength!==data.bytes)throw Error('Native export byte count mismatch');
 const hash=Array.from(new Uint8Array(await cryptoApi.subtle.digest('SHA-256',bytes)),v=>v.toString(16).padStart(2,'0')).join('');
 if(hash!==data.sha256)throw Error('Native export checksum mismatch');
 return data;
}

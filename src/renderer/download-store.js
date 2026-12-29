// Keep the index small. Reading the shelf must not deserialize every hand-painted PNG.
let opening;
function database() {
  if (!opening) opening = new Promise((resolve, reject) => {
    const request = indexedDB.open('maotao.downloads.v1', 1);
    request.onupgradeneeded = () => {
      const db = request.result;
      db.createObjectStore('index', { keyPath: 'key' }).createIndex('owner', 'owner');
      db.createObjectStore('design');
    };
    request.onsuccess = () => {
      const db = request.result;
      db.onversionchange = () => { db.close(); opening = null; };
      resolve(db);
    };
    request.onerror = () => reject(request.error);
  }).catch(error => { opening = null; throw error; });
  return opening;
}

async function read(store, select) {
  const db = await database();
  return new Promise((resolve, reject) => {
    const request = select(db.transaction(store).objectStore(store));
    request.onsuccess = () => resolve(request.result);
    request.onerror = () => reject(request.error);
  });
}

const keyOf = (owner, row) => [owner, row.kind, row.id];
export const downloadIndex = owner => read('index', store => store.index('owner').getAll(owner));
export const localDesign = (owner, row) => read('design', store => store.get(keyOf(owner, row)));

async function commit(owner, row, data) {
  const db = await database();
  const key = keyOf(owner, row);
  return new Promise((resolve, reject) => {
    const tx = db.transaction(['index','design'], 'readwrite');
    tx.oncomplete = () => resolve();
    tx.onabort = () => reject(tx.error || Error('本机存储不可用'));
    const index = tx.objectStore('index'), designs = tx.objectStore('design');
    const current=index.get(key);
    current.onsuccess=()=>{
      // The menu and the console share the database. A delayed response must
      // never restore a removed item or replace a more recent download.
      const prior=current.result?.revision || 0;
      if (prior>row.revision || (data && prior===row.revision)) return;
      if (data) {
        index.put({ ...row, owner, key });
        designs.put(data, key);
      } else {
        // Retain the cursor so the next explicit download can restore the file.
        const { id, kind, revision } = row;
        index.put({ key, owner, id, kind, revision, removed: true });
        designs.delete(key);
      }
    };
  });
}

export const removeDownload = (owner, row) => commit(owner, row, null);

// Process changes in revision order. An interruption resumes after the last
// *committed* design. Never advance past an unsuccessful local write.
export async function syncDownloads({ service, owner, publicId, cursor, valid, decode, onSaved }) {
  const limit = 40;
  while (valid()) {
    const page = await service.downloads(cursor);
    if (!valid()) return;
    if (page?.publicId !== publicId || await service.deviceAccount() !== owner) throw Error('账号已切换');
    if (!Array.isArray(page.items) || page.items.length > limit) throw Error('下载记录格式有误');
    for (const ref of page.items) {
      if (!valid()) return;
      if (!Number.isSafeInteger(ref.revision) || ref.revision <= cursor ||
          !['pet','keyboard'].includes(ref.kind) || typeof ref.id !== 'string' || typeof ref.official !== 'boolean') {
        throw Error('下载记录格式有误');
      }
      const { kind, id, official, revision } = ref;
      let work;
      if (official) {
        const item = window.MaoPlaza.items[kind].find(entry => entry.id === id);
        if (!item) throw Error('精选已更新，请升级桌面端后同步');
        work = { ...item, author:'毛桃官方', authorId:'MT-100000' };
      } else {
        work = await service.work(id);
        if (work?.id !== id || work.kind !== kind || !work.live) throw Error('作品暂时无法同步');
      }
      if (!valid()) return;
      const design = decode(kind, work.data);
      const colors = kind === 'pet' ? [design.fur, design.stripe] : [design.main, design.accent];
      const row = { kind, id, official, revision, name:work.name, author:work.author, authorId:work.authorId, colors };
      await commit(owner, row, design);
      cursor = revision;
      if (!valid()) return;
      onSaved(row);
    }
    if (page.items.length < limit) break;
  }
}

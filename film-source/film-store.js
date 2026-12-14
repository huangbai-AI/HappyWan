// 三个审阅页各自保存，不读取其他工程的批注。
window.newReviewId = () => Array.from(crypto.getRandomValues(new Uint8Array(16)), x => x.toString(16).padStart(2, '0')).join('');
window.createFilmStore = (version, onChange, onStatus) => {
  const key = 'friendly-town:offline:' + version;
  let notes = [], persistent = true;
  const warn = () => onStatus('浏览器无法保存，批注仅在本次打开时保留', true);
  function read() {
    if (!persistent) return;
    try {
      const value = JSON.parse(localStorage.getItem(key) || '[]');
      if (!Array.isArray(value)) throw Error();
      notes = value;
    } catch {
      persistent = false;
    }
  }
  function refresh() {
    read();
    onChange(notes.slice());
    if (persistent) onStatus('批注只保存在此浏览器', false);
    else warn();
  }
  function change(id, note) {
    read();
    notes = notes.filter(row => row.id !== id);
    if (note) notes.push(note);
    if (persistent) {
      try { localStorage.setItem(key, JSON.stringify(notes)); }
      catch { persistent = false; }
    }
    onChange(notes.slice());
    if (persistent) onStatus(note ? '批注已保存在此浏览器' : '批注已删除', false);
    else warn();
  }
  addEventListener('storage', e => {
    if (persistent && (e.key === key || e.key === null)) refresh();
  });
  return {load:refresh, save:note=>change(note.id, note), remove:id=>change(id)};
};

// 只在下载时加载分包。保留原 WAV 文件头、采样和所有声道。
(() => {
  const base = new URL('./', document.currentScript.src);
  const receivers = new Map();
  window.loadScorePart = (key, i, encoded) => receivers.get(key + i)?.(encoded);
  function readPart(key, i) {
    return new Promise((resolve, reject) => {
      const script = document.createElement('script');
      const id = key + i;
      if (receivers.has(id)) return reject(new Error('正在读取'));
      receivers.set(id, resolve);
      script.src = new URL(key + '-' + (i+1) + '.js', base);
      script.onload = script.onerror = () => {
        receivers.delete(id);
        script.remove();
        reject(new Error('请检查配乐文件是否完整'));
      };
      document.head.append(script);
    });
  }
  let busy = false;
  window.bindScoreDownload = (button, key) => {
    button.onclick = async event => {
      event.preventDefault();
      if (busy) return;
      busy = true;
      try {
        const chunks = [];
        for (let i=0; i<4; i++) {
          button.textContent = '读取原声 ' + (i+1) + '/4';
          const data = await readPart(key,i);
          const parts = [];
          for(let j=0; j<data.length; j+=1048576){
            const part = data.slice(j,j+1048576);
            if(Uint8Array.fromBase64) parts.push(Uint8Array.fromBase64(part));
            else {
              const text = atob(part), bytes = new Uint8Array(text.length);
              for(let k=0; k<text.length; k++) bytes[k]=text.charCodeAt(k);
              parts.push(bytes);
            }
          }
          const stream = new Blob(parts).stream();
          chunks.push(await new Response(stream.pipeThrough(new DecompressionStream('gzip'))).blob());
        }
        const file = new Blob(chunks,{type:'audio/wav'});
        const link = document.createElement('a');
        link.href = URL.createObjectURL(file);
        link.download = button.download;
        document.body.append(link);
        link.click();
        link.remove();
        setTimeout(()=>URL.revokeObjectURL(link.href),60000);
        button.textContent = '下载全曲 ↓';
      } catch {
        button.textContent = '下载失败，请完整解压后重试';
      } finally {
        busy = false;
      }
    };
  };
})();

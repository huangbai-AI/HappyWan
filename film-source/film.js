window.filmReview = (() => {
  const $ = id => document.getElementById(id);
  const player = $("film-player"), text = $("film-text"), quote = $("film-quote");
  const panel = $("film-view"), lines = $("film-lines"), nav = $("scene-nav");

  let data, store, loading, draft, clip, cue, savedStatus = "", lastFrame = -1, raf, follow = true;
  const contains = frame => item => item.start <= frame && frame < item.end;
  const clamp = frame => Math.max(0, Math.min(frame, data.frames - 1));
  const current = () => clamp(Math.floor(player.currentTime * data.fps + 0.0001));
  const time = frame => new Date(Math.round(frame / data.fps * 1000)).toISOString().slice(14, 23);
  const short = frame => time(frame).slice(0, 5);
  const label = c => c ? [c.speaker, c.text].filter(Boolean).join(" · ") : "仅标记画面或声音";
  const filename = path => path.split("/").pop();
  function element(tag, value, className) {
    const el = document.createElement(tag);
    el.textContent = value;
    if (className) el.className = className;
    return el;
  }
  function button(value, action, cls = "btn-mini") {
    const el = element("button", value, cls);
    el.onclick = action;
    return el;
  }

  function seek(frame) {
    // 落在帧内，避免毫秒舍入后显示上一帧。
    player.currentTime = (clamp(frame) + 0.1) / data.fps;
    update(true);
  }
  function toggle() {
    if (player.paused) player.play().catch(() => status("播放失败，请用视频控件重试", true));
    else player.pause();
  }
  function status(msg, failed) {
    savedStatus = msg;
    $("film-status").textContent = draft && !failed ? "评论尚未保存" : msg;
    $("film-status").classList.toggle("failed", !!failed);
  }
  function showNotes(show) {
    $("film-notes").hidden = !show;
    lines.hidden = show;
    $("show-lines").setAttribute("aria-pressed", !show);
    $("show-notes").setAttribute("aria-pressed", show);
    $("film-follow").hidden = show;
    if (!show) centerLine();
  }
  function centerLine() {
    if (lines.hidden || !follow) return;
    const row = lines.querySelector(".speaking") || [...lines.children].find(el => +el.dataset.frame >= current()) || lines.lastElementChild;
    if (row) lines.scrollTop = row.offsetTop - (lines.clientHeight - row.offsetHeight) / 2;
  }
  function setFollow(next) {
    follow = next;
    $("film-follow").setAttribute("aria-pressed", next);
    $("film-follow").textContent = next ? "跟随播放" : "回到当前句";
    centerLine();
  }

  function buildNav() {
    const seen = new Set();
    const links = [];
    for (const c of data.clips) {
      const key = c.scene || c.title;
      if (seen.has(key)) continue;
      seen.add(key);
      const link = element("a", "");
      link.href = "#film/t/" + c.start / data.fps;
      link.dataset.key = key;
      link.append(element("small", c.scene || "·"), data.sceneTitles[c.scene] || c.title, element("span", short(c.start)));
      link.onclick = e => {
        if (e.ctrlKey || e.metaKey || e.shiftKey) return;
        e.preventDefault();
        seek(c.start);
        setFollow(true);
      };
      links.push(link);
    }
    nav.replaceChildren(...links);
  }

  function buildLines() {
    quote.add(new Option("仅标记画面或声音", ""));
    for (const c of data.cues) {
      const row = element("div", "", "cue-row");
      row.dataset.frame = c.start;
      row.dataset.id = c.id;
      const jump = button("", () => { seek(c.start); }, "cue-jump");
      jump.append(element("small", short(c.start) + "   " + (c.speaker || "")), element("span", c.text));
      jump.title = "跳到这句台词";
      const mark = button("关联", () => { pin(c.id); text.focus({preventScroll:true}); });
      mark.title = "把这句台词关联到评论，保留标记时间";
      row.append(jump, mark);
      lines.append(row);
      quote.add(new Option(time(c.start) + "  " + label(c), String(c.id)));
    }
  }

  function update(force = false) {
    if (!data || panel.hidden) return;
    const f = current();
    if (!force && f === lastFrame) return;
    lastFrame = f;
    $("film-time").textContent = time(f) + " / " + short(data.frames);
    const next = data.clips.find(contains(f));
    const record = $("shot-prompt");
    const part = data.promptLinks?.find(([a,b]) => a <= f && f < b);
    const shot = data.promptLinks ? null : Number(next.segment);
    record.hidden = !part && !shot;
    if (!record.hidden) {
      const url = part ? "prompts.html#video/"+part[2] : "prompts.html#shot/"+shot;
      if (record.getAttribute("href") !== url) record.href = url;
    }
    if (force || next !== clip) {
      clip = next;
      $("film-title").textContent = [clip.scene, clip.title].filter(Boolean).join("  ");
      const key = clip.scene || clip.title;
      for (const link of nav.children) {
        const here = link.dataset.key === key;
        link.setAttribute("aria-current", here ? "page" : "false");
        if (here && innerWidth <= 900) nav.scrollLeft = link.offsetLeft - nav.clientWidth / 2 + link.clientWidth / 2;
        if (here && innerWidth > 900) {
          const side = nav.parentElement;
          if (link.offsetTop < side.scrollTop || link.offsetTop + link.offsetHeight > side.scrollTop + side.clientHeight)
            side.scrollTop = link.offsetTop - side.clientHeight / 2;
        }
      }
    }
    const src = $("film-source");
    if (clip.source) {
      const pos = clip.sourceStart == null ? null : clip.sourceStart + f - clip.start;
      src.href = clip.source + (pos == null ? "" : "#t=" + ((pos + 0.1) / data.fps).toFixed(4));
      src.textContent = filename(clip.source) + (pos == null ? "" : "  " + time(pos)) + " ↗";
    } else { src.removeAttribute("href"); src.textContent = ""; }
    const now = data.cues.find(contains(f));
    if (now !== cue || force) {
      cue = now;
      for (const row of lines.children) row.classList.toggle("speaking", +row.dataset.id === cue?.id);
      if (!draft) quote.value = cue?.id || "";
      centerLine();
    }
  }
  function ticking() {
    update();
    if (!player.paused && !panel.hidden) raf = requestAnimationFrame(ticking);
  }
  function pin(cueId) {
    if (!draft) {
      const frame = current();
      draft = {frame, id:newReviewId(), createdAt:new Date().toISOString()};
      quote.value = data.cues.find(contains(frame))?.id || "";
    }
    if (cueId !== undefined) quote.value = cueId;
    $("film-anchor").textContent = "已标记 " + time(draft.frame);
    $("film-mark").disabled = true;
    $("film-cancel").hidden = false;
    $("film-submit").disabled = !text.value.trim();
    $("film-form").classList.add("pinned");
    if (!$("film-status").classList.contains("failed")) $("film-status").textContent = "评论尚未保存";
  }
  function reset() {
    draft = null;
    text.value = "";
    $("film-anchor").textContent = "当前台词";
    $("film-cancel").hidden = true;
    $("film-submit").textContent = "保存评论";
    $("film-submit").disabled = true;
    $("film-mark").disabled = false;
    $("film-form").classList.remove("pinned");
    $("film-status").textContent = savedStatus;
    update(true);
  }
  function save(e) {
    e.preventDefault();
    if (!draft || !text.value.trim()) return;
    const {frame} = draft;
    const c = data.clips.find(contains(frame));
    const sourceFrame = c.sourceStart == null ? null : c.sourceStart + frame - c.start;
    const linked = data.cues.find(x => x.id === +quote.value);
    store.save({
      ...draft, comment:text.value.trim(), video:data.video, fps:data.fps, time:time(frame),
      scene:c.scene, segment:c.segment, title:c.title, source:c.source,
      sourceFrame, sourceTime:sourceFrame == null ? null : time(sourceFrame),
      cue:linked || null, playingCue:data.cues.find(contains(frame)) || null,
      updatedAt:new Date().toISOString()
    });
    reset();
    text.blur();
  }
  function renderNotes(notes) {
    $("film-count").textContent = notes.length;
    const list = $("film-notes");
    list.replaceChildren();
    for (const row of lines.children) {
      const n = notes.filter(note => note.cue?.id === +row.dataset.id).length;
      row.querySelector("small").dataset.count = n ? " · " + n + " 条评论" : "";
    }
    if (!notes.length) list.append(element("p", "播放时点「标记此刻」，评论会按时间排在这里。", "empty-state"));
    for (const note of notes.sort((a,b) => a.frame - b.frame)) {
      const card = element("article", "", "film-note");
      const jump = () => { player.pause(); seek(note.frame); };
      const bar = element("div", "", "film-bar");
      bar.append(button("▶ " + note.time, jump, "note-time"),
        button("编辑", () => {
          if (draft && !confirm("放弃正在写的评论，编辑这条？")) return;
          jump();
          draft = {...note};
          text.value = note.comment;
          pin(note.cue?.id || "");
          $("film-submit").textContent = "保存修改";
          text.focus();
        }), button("删除", () => {
          if (!confirm("删除 " + note.time + " 的评论？")) return;
          if (draft?.id === note.id) reset();
          store.remove(note.id);
        }));
      const detail = [note.title, note.source && filename(note.source), note.sourceTime].filter(Boolean);
      card.append(bar, element("small", detail.join(" · ")));
      if (note.cue) card.append(element("blockquote", label(note.cue)));
      card.append(element("p", note.comment));
      list.append(card);
    }
  }

  async function init() {
    data = window.reviewFilm;
    if (!data?.clips?.length) throw Error("缺少影片时间表，请检查离线包是否解压完整。");
    store = createFilmStore(data.version, renderNotes, status);
    buildLines();
    store.load();
    player.onplay = () => { $("film-toggle").textContent = "暂停"; cancelAnimationFrame(raf); ticking(); };
    player.onpause = () => { $("film-toggle").textContent = "播放"; update(); };
    player.onseeked = player.ontimeupdate = () => update();
    player.onerror = () => {
      $("film-error").textContent = "未能加载影片，请把媒体包解压到工作台目录并刷新。缺少的影片为 " + data.video;
      $("film-error").hidden = false;
    };
    player.onloadedmetadata = () => {
      if (Math.round(player.duration * data.fps) !== data.frames) {
        player.pause();
        $("film-layout").hidden = true;
        $("film-error").textContent = "视频时长与审阅时间表不一致，请核对成片版本。";
        $("film-error").hidden = false;
      }
    };
    player.src = data.video;
    $("film-toggle").onclick = toggle;
    $("film-back").onclick = () => { player.pause(); seek(current()-1); };
    $("film-next").onclick = () => { player.pause(); seek(current()+1); };
    $("film-mark").onclick = () => { pin(); text.focus({preventScroll:true}); };
    $("film-form").onsubmit = save;
    $("film-cancel").onclick = reset;
    text.onfocus = () => pin();
    text.onbeforeinput = () => pin();
    text.oninput = () => pin();
    text.onkeydown = e => {
      if (!e.isComposing && (e.metaKey || e.ctrlKey) && e.key === "Enter") $("film-form").requestSubmit();
    };
    quote.onpointerdown = () => pin();
    quote.onchange = () => pin(quote.value);
    $("show-lines").onclick = () => showNotes(false);
    $("show-notes").onclick = () => showNotes(true);
    $("film-follow").onclick = () => setFollow(!follow);
    for (const type of ["wheel","touchmove"]) lines.addEventListener(type, () => setFollow(false), {passive:true});
    document.addEventListener("keydown", e => {
      if (panel.hidden || e.isComposing || e.metaKey || e.ctrlKey || e.altKey || e.target.closest("textarea,select,input,video")) return;
      if (e.code === "KeyM" && !e.repeat) { e.preventDefault(); $("film-mark").click(); }
      if (e.code === "Space" && !e.repeat && !e.target.closest("button,a")) { e.preventDefault(); toggle(); }
    });
    reset();
    $("film-error").hidden = true;
    $("film-layout").hidden = false;
  }
  return {
    async open(seconds) {
      try {
        await (loading ||= init());
        if (panel.hidden) return;
        buildNav();
        if (Number.isFinite(seconds)) seek(Math.round(seconds * data.fps));
        update(true);
      } catch (error) {
        loading = null;
        $("film-error").hidden = false;
        $("film-error").textContent = error.message;
      }
    },
    close() { player.pause(); cancelAnimationFrame(raf); }
  };
})();

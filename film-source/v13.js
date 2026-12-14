(() => {
  const scenes = window.V13?.scenes;
  if (!scenes?.length) return;

  const $ = id => document.getElementById(id);
  function el(tag, text = "", cls = "") {
    const node = document.createElement(tag);
    node.textContent = text;
    if (cls) node.className = cls;
    return node;
  }

  const frames = [];
  const editors = new Map();
  const links = [];
  const viewer = $("viewer");
  const key = (code, shot) => code + "/" + shot;
  const label = shot => "第 " + shot.id + " 镜";

  function refreshNotes(notes) {
    const byShot = new Map(notes.map(n => [key(n.scene, n.shot), n]));
    editors.forEach((update, id) => update(byShot.get(id)));
  }

  const store = window.createFilmStore("v13_storyboard", refreshNotes, (message, failed) => {
    $("status").textContent = message;
    $("status").classList.toggle("failed", failed);
  });

  function addEditor(card, meta, scene, shot) {
    let saved;
    const edit = el("button", "写批注");
    edit.setAttribute("aria-expanded", "false");
    meta.append(edit);
    const comment = el("p", "", "comment");
    const form = el("form");
    const field = el("textarea");
    field.rows = 3;
    field.required = true;
    field.setAttribute("aria-label", label(shot) + "批注");
    const actions = el("div", "", "actions");
    const cancel = el("button", "取消");
    cancel.type = "button";
    const save = el("button", "保存批注");
    save.type = "submit";
    const remove = el("button", "删除批注");
    remove.type = "button";
    remove.onclick = () => {
      if (!saved || !confirm("删除这条批注？")) return;
      store.remove(saved.id);
      close();
    };
    actions.append(remove, cancel, save);
    form.append(field, actions);
    card.append(comment, form);
    form.hidden = comment.hidden = true;

    // 只更新已保存的文字，切回页面时保留输入中的草稿。
    editors.set(key(scene.code, shot.id), note => {
      saved = note;
      remove.hidden = !note;
      comment.textContent = note?.comment || "";
      comment.hidden = !note;
      edit.textContent = note ? "修改批注" : "写批注";
    });
    edit.onclick = () => {
      if (form.hidden) field.value = saved?.comment || "";
      form.hidden = false;
      edit.setAttribute("aria-expanded", "true");
      field.focus();
    };
    const close = () => {
      form.hidden = true;
      edit.setAttribute("aria-expanded", "false");
      edit.focus({preventScroll: true});
    };
    cancel.onclick = close;
    form.onsubmit = e => {
      e.preventDefault();
      const value = field.value.trim();
      if (!value) return field.focus();
      const now = new Date().toISOString();
      store.save({
        id: key(scene.code, shot.id),
        createdAt: saved?.createdAt || now, updatedAt: now,
        scene: scene.code, shot: shot.id, img: shot.img, comment: value
      });
      close();
    };
  }

  let shown = 0;
  function showFrame(index) {
    const frame = frames[index];
    if (!frame) return;
    shown = index;
    $("large").src = frame.shot.img;
    $("large").alt = frame.shot.desc;
    $("caption").textContent = frame.scene.code.slice(1) + " 场 · " + label(frame.shot);
    $("prev").disabled = !index;
    $("next").disabled = index === frames.length - 1;
    if (!viewer.open) viewer.showModal();
  }
  $("prev").onclick = () => showFrame(shown - 1);
  $("next").onclick = () => showFrame(shown + 1);
  $("close").onclick = () => viewer.close();
  viewer.onclick = e => { if (e.target === viewer) viewer.close(); };
  viewer.onkeydown = e => {
    if (e.key === "ArrowLeft") showFrame(shown - 1);
    if (e.key === "ArrowRight") showFrame(shown + 1);
  };

  function shotText(node, shot) {
    const meta = el("div", "", "meta");
    meta.append(el("b", label(shot)), el("span", shot.seconds + " 秒"));
    node.append(meta, el("p", shot.desc));
    if (shot.line) node.append(el("p", shot.line, "line"));
    return meta;
  }

  function cardFor(scene, shot) {
    const card = el("article");
    const zoom = el("button", "", "frame");
    const img = el("img");
    img.alt = shot.desc;
    img.loading = "lazy";
    img.onerror = () => {
      zoom.disabled = true;
      zoom.textContent = "请解压媒体包后刷新，即可查看分镜图。";
    };
    img.src = shot.img;
    zoom.setAttribute("aria-label", "放大" + label(shot));
    zoom.append(img);
    const index = frames.push({scene, shot}) - 1;
    zoom.onclick = () => showFrame(index);
    card.append(zoom);
    const meta = shotText(card, shot);
    const promptLink = el("a", "本镜提示词");
    promptLink.href = "prompts.html#shot/" + shot.id;
    promptLink.target = "_blank";
    promptLink.rel = "noopener";
    meta.append(promptLink);
    addEditor(card, meta, scene, shot);
    return card;
  }

  function buildScene(scene) {
    const number = scene.code.slice(1);
    const link = el("a");
    link.href = "#" + scene.code;
    link.append(el("small", number), scene.title);
    $("scenes").append(link);

    const section = el("section");
    section.id = scene.code;
    links.push({section, link});
    const title = el("h2");
    title.append(el("span", number, "number"), scene.title);
    const gallery = el("div", "", "gallery");
    const script = el("details", "", "script");
    script.append(el("summary", "本场完整分镜与声音 · 共 " + scene.shots.length + " 镜"));
    for (const shot of scene.shots) {
      if (shot.img) gallery.append(cardFor(scene, shot));
      const row = el("div");
      row.id = "shot" + shot.id;
      const meta = shotText(row, shot);
      if (!shot.img) addEditor(row, meta, scene, shot);
      if (shot.sound) row.append(el("p", "声音　" + shot.sound, "extra"));
      if (shot.note) row.append(el("p", "备注　" + shot.note, "extra"));
      script.append(row);
    }
    section.append(title, el("p", scene.summary, "summary"), gallery, script);
    if (scene.code === "S01" || scene.code === "S12") section.append(el("p", scene.code === "S01" ? V13.opening : V13.ending, "summary"));
    return section;
  }

  $("board").replaceChildren(...scenes.map(buildScene));
  $("count").textContent = scenes.length + " 场 · " + frames.length + " 镜";
  store.load();

  // 目录跟随阅读位置，只移动目录自身，避免干扰页面滚动。
  let current;
  function followScene() {
    const threshold = parseFloat(getComputedStyle(links[0].section).scrollMarginTop) + 40;
    let active = links[0].link;
    for (const {section, link} of links) {
      if (section.getBoundingClientRect().top > threshold) break;
      active = link;
    }
    if (current === active) return;
    current?.removeAttribute("aria-current");
    current = active;
    current.setAttribute("aria-current", "location");
    const nav = $("scenes");
    const box = current.getBoundingClientRect();
    const rail = nav.parentNode.getBoundingClientRect();
    if (box.left < rail.left || box.right > rail.right) {
      nav.scrollLeft += box.left - rail.left - (rail.width - box.width) / 2;
    }
    if (box.top < rail.top || box.bottom > rail.bottom) {
      nav.parentNode.scrollTop += box.top - rail.top - (rail.height - box.height) / 2;
    }
  }
  window.addEventListener("scroll", followScene, {passive: true});
  window.addEventListener("resize", () => { current?.removeAttribute("aria-current"); current = null; followScene(); });
  function locate() {
    if (location.hash.length < 2) return;
    const target = $(location.hash.slice(1));
    if (!target) return;
    const details = target.closest("details");
    if (details) details.open = true;
    target.scrollIntoView();
  }
  window.addEventListener("hashchange", locate);
  locate();
  followScene();
})();

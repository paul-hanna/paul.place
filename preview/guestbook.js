// One character per pixel. Keep the guestbook's palette and artwork local.
function guestStamp(id) {
  const pixels = {
    frog: `
....................
....................
.....XXXX..XXXX.....
....XLBBLXXLBBLX....
...XLcwwcLLcyycBX...
...XBwXXyBBXXwyBX...
...XByXXyBBXXygBX...
...XLBggBBBBggBLX...
..XLBBBBDBBDBBBBLX..
..XBLXBBBBBBBBXBLX..
..XDBSXXXXXXXXSBDX..
.XXDLLccccccccLLDXX.
XLBXDBLccccccBLLDXBX
XBDXDBLLccccBLLXDBDX
XDLXDBXLSSSSLXBDXLDX
.XDDXBLXDDDDXLBXDDX.
..XXBLLLXXXXLLLBXX..
...XLXLX....XLXLX...
....................
....................`,
    star: `
.........XX.........
.........XX.........
........XwyX........
........XwyX........
.......XwyygX.......
.......XwyygX.......
..XXXXXwyyygXXXXXX..
XXwwwwwyyyyyygggggXX
XwccccyyyyyyyyyygggX
.XwyyyyyyyyyyygggoX.
..XwyyyyyyyyygggoX..
...XgyyyyyyygggoX...
....XyyyyyygggoX....
....XyyyyyggggoX....
...XwyyygggggggoX...
...XyyyggooggggoX...
...XyggoXXXXggooX...
..XygoXX....XXgooX..
..XoXX........XXoX..
..XX............XX..`,
    heart: `
....................
....................
...XXXXX....XXXXX...
..XpppprX..XpppprX..
.XpwppprrXXpprrrrbX.
XpwwprrrrppprrrrrrbX
XpwprrrrrrrrrrrrrrbX
XpprrrrrrrrrrrrrrrbX
XprrrrrrrrrrrrrrrbbX
.XprrrrrrrrrrrrrbbX.
.XprrrrrrrrrrrrbbbX.
..XprrrrrrrrrrbbbX..
...XrrrrrrrrrbbbX...
....XrrrrrrrbbbX....
.....XrrrrrbbbX.....
......XrrrbbbX......
.......XrbbbX.......
........XbbX........
.........XX.........
....................`,
    moon: `
.......XXXXXX.......
.....XXwwcggX.......
....XwwccggX........
...XwcccggoX....y...
..XwcccggXX....cyc..
..XwcccgoX....yywyy.
.XwcccggX......cyc..
.XwcccygX.......y...
.XwcccygX...........
.XwcccygX...w.......
.XwcccygoX.cyc......
.XwcccyygX..w.....X.
..XccccyygX......XyX
..XcccccyygXX..XXygX
...XcccccyyggXXyygX.
....XcccccyyyyygggX.
.....XggcccyyyggoX..
......XXggggggoXX...
........XXXXXXX.....
....................`,
    flower: `
........XXXX........
.......XwllpX.......
...XXX.XwllpX.XXX...
..XwwlXwllppXXwllX..
..XwlllXlpppXwllpX..
..XlllpplpppllpppX..
...XlpppXXXXlpppX...
.XXwXppXwyygXppXlXX.
XwwllpXwyyyggoXlllpX
XllllpXyyyyygoXlpppX
XllpppXyyggggoXppppX
XpppppXgggggooXpppvX
.XXlXppXooooXppXpXX.
...XllppXXXXllppX...
..XwllppppppllpppX..
..XlllpXllppXllppX..
..XlppXXllppXXppvX..
...XXX.XllppX.XXX...
.......XlppvX.......
........XXXX........`,
    planet: `
....................
....................
.......XXXXXX.......
......XwwttaaX......
.....XwtttaaavXXXXX.
....XwttaaavvvXllluX
....XttaaavvvvX.XXlX
....XaavvvvvuaXXwlX.
....XvvvvvuaaXXwlX..
..XXXvvuaaXXwwwlX...
.XlXuaXXwwwllvXX....
XwlXXwwlllvXXaaX....
XwwlllvXXaaavvvX....
XlvvXXaaaavvvvuX....
.XXX.XvvvvvvuuX.....
......XvvvuuuX......
.......XXXXXX.......
....................
....................
....................`
  };
  const colors = {
    B: "#22c62d", L: "#89fa46", D: "#048249", S: "#e1b647",
    X: "#120c39", w: "#fff", c: "#fff7ad", y: "#ffeb30", g: "#ffb519", o: "#f16509",
    p: "#ff548d", r: "#f52143", b: "#a70837", l: "#ffb2e5", v: "#996aff", u: "#5237b8", a: "#4cd8fe", t: "#aefffd",
  };
  const rows = (Object.hasOwn(pixels, id) ? pixels[id] : pixels.star).trim().split("\n");
  const paths = {};
  rows.forEach((row, y) => {
    for (const run of row.matchAll(/([A-Za-z])\1*/g)) {
      const color = run[1], n = run[0].length;
      paths[color] = (paths[color] || "") + `M${run.index} ${y}h${n}v1h-${n}z`;
    }
  });
  return `<svg aria-hidden="true" viewBox="0 0 20 20" shape-rendering="crispEdges">${Object.entries(paths)
    .map(([key, path]) => `<path fill="${colors[key]}" d="${path}"/>`).join("")}</svg>`;
}

function setupGuestbook(night) {
  const api = "https://pauls-place-guestbook.snug-cat-2288.chatgpt.site/api/entries";
  const stamps = ["star", "heart", "moon", "flower", "planet"];
  const extras = document.documentElement.hasAttribute("data-extras");
  if (extras) stamps.push("frog");
  const footer = night.querySelector(".writingFooter");
  footer.insertAdjacentHTML("beforeend", `
    <a href="${pageLink("writing", "guestbook")}" class="bookLink">Guestbook</a>
    <span aria-hidden="true">✦</span>`);

  const book = document.createElement("section");
  book.className = "guestbook";
  book.setAttribute("aria-labelledby", "bookTitle");
  book.hidden = true;
  book.innerHTML = `
    <header class="bookHeading"><span aria-hidden="true">✧ ✦</span>
      <h1 id="bookTitle" tabindex="-1">Guestbook</h1><span aria-hidden="true">✦ ✧</span>
    </header>
    <nav class="bookSwitch" aria-label="Guestbook pages">
      <button type="button" aria-pressed="false">Read</button>
      <button type="button" aria-pressed="true">Sign</button>
    </nav>
    <div class="bookSpreads">
      <section class="bookPage visitors" aria-label="Guestbook entries">
        <div class="bookNotes" aria-live="polite"></div>
        <div class="turnPages" hidden>
          <button type="button" aria-label="Newer message">◀</button>
          <output></output>
          <button type="button" aria-label="Older message">▶</button>
        </div>
      </section>
      <section class="bookPage signPage">
        <h2>Sign the guestbook</h2>
        <form>
          <label>Name<input name="name" required maxlength="40" autocomplete="nickname" placeholder="Name or alias" pattern=".*\\S.*"></label>
          <label>Message<textarea rows="4" name="message" maxlength="480" required></textarea></label>
          <label hidden>Leave blank<input name="website" autocomplete="off" tabindex="-1"></label>
          <fieldset><legend>Choose a stamp</legend>
            <div class="stampChoices">${stamps.map((id, i) => `
              <label title="${id}"><input type="radio" name="stamp" value="${id}" aria-label="${id}" ${i ? "" : "checked"}>${guestStamp(id)}</label>`).join("")}</div>
          </fieldset>
          <div class="bookSubmit">
            <button type="submit">Sign</button><small>Let me read it first.</small>
          </div>
          <p class="bookWarning" role="alert"></p>
        </form>
        <div class="bookReceipt" hidden tabindex="-1" role="status"></div>
      </section>
    </div>
    <a class="bookBack" href="${pageLink("writing")}">Back to Writing</a>`;
  footer.before(book);
  const notes = book.querySelector(".bookNotes");
  const controls = book.querySelector(".turnPages");
  const [newer, counter, older] = controls.children;
  const switcher = book.querySelector(".bookSwitch");
  const [readTab, signTab] = switcher.children;
  const form = book.querySelector("form");
  const receipt = book.querySelector(".bookReceipt");
  const warning = book.querySelector(".bookWarning");
  let entries = [], index = 0, request;
  function choose(sign) {
    book.classList.toggle("showSign", sign);
    signTab.setAttribute("aria-pressed", String(sign));
    readTab.setAttribute("aria-pressed", String(!sign));
  }
  readTab.onclick = () => choose(false);
  signTab.onclick = () => choose(true);
  function renderNote() {
    const item = entries[index];
    controls.hidden = entries.length < 2;
    if (!item) {
      notes.textContent = "No entries yet.";
      return;
    }
    notes.innerHTML = `
      <article><div class="bookPostmark">${guestStamp(item.stamp)}<time></time></div>
      <p dir="auto"></p><strong dir="auto"></strong></article>`;
    notes.querySelector("time").textContent = new Date(item.created).toLocaleDateString("en-US", {month:"long",day:"numeric",year:"numeric"});
    notes.querySelector("p").textContent = item.message;
    notes.querySelector("strong").textContent = item.name;
    counter.textContent = (index + 1) + " / " + entries.length;
    newer.disabled = !index;
    older.disabled = index === entries.length - 1;
    notes.scrollTop = 0;
  }
  newer.onclick = () => { if (index) { index--; renderNote(); } };
  older.onclick = () => { if (index + 1 < entries.length) { index++; renderNote(); } };
  function signing() {
    return !receipt.hidden || form.querySelector("button").disabled || form.matches(":focus-within") ||
      !!(form.elements.namedItem("name").value || form.elements.message.value || warning.textContent) ||
      form.elements.stamp.value !== stamps[0];
  }
  async function loadBook() {
    request?.abort();
    request = new AbortController();
    const { signal } = request;
    // Keep signing available on slow connections without interrupting a draft.
    let fallback;
    if (extras) {
      switcher.hidden = true;
      choose(signing());
      fallback = setTimeout(() => { if (!signal.aborted) choose(true); }, 900);
    }
    notes.textContent = "Opening the guestbook…";
    controls.hidden = true;
    try {
      const result = await fetch(api, { signal, credentials: "omit", referrerPolicy: "origin" });
      if (!result.ok) throw Error();
      const data = await result.json();
      if (signal.aborted) return;
      entries = data.entries;
      index = 0;
      renderNote();
      if (extras) {
        switcher.hidden = !entries.length;
        choose(!entries.length || signing());
      }
    } catch {
      if (signal.aborted) return;
      notes.innerHTML = '<p>Couldn’t load the guestbook.</p><button type="button">Try again</button>';
      notes.querySelector("button").onclick = loadBook;
      switcher.hidden = false;
    } finally {
      clearTimeout(fallback);
    }
  }
  form.oninput = () => { warning.textContent = ""; };
  form.onsubmit = async e => {
    e.preventDefault();
    const button = form.querySelector("button");
    if (button.disabled) return;
    const data = Object.fromEntries(new FormData(form));
    if (!data.name.trim() || !data.message.trim()) {
      warning.textContent = "Please add a name and a message.";
      return;
    }
    button.disabled = true;
    button.textContent = "Sending…";
    warning.textContent = "";
    try {
      const result = await fetch(api, { method: "POST", headers: {"Content-Type":"application/json"},
        credentials: "omit", referrerPolicy: "origin", body: JSON.stringify(data), signal: AbortSignal.timeout(18000) });
      if (result.status === 429) {
        warning.textContent = "Please wait a few minutes before signing again.";
        return;
      }
      if (!result.ok || !(await result.json()).pending) throw Error();
      receipt.innerHTML = guestStamp(data.stamp) + '<h3>Thanks for signing!</h3><p>Your note is waiting for approval.</p>';
      form.reset();
      form.hidden = true;
      receipt.hidden = false;
      receipt.focus({preventScroll:true});
    } catch {
      warning.textContent = "Couldn’t confirm delivery. Your note is still here. Please try again.";
    } finally {
      button.disabled = false;
      button.textContent = "Sign";
    }
  };
  let returnY = 0;
  const trigger = footer.querySelector(".bookLink");
  trigger.addEventListener("click", () => { returnY = window.scrollY; });
  return () => {
    const active = currentRoute() === "#writing/guestbook";
    const wasOpen = !book.hidden;
    night.classList.toggle("signing", active);
    book.hidden = !active;
    if (active) {
      document.title = "Guestbook — Paul Hanna";
      if (!extras) choose(true);
      scrollTo(0, 0);
      book.querySelector("h1").focus({ preventScroll: true });
      loadBook();
    } else if (wasOpen) {
      request?.abort();
      receipt.hidden = true;
      form.hidden = false;
      if (!work && returnY) {
        scrollTo(0, returnY);
        trigger.focus({ preventScroll:true });
      }
      returnY = 0;
    }
  };
}

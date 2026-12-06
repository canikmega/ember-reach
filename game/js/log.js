// Ember Reach — the ship's log and the discovery banner: what was found,
// written where the judge can see it, and the moment a discovery lands.

export function createLog(listEl) {
  return { listEl, entries: 0 };
}

function stamp(clock) {
  const m = Math.floor(clock / 60).toString().padStart(2, "0");
  const s = Math.floor(clock % 60).toString().padStart(2, "0");
  return `${m}:${s}`;
}

export function logLine(log, html, clock) {
  const li = document.createElement("li");
  li.innerHTML = `${html} <span class="when">${stamp(clock)}</span>`;
  log.listEl.prepend(li);
  log.entries++;
  while (log.listEl.children.length > 7) {
    log.listEl.removeChild(log.listEl.lastChild);
  }
}

export function logDiscovery(log, world, clock) {
  logLine(
    log,
    `<b>${world.name}</b> — ${world.kind}. ${world.blurb} <b>+${world.credits} cr</b>`,
    clock,
  );
}

export function renderContacts(listEl, worlds, contactedIds, surveyedIds) {
  listEl.innerHTML = "";
  const shown = worlds.filter((w) => contactedIds.has(w.id));
  if (shown.length === 0) {
    const li = document.createElement("li");
    li.className = "dim";
    li.textContent = "No contacts. Press E to scan.";
    listEl.appendChild(li);
    return;
  }
  for (const w of shown) {
    const li = document.createElement("li");
    const state = surveyedIds.has(w.id)
      ? '<span class="tag">CHARTED</span>'
      : w.depot
        ? '<span class="tag">DEPOT</span>'
        : '<span class="tag">UNSURVEYED</span>';
    li.innerHTML = `${w.name} — ${w.kind} ${state}`;
    listEl.appendChild(li);
  }
}

let bannerTimer = 0;

export function showBanner(title, body, kicker, holdMs) {
  const banner = document.getElementById("banner");
  document.getElementById("banner-kicker").textContent = kicker || "DISCOVERY";
  document.getElementById("banner-title").textContent = title;
  document.getElementById("banner-body").textContent = body;
  banner.classList.remove("hidden");
  bannerTimer = holdMs || 3400;
  return bannerTimer;
}

// Called every frame; hides the banner once its hold has run out.
export function updateBanner(dt) {
  if (bannerTimer <= 0) return;
  bannerTimer -= dt * 1000;
  if (bannerTimer <= 0) {
    document.getElementById("banner").classList.add("hidden");
  }
}

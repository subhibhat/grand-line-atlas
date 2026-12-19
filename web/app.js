const REL_COLORS = {
  crew: "#ef4444",
  family: "#f59e0b",
  ally: "#10b981",
  rival: "#ec4899",
  gov: "#8b5cf6",
};

const STATUS_LABELS = {
  alive: { label: "🟢 ยังมีชีวิต", cls: "status-alive" },
  deceased: { label: "⚫ เสียชีวิต", cls: "status-deceased" },
  missing: { label: "🟡 หายสาบสูญ/หลบซ่อน", cls: "status-missing" },
  unknown: { label: "🟣 ไม่ทราบแน่ชัด", cls: "status-unknown" },
};

let DATA = null;
let charMap = new Map();
let activeFaction = "all";
let activeRelTypes = new Set(Object.keys(REL_COLORS));
let activeStatusFilter = "all";
let currentSort = "default";
let selectedSlug = null;

let svg, gZoom, zoomBehavior, simulation;

function formatBounty(num, jp) {
  if (!num) return "ไม่มีค่าหัว / ไม่เปิดเผย";
  if (num >= 1_000_000_000) {
    return `฿ ${(num / 1_000_000_000).toFixed(2).replace(/\.00$/, "")} พันล้าน เบรี`;
  }
  if (num >= 1_000_000) {
    return `฿ ${(num / 1_000_000).toFixed(0)} ล้าน เบรี`;
  }
  return `฿ ${num.toLocaleString()} เบรี`;
}

async function init() {
  const resp = await fetch("data.json");
  DATA = await resp.json();
  DATA.characters.forEach((c) => charMap.set(c.slug, c));

  setupTabs();
  setupSearch();
  setupFactionFilters();
  setupRelLegend();
  setupTimeline();
  setupCharacterGrid();
  setupDrawer();
  renderGraph();
}

function setupTabs() {
  const btns = document.querySelectorAll(".tab-btn");
  const views = document.querySelectorAll(".view");
  btns.forEach((btn) => {
    btn.addEventListener("click", () => {
      btns.forEach((b) => b.classList.remove("active"));
      views.forEach((v) => v.classList.remove("active"));
      btn.classList.add("active");
      document.getElementById(`view-${btn.dataset.view}`).classList.add("active");
    });
  });
}

function setupSearch() {
  const input = document.getElementById("globalSearch");
  const dropdown = document.getElementById("searchResults");

  input.addEventListener("input", () => {
    const q = input.value.trim().toLowerCase();
    if (!q) {
      dropdown.classList.add("hidden");
      return;
    }
    const matches = DATA.characters
      .filter(
        (c) =>
          c.name_th.toLowerCase().includes(q) ||
          c.name_en.toLowerCase().includes(q) ||
          c.name_jp.toLowerCase().includes(q) ||
          c.role_th.toLowerCase().includes(q)
      )
      .slice(0, 10);

    if (!matches.length) {
      dropdown.innerHTML = `<div class="search-item"><span>ไม่พบตัวละครที่ค้นหา</span></div>`;
    } else {
      dropdown.innerHTML = matches
        .map(
          (c) => `
          <div class="search-item" data-slug="${c.slug}">
            <img src="${c.face_url || c.image_url}" alt="${c.name_th}" onerror="this.style.visibility='hidden'" />
            <div class="search-item-info">
              <strong>${c.name_th}</strong>
              <span>${c.name_en} • ${c.role_th}</span>
            </div>
          </div>`
        )
        .join("");
      dropdown.querySelectorAll(".search-item[data-slug]").forEach((el) => {
        el.addEventListener("click", () => {
          openDrawer(el.dataset.slug);
          dropdown.classList.add("hidden");
          input.value = "";
        });
      });
    }
    dropdown.classList.remove("hidden");
  });

  document.addEventListener("click", (e) => {
    if (!e.target.closest(".search-wrap")) dropdown.classList.add("hidden");
  });
}

function setupFactionFilters() {
  const container = document.getElementById("factionFilters");
  const allBtn = `<button class="pill active" data-faction="all">ทั้งหมด (${DATA.characters.length})</button>`;
  const factionBtns = Object.values(DATA.factions)
    .map((f) => {
      const count = DATA.characters.filter((c) => c.faction === f.id).length;
      return `<button class="pill" data-faction="${f.id}">
        <span class="dot" style="background:${f.color}"></span>${f.name_th} (${count})
      </button>`;
    })
    .join("");
  container.innerHTML = allBtn + factionBtns;

  container.querySelectorAll(".pill").forEach((btn) => {
    btn.addEventListener("click", () => {
      container.querySelectorAll(".pill").forEach((b) => b.classList.remove("active"));
      btn.classList.add("active");
      activeFaction = btn.dataset.faction;
      renderGraph();
    });
  });
}

function setupRelLegend() {
  document.querySelectorAll(".legend-item[data-rel]").forEach((item) => {
    item.addEventListener("click", () => {
      const rel = item.dataset.rel;
      if (activeRelTypes.has(rel)) {
        if (activeRelTypes.size > 1) {
          activeRelTypes.delete(rel);
          item.classList.add("muted");
        }
      } else {
        activeRelTypes.add(rel);
        item.classList.remove("muted");
      }
      renderGraph();
    });
  });

  document.getElementById("resetGraphBtn").addEventListener("click", () => {
    selectedSlug = null;
    activeFaction = "all";
    activeRelTypes = new Set(Object.keys(REL_COLORS));
    document.querySelectorAll("#factionFilters .pill").forEach((b, i) => b.classList.toggle("active", i === 0));
    document.querySelectorAll(".legend-item").forEach((el) => el.classList.remove("muted"));
    renderGraph();
  });
}

function renderGraph() {
  const stage = document.querySelector(".graph-stage");
  const width = stage.clientWidth || 1100;
  const height = stage.clientHeight || 620;

  d3.select("#graphSvg").selectAll("*").remove();

  svg = d3.select("#graphSvg").attr("viewBox", [0, 0, width, height]);
  const defs = svg.append("defs");

  gZoom = svg.append("g");
  zoomBehavior = d3
    .zoom()
    .scaleExtent([0.25, 3.2])
    .on("zoom", (event) => gZoom.attr("transform", event.transform));
  svg.call(zoomBehavior);

  // Filter nodes & links
  const filteredNodes = DATA.characters
    .filter((c) => activeFaction === "all" || c.faction === activeFaction)
    .map((c) => ({ ...c }));

  const nodeIds = new Set(filteredNodes.map((n) => n.slug));
  const filteredLinks = DATA.relationships
    .filter(
      (l) =>
        activeRelTypes.has(l.type) &&
        nodeIds.has(l.source.slug || l.source) &&
        nodeIds.has(l.target.slug || l.target)
    )
    .map((l) => ({
      source: l.source.slug || l.source,
      target: l.target.slug || l.target,
      type: l.type,
      label: l.label,
    }));

  // Node radius based on connections + bounty
  const degree = {};
  filteredLinks.forEach((l) => {
    degree[l.source] = (degree[l.source] || 0) + 1;
    degree[l.target] = (degree[l.target] || 0) + 1;
  });

  filteredNodes.forEach((n) => {
    const deg = degree[n.slug] || 0;
    n.radius = Math.min(34, Math.max(18, 17 + deg * 1.4));
    // Create clipPath per node
    defs
      .append("clipPath")
      .attr("id", `clip-${n.slug}`)
      .append("circle")
      .attr("r", n.radius - 2.5)
      .attr("cx", 0)
      .attr("cy", 0);
  });

  const tooltip = document.getElementById("graphTooltip");

  simulation = d3
    .forceSimulation(filteredNodes)
    .force(
      "link",
      d3
        .forceLink(filteredLinks)
        .id((d) => d.slug)
        .distance(115)
        .strength(0.55)
    )
    .force("charge", d3.forceManyBody().strength(-330))
    .force("center", d3.forceCenter(width / 2, height / 2))
    .force("collide", d3.forceCollide().radius((d) => d.radius + 14));

  const link = gZoom
    .append("g")
    .attr("stroke-opacity", 0.55)
    .selectAll("line")
    .data(filteredLinks)
    .join("line")
    .attr("stroke", (d) => REL_COLORS[d.type] || "#64748b")
    .attr("stroke-width", 2)
    .on("mouseenter", (event, d) => {
      tooltip.innerHTML = `<strong>${d.label}</strong><br><span style="color:#94a3b8">${d.source.name_th} ↔ ${d.target.name_th}</span>`;
      tooltip.classList.remove("hidden");
    })
    .on("mousemove", (event) => {
      const rect = stage.getBoundingClientRect();
      tooltip.style.left = `${event.clientX - rect.left + 12}px`;
      tooltip.style.top = `${event.clientY - rect.top + 12}px`;
    })
    .on("mouseleave", () => tooltip.classList.add("hidden"));

  const node = gZoom
    .append("g")
    .selectAll("g")
    .data(filteredNodes)
    .join("g")
    .style("cursor", "pointer")
    .call(
      d3
        .drag()
        .on("start", (event, d) => {
          if (!event.active) simulation.alphaTarget(0.3).restart();
          d.fx = d.x;
          d.fy = d.y;
        })
        .on("drag", (event, d) => {
          d.fx = event.x;
          d.fy = event.y;
        })
        .on("end", (event, d) => {
          if (!event.active) simulation.alphaTarget(0);
          d.fx = null;
          d.fy = null;
        })
    )
    .on("mouseenter", (event, d) => {
      const f = DATA.factions[d.faction];
      const st = STATUS_LABELS[d.status] || STATUS_LABELS.alive;
      tooltip.innerHTML = `
        <strong>${d.name_th}</strong> (${d.name_en})<br>
        <span style="color:${f.color}">${f.name_th}</span> • ${st.label}<br>
        <span style="color:#fbbf24">${formatBounty(d.bounty_num, d.bounty_jp)}</span>
      `;
      tooltip.classList.remove("hidden");
    })
    .on("mousemove", (event) => {
      const rect = stage.getBoundingClientRect();
      tooltip.style.left = `${event.clientX - rect.left + 12}px`;
      tooltip.style.top = `${event.clientY - rect.top + 12}px`;
    })
    .on("mouseleave", () => tooltip.classList.add("hidden"))
    .on("click", (event, d) => {
      event.stopPropagation();
      highlightNeighbors(d.slug, node, link, filteredLinks);
      openDrawer(d.slug);
    });

  // Outer faction ring
  node
    .append("circle")
    .attr("r", (d) => d.radius)
    .attr("fill", "#0b1120")
    .attr("stroke", (d) => DATA.factions[d.faction]?.color || "#94a3b8")
    .attr("stroke-width", 3);

  // Portrait image
  node
    .append("image")
    .attr("href", (d) => d.face_url || d.image_url)
    .attr("x", (d) => -(d.radius - 2.5))
    .attr("y", (d) => -(d.radius - 2.5))
    .attr("width", (d) => (d.radius - 2.5) * 2)
    .attr("height", (d) => (d.radius - 2.5) * 2)
    .attr("preserveAspectRatio", "xMidYMid slice")
    .attr("clip-path", (d) => `url(#clip-${d.slug})`);

  // Name label
  node
    .append("text")
    .text((d) => d.name_th.split(" (")[0])
    .attr("y", (d) => d.radius + 14)
    .attr("text-anchor", "middle")
    .attr("fill", "#e2e8f0")
    .attr("font-size", "11px")
    .attr("font-weight", "500")
    .style("pointer-events", "none")
    .style("text-shadow", "0 1px 4px #000");

  svg.on("click", () => {
    node.attr("opacity", 1);
    link.attr("stroke-opacity", 0.55).attr("stroke-width", 2);
  });

  simulation.on("tick", () => {
    link
      .attr("x1", (d) => d.source.x)
      .attr("y1", (d) => d.source.y)
      .attr("x2", (d) => d.target.x)
      .attr("y2", (d) => d.target.y);

    node.attr("transform", (d) => `translate(${d.x},${d.y})`);
  });
}

function highlightNeighbors(slug, nodeSel, linkSel, links) {
  const connected = new Set([slug]);
  links.forEach((l) => {
    if (l.source.slug === slug) connected.add(l.target.slug);
    if (l.target.slug === slug) connected.add(l.source.slug);
  });

  nodeSel.attr("opacity", (d) => (connected.has(d.slug) ? 1 : 0.16));
  linkSel
    .attr("stroke-opacity", (l) => (l.source.slug === slug || l.target.slug === slug ? 0.95 : 0.06))
    .attr("stroke-width", (l) => (l.source.slug === slug || l.target.slug === slug ? 3 : 1.5));
}

function setupTimeline() {
  const list = document.getElementById("timelineList");
  const stats = document.getElementById("timelineStats");
  stats.innerHTML = `<span class="saga-badge">ทั้งหมด ${DATA.stories.length} ภาค (ข้อมูลทางการจาก one-piece.com)</span>`;

  list.innerHTML = DATA.stories
    .map((s) => {
      const chips = (s.key_characters || [])
        .map((slug) => charMap.get(slug))
        .filter(Boolean)
        .map(
          (c) => `
          <button class="char-chip" data-slug="${c.slug}">
            <img src="${c.face_url || c.image_url}" alt="${c.name_th}" />
            <span>${c.name_th.split(" (")[0]}</span>
          </button>`
        )
        .join("");

      return `
        <article class="arc-card" data-order="${s.order}">
          <img class="arc-thumb" src="${s.image_url}" alt="${s.title_th}" loading="lazy" />
          <div class="arc-body">
            <div class="arc-meta">
              <span class="saga-badge">${s.saga_th}</span>
            </div>
            <h3>ภาค ${s.order}: ${s.title_th}</h3>
            <p class="arc-summary">${s.summary_th}</p>
            <div class="arc-chars">${chips}</div>
          </div>
        </article>`;
    })
    .join("");

  list.querySelectorAll(".char-chip").forEach((chip) => {
    chip.addEventListener("click", () => openDrawer(chip.dataset.slug));
  });
}

function setupCharacterGrid() {
  document.querySelectorAll("#statusFilters .pill").forEach((btn) => {
    btn.addEventListener("click", () => {
      document.querySelectorAll("#statusFilters .pill").forEach((b) => b.classList.remove("active"));
      btn.classList.add("active");
      activeStatusFilter = btn.dataset.status;
      renderCharacterGrid();
    });
  });

  document.getElementById("charSort").addEventListener("change", (e) => {
    currentSort = e.target.value;
    renderCharacterGrid();
  });

  renderCharacterGrid();
}

function renderCharacterGrid() {
  const grid = document.getElementById("characterGrid");
  let list = DATA.characters.filter(
    (c) => activeStatusFilter === "all" || c.status === activeStatusFilter
  );

  if (currentSort === "bounty_desc") {
    list = [...list].sort((a, b) => b.bounty_num - a.bounty_num);
  } else if (currentSort === "name") {
    list = [...list].sort((a, b) => a.name_th.localeCompare(b.name_th, "th"));
  }

  grid.innerHTML = list
    .map((c) => {
      const f = DATA.factions[c.faction];
      const st = STATUS_LABELS[c.status] || STATUS_LABELS.alive;
      return `
        <div class="wanted-card" data-slug="${c.slug}">
          <div class="wanted-header">WANTED</div>
          <div class="wanted-frame">
            <img src="${c.image_url}" alt="${c.name_th}" loading="lazy" />
          </div>
          <div class="wanted-sub">DEAD OR ALIVE</div>
          <div class="wanted-name">${c.name_th}</div>
          <div class="wanted-en">${c.name_en}</div>
          <div class="wanted-bounty">${formatBounty(c.bounty_num, c.bounty_jp)}</div>
          <div class="wanted-badges">
            <span class="status-badge ${st.cls}">${st.label}</span>
            <span class="faction-badge" style="color:${f.color}">${f.name_th}</span>
          </div>
          <div class="wanted-role">${c.role_th}</div>
          <div class="wanted-desc">${c.summary_th}</div>
        </div>`;
    })
    .join("");

  grid.querySelectorAll(".wanted-card").forEach((card) => {
    card.addEventListener("click", () => openDrawer(card.dataset.slug));
  });
}

function setupDrawer() {
  document.getElementById("closeDrawerBtn").addEventListener("click", closeDrawer);
  document.getElementById("drawerBackdrop").addEventListener("click", closeDrawer);
  document.addEventListener("keydown", (e) => {
    if (e.key === "Escape") closeDrawer();
  });
}

function openDrawer(slug) {
  const c = charMap.get(slug);
  if (!c) return;
  const f = DATA.factions[c.faction];
  const st = STATUS_LABELS[c.status] || STATUS_LABELS.alive;

  const rels = DATA.relationships
    .filter((r) => r.source === slug || r.target === slug)
    .map((r) => {
      const otherSlug = r.source === slug ? r.target : r.source;
      const other = charMap.get(otherSlug);
      return other ? { ...r, other } : null;
    })
    .filter(Boolean);

  const relsHtml = rels.length
    ? rels
        .map(
          (r) => `
          <div class="rel-row" data-slug="${r.other.slug}">
            <div class="rel-row-left">
              <img src="${r.other.face_url || r.other.image_url}" alt="${r.other.name_th}" />
              <div>
                <div style="font-size:13px;font-weight:600">${r.other.name_th}</div>
                <div class="rel-tag">${r.label}</div>
              </div>
            </div>
            <span style="width:10px;height:10px;border-radius:50%;background:${REL_COLORS[r.type]}"></span>
          </div>`
        )
        .join("")
    : `<p style="font-size:12px;color:#94a3b8">ไม่มีข้อมูลความสัมพันธ์ที่เชื่อมไว้</p>`;

  document.getElementById("drawerContent").innerHTML = `
    <div class="drawer-hero">
      <img src="${c.image_url}" alt="${c.name_th}" />
      <div>
        <h2 style="font-size:20px;margin-bottom:4px">${c.name_th}</h2>
        <div style="font-size:12px;color:#94a3b8;margin-bottom:8px">${c.name_en}</div>
        <div class="badges-row">
          <span class="status-badge ${st.cls}">${st.label}</span>
          <span class="faction-badge" style="color:${f.color}">${f.name_th}</span>
        </div>
      </div>
    </div>

    <div style="font-size:13px;font-weight:600;color:#fbbf24">${c.role_th}</div>
    <div class="drawer-summary">${c.summary_th}</div>

    <div class="drawer-specs">
      <div class="spec-box"><label>ค่าหัว (Bounty)</label><span>${formatBounty(c.bounty_num, c.bounty_jp)}</span></div>
      <div class="spec-box"><label>ผลปีศาจ (Devil Fruit)</label><span>${c.devil_fruit_th || "ไม่มี / ไม่เปิดเผย"}</span></div>
      <div class="spec-box"><label>อายุ / วันเกิด</label><span>${c.age_th || "-"} / ${c.birthday_th || "-"}</span></div>
      <div class="spec-box"><label>ส่วนสูง / บ้านเกิด</label><span>${c.height_th || "-"} / ${c.origin_th || "-"}</span></div>
    </div>

    <div class="drawer-rels">
      <h4>ความสัมพันธ์ที่เกี่ยวข้อง (${rels.length})</h4>
      <div class="rel-list">${relsHtml}</div>
    </div>

    <a class="official-link" href="${c.official_url}" target="_blank" rel="noopener noreferrer">
      ดูหน้าข้อมูลทางการบน one-piece.com ↗
    </a>
  `;

  document.querySelectorAll("#drawerContent .rel-row").forEach((row) => {
    row.addEventListener("click", () => openDrawer(row.dataset.slug));
  });

  const drawer = document.getElementById("charDrawer");
  drawer.classList.remove("hidden");
  drawer.setAttribute("aria-hidden", "false");
}

function closeDrawer() {
  const drawer = document.getElementById("charDrawer");
  drawer.classList.add("hidden");
  drawer.setAttribute("aria-hidden", "true");
}

init();

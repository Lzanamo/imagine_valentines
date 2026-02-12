const confessionInput = document.getElementById("confession-input");
const previewCard = document.getElementById("preview-card");
const generateBtn = document.getElementById("generate-btn");
const panicButton = document.getElementById("panic-button");
const historyList = document.getElementById("history-list");
const clearHistoryBtn = document.getElementById("clear-history");
const tributeBanner = document.getElementById("tribute-banner");
const sendTributeBtn = document.getElementById("send-tribute");

const LOCAL_HOSTS = new Set(["localhost", "127.0.0.1", "::1", "0.0.0.0"]);
const API_BASE_URL =
  window.__APOLOGY_API__?.baseUrl ??
  (LOCAL_HOSTS.has(window.location.hostname) ? "http://localhost:4000" : "");

const sliders = [
  {
    range: document.getElementById("guilt-range"),
    display: document.getElementById("guilt-value"),
  },
  {
    range: document.getElementById("flowery-range"),
    display: document.getElementById("flowery-value"),
  },
  {
    range: document.getElementById("sincerity-range"),
    display: document.getElementById("sincerity-value"),
  },
  {
    range: document.getElementById("toxic-range"),
    display: document.getElementById("toxic-value"),
  },
  {
    range: document.getElementById("freaky-range"),
    display: document.getElementById("freaky-value"),
  },
];

let isGenerating = false;
const apologyHistory = loadHistory();
renderHistory();

sliders.forEach(({ range, display }) => {
  updateSliderDisplay(range, display);
  range.addEventListener("input", () => {
    updateSliderDisplay(range, display);
    toggleTributeBanner();
  });
});

panicButton?.addEventListener("click", () => {
  const guiltSlider = document.getElementById("guilt-range");
  guiltSlider.value = "100";
  updateSliderDisplay(guiltSlider, document.getElementById("guilt-value"));
  toggleTributeBanner(true);
});

clearHistoryBtn?.addEventListener("click", () => {
  localStorage.removeItem("apologyHistory");
  apologyHistory.length = 0;
  renderHistory();
});

generateBtn?.addEventListener("click", async () => {
  if (isGenerating) return;
  const confession = confessionInput.value.trim();
  if (!confession) {
    previewCard.innerHTML =
      '<p class="placeholder">Confess first, remorse second.</p>';
    return;
  }

  const payload = buildPromptPayload(confession);
  setLoadingState(true);
  setPreviewLoading();

  let apologyText = "";
  try {
    apologyText = await requestApologyFromApi(payload);
  } catch (error) {
    console.warn("API failed, falling back to local synth.", error);
    apologyText = synthesizeFallbackApology(payload);
    showTransientError("Live model unavailable. Showing local draft.");
  } finally {
    setLoadingState(false);
  }

  const timestamp = new Date().toLocaleString();

  previewCard.innerHTML = `
    <p>${apologyText}</p>
    <p class="meta-line">Remorse logged ${timestamp}</p>
  `;

  apologyHistory.unshift({
    apologyText,
    timestamp,
    sliders: payload.sliders,
  });
  apologyHistory.splice(5);
  saveHistory(apologyHistory);
  renderHistory();
});

sendTributeBtn?.addEventListener("click", () => {
  alert("Gift card API stubbed. Hook into Starbucks endpoint + ledger.");
});

function updateSliderDisplay(range, display) {
  display.textContent = `${range.value}%`;
}

function toggleTributeBanner(force = false) {
  const guiltValue = Number(document.getElementById("guilt-range").value);
  if (force || guiltValue === 100) {
    tributeBanner.classList.add("active");
  } else {
    tributeBanner.classList.remove("active");
  }
}

function buildPromptPayload(confession) {
  const tone =
    document.querySelector('input[name="tone"]:checked')?.value ?? "earnest";
  const slidersSnapshot = {
    guilt: Number(document.getElementById("guilt-range").value),
    flowery: Number(document.getElementById("flowery-range").value),
    sincerity: Number(document.getElementById("sincerity-range").value),
    toxic: Number(document.getElementById("toxic-range").value),
    freaky: Number(document.getElementById("freaky-range").value),
  };
  return {
    confession,
    tone,
    sliders: slidersSnapshot,
    isSpicyMode: false,
    flavorSeeds: deriveFlavorSeeds(slidersSnapshot, tone),
    creativeToken: generateCreativeToken(),
  };
}

async function requestApologyFromApi(payload) {
  if (!API_BASE_URL) {
    throw new Error("API base URL missing");
  }
  const response = await fetch(`${API_BASE_URL}/api/apology`, {
    method: "POST",
    headers: {
      "Content-Type": "application/json",
    },
    body: JSON.stringify(payload),
  });

  if (!response.ok) {
    throw new Error(`API ${response.status}`);
  }

  const data = await response.json();
  if (!data.apologyText) {
    throw new Error("Missing apology text");
  }
  return data.apologyText.trim();
}

function synthesizeFallbackApology(payload) {
  const {
    confession,
    tone,
    sliders,
    isSpicyMode: spicyActive,
    flavorSeeds,
  } = payload;
  const fragments = [];
  const { guilt, flowery, sincerity, toxic, freaky } = sliders;

  if (toxic >= 70) {
    fragments.push("Hey beautiful poison,");
  } else if (flowery > 60) {
    fragments.push("My dearest heart,");
  } else if (tone === "meme") {
    fragments.push("Look, fam,");
  } else {
    fragments.push("Hey there,");
  }

  const remorseScale =
    guilt > 80
      ? "catastrophically sorry"
      : guilt > 50
        ? "deeply sorry"
        : "sorry";
  fragments.push(`I am ${remorseScale} for ${confession.toLowerCase()}.`);

  if (flowery > 80) {
    fragments.push(
      "My soul feels like a wilted bouquet left in a midnight rain.",
    );
  } else if (flowery > 40) {
    fragments.push(
      "Consider this a bouquet of words, arranged to mend the moment.",
    );
  }

  if (toxic >= 80) {
    fragments.push(
      "Let me linger in this neon-lit tension like a Weeknd bridge—magnetic, messy, irresistible.",
    );
  } else if (toxic >= 40) {
    fragments.push(
      "I crave the glamorous chaos we keep dancing through, even as I promise to hold it gently.",
    );
  }

  if (sincerity > 70) {
    fragments.push(
      "I will restock, repair, and report back once it is made right.",
    );
  } else {
    fragments.push("Let me try to make it up to you.");
  }

  if (freaky >= 60) {
    fragments.push(
      "Let me set things right with heat, tracing every apology across your skin until the balance feels decadent again.",
    );
  }

  if (flavorSeeds?.length) {
    fragments.push(flavorSeeds[Math.floor(Math.random() * flavorSeeds.length)]);
  }

  if (guilt === 100) {
    fragments.push(
      "Please accept the coffee tribute I just dispatched—it is the least I can do.",
    );
  }

  const closingLine =
    tone === "theatrical"
      ? "I'm bowing low until you forgive me."
      : tone === "meme"
        ? "I owe you snacks and chaotic good vibes ASAP."
        : "I'm right here until this is fixed.";
  fragments.push(closingLine);

  return fragments.join(" ");
}

function deriveFlavorSeeds(sliders, tone) {
  const seeds = [];
  const floweryMetaphors = [
    "My words are incense, rising until you let me back in.",
    "Think of this message as silk ribbon binding my promise to behave.",
    "Let me repaint tonight with lavender light and patient hands.",
  ];
  const toxicLines = [
    "I miss the delicious chaos that only we can conjure.",
    "I'll haunt your playlists until the bassline sounds like forgiveness.",
    "Let's stay messy together, but let me carry the blame this round.",
  ];
  const freakyLines = [
    "I owe you slow-burning restitution, delivered fingertip by fingertip.",
    "Let me apologize in candlelight, tracing every syllable across your pulse.",
  ];
  const sincereLines = [
    "I already set reminders and restocked what I ruined—check the fridge.",
    "I drafted a redemption checklist; you get final approval.",
    "Hold me accountable, I’m reporting back once the fix is done.",
  ];
  if (sliders.flowery > 50) {
    seeds.push(randomPick(floweryMetaphors));
  }
  if (sliders.toxic > 45) {
    seeds.push(randomPick(toxicLines));
  }
  if (sliders.freaky > 55) {
    seeds.push(randomPick(freakyLines));
  }
  if (sliders.sincerity > 60) {
    seeds.push(randomPick(sincereLines));
  }
  if (tone === "meme") {
    seeds.push(
      "I’ll throw in a meme drop so you know I’m still feral for you.",
    );
  }
  return seeds.slice(0, 3);
}

function generateCreativeToken() {
  const cryptoSource = window.crypto || window.msCrypto;
  if (cryptoSource?.getRandomValues) {
    return Array.from(cryptoSource.getRandomValues(new Uint8Array(4)))
      .map((n) => n.toString(16).padStart(2, "0"))
      .join("");
  }
  return Math.random().toString(16).slice(2, 10);
}

function randomPick(list) {
  return list[Math.floor(Math.random() * list.length)];
}

function setPreviewLoading() {
  previewCard.innerHTML =
    '<p class="placeholder">Summoning apology magic... hold tight.</p>';
}

function setLoadingState(state) {
  isGenerating = state;
  if (generateBtn) {
    generateBtn.disabled = state;
    generateBtn.textContent = state ? "Summoning..." : "Generate Apology";
  }
}

function showTransientError(message) {
  const toast = document.createElement("div");
  toast.className = "toast";
  toast.textContent = message;
  document.body.appendChild(toast);
  setTimeout(() => {
    toast.classList.add("visible");
  }, 0);
  setTimeout(() => {
    toast.classList.remove("visible");
    setTimeout(() => toast.remove(), 300);
  }, 3000);
}

function loadHistory() {
  try {
    const saved = localStorage.getItem("apologyHistory");
    return saved ? JSON.parse(saved) : [];
  } catch (error) {
    console.warn("History load failed", error);
    return [];
  }
}

function saveHistory(history) {
  localStorage.setItem("apologyHistory", JSON.stringify(history));
}

function renderHistory() {
  historyList.innerHTML = "";
  if (!apologyHistory.length) {
    const emptyState = document.createElement("li");
    emptyState.className = "history-item";
    emptyState.textContent = "No apologies logged yet. Start confessing.";
    historyList.appendChild(emptyState);
    return;
  }

  apologyHistory.forEach((entry) => {
    const item = document.createElement("li");
    item.className = "history-item";
    const vibeMeta = [];
    if (entry.sliders?.freaky >= 70) {
      vibeMeta.push("High freaky");
    } else if (entry.sliders?.freaky >= 40) {
      vibeMeta.push("Freaky vibe");
    }
    if (entry.sliders?.toxic >= 70) {
      vibeMeta.push("High toxicity");
    } else if (entry.sliders?.toxic >= 40) {
      vibeMeta.push("Moody vibe");
    }
    vibeMeta.push(entry.timestamp);

    item.innerHTML = `
      <p>${entry.apologyText}</p>
      <span class="meta-line">${vibeMeta.filter(Boolean).join(" · ")}</span>
    `;
    historyList.appendChild(item);
  });
}

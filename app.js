const DB_NAME = "welcome-wall";
const DB_VERSION = 1;

let db;
let visitors = [];
let queue = [];
let queueIndex = 0;
let slideTimer;
let selectedFiles = [];
let uploadQueue = [];
let processingUploads = false;

const els = {
  modal: document.querySelector("#visitorModal"),
  form: document.querySelector("#visitorForm"),
  name: document.querySelector("#visitorName"),
  photoInput: document.querySelector("#photoInput"),
  uploadZone: document.querySelector("#uploadZone"),
  preview: document.querySelector("#photoPreview"),
  submit: document.querySelector("#submitBtn"),
  consent: document.querySelector("#consentInput"),
  visitorList: document.querySelector("#visitorList"),
  visitorCount: document.querySelector("#visitorCount"),
  slideshow: document.querySelector("#slideshow"),
  slideImage: document.querySelector("#slideImage"),
  slideName: document.querySelector("#slideName"),
  emptyState: document.querySelector("#emptyState"),
  progress: document.querySelector("#slideProgress"),
  duration: document.querySelector("#durationSelect"),
  shuffle: document.querySelector("#shuffleToggle"),
  toast: document.querySelector("#toast")
};

function openDatabase() {
  return new Promise((resolve, reject) => {
    const request = indexedDB.open(DB_NAME, DB_VERSION);
    request.onupgradeneeded = () => {
      const database = request.result;
      if (!database.objectStoreNames.contains("visitors")) {
        database.createObjectStore("visitors", { keyPath: "id" });
      }
      if (!database.objectStoreNames.contains("photos")) {
        const photos = database.createObjectStore("photos", { keyPath: "id", autoIncrement: true });
        photos.createIndex("visitorId", "visitorId", { unique: false });
      }
    };
    request.onsuccess = () => resolve(request.result);
    request.onerror = () => reject(request.error);
  });
}

function getAll(storeName) {
  return new Promise((resolve, reject) => {
    const request = db.transaction(storeName).objectStore(storeName).getAll();
    request.onsuccess = () => resolve(request.result);
    request.onerror = () => reject(request.error);
  });
}

function put(storeName, value) {
  return new Promise((resolve, reject) => {
    const transaction = db.transaction(storeName, "readwrite");
    const store = transaction.objectStore(storeName);
    const request = store.put(value);
    request.onsuccess = () => resolve(request.result);
    request.onerror = () => reject(request.error);
  });
}

function add(storeName, value) {
  return new Promise((resolve, reject) => {
    const transaction = db.transaction(storeName, "readwrite");
    const request = transaction.objectStore(storeName).add(value);
    request.onsuccess = () => resolve(request.result);
    request.onerror = () => reject(request.error);
  });
}

function normalizeName(name) {
  return name.trim().replace(/\s+/g, " ").toLowerCase();
}

function displayName(name) {
  return name.trim().replace(/\s+/g, " ").replace(/\b\w/g, letter => letter.toUpperCase());
}

function initials(name) {
  return name.split(/\s+/).slice(0, 2).map(word => word[0]).join("").toUpperCase();
}

function openModal() {
  selectedFiles = [];
  els.preview.innerHTML = "";
  els.name.value = "";
  els.consent.checked = false;
  els.submit.disabled = true;
  els.modal.classList.add("open");
  setTimeout(() => els.name.focus(), 220);
}

function closeModal() {
  els.modal.classList.remove("open");
}

function showToast(message) {
  els.toast.textContent = message;
  els.toast.classList.add("visible");
  clearTimeout(showToast.timer);
  showToast.timer = setTimeout(() => els.toast.classList.remove("visible"), 2800);
}

async function refreshVisitors() {
  const [visitorRows, photoRows] = await Promise.all([getAll("visitors"), getAll("photos")]);
  visitors = visitorRows.map(visitor => ({
    ...visitor,
    photos: photoRows.filter(photo => photo.visitorId === visitor.id)
  })).sort((a, b) => b.updatedAt - a.updatedAt);

  els.visitorCount.textContent = visitors.length;
  els.visitorList.innerHTML = "";

  if (!visitors.length) {
    els.visitorList.innerHTML = '<div style="color:#727874;font-size:13px;padding:16px 4px">No visitors yet</div>';
    return;
  }

  for (const visitor of visitors) {
    const button = document.createElement("button");
    button.className = "visitor-card";

    const avatar = document.createElement("img");
    avatar.className = "visitor-avatar";
    if (visitor.photos[0]?.url) {
      avatar.src = visitor.photos[0].url;
    } else {
      avatar.alt = "";
      avatar.style.background = "#dfe5d8";
      avatar.setAttribute("aria-hidden", "true");
    }

    const info = document.createElement("div");
    info.className = "visitor-info";
    const strong = document.createElement("strong");
    strong.textContent = visitor.name;
    const span = document.createElement("span");
    span.textContent = visitor.photos.length === 1 ? "1 memory" : `${visitor.photos.length} memories`;
    info.append(strong, span);

    const count = document.createElement("span");
    count.className = "visitor-count";
    count.textContent = String(visitor.photos.length).padStart(2, "0");

    button.append(avatar, info, count);
    button.addEventListener("click", () => playVisitor(visitor));
    els.visitorList.append(button);
  }
}

async function fileToDataUrl(file) {
  return new Promise((resolve, reject) => {
    const reader = new FileReader();
    reader.onload = () => resolve(reader.result);
    reader.onerror = () => reject(reader.error);
    reader.readAsDataURL(file);
  });
}

async function processSelectedFiles(files) {
  const validTypes = ["image/jpeg", "image/png", "image/webp"];
  const maxBatchBytes = 100 * 1024 * 1024;

  for (const file of files) {
    if (!validTypes.includes(file.type)) {
      showToast(`${file.name} is not a supported image`);
      continue;
    }
    if (file.size > 20 * 1024 * 1024) {
      showToast(`${file.name} is larger than 20 MB`);
      continue;
    }
    if (selectedFiles.length >= 20) {
      showToast("A submission is limited to 20 photos");
      break;
    }
    const totalBytes = selectedFiles.reduce((sum, item) => sum + item.size, 0);
    if (totalBytes + file.size > maxBatchBytes) {
      showToast("A submission is limited to 100 MB total");
      break;
    }
    selectedFiles.push(file);
  }

  els.preview.innerHTML = "";
  for (const file of selectedFiles) {
    const url = URL.createObjectURL(file);
    const img = document.createElement("img");
    img.className = "photo-preview";
    img.src = url;
    img.alt = "Selected photo";
    els.preview.append(img);
  }
  updateSubmitAvailability();
}

async function submitVisitor(event) {
  event.preventDefault();
  const rawName = els.name.value;
  if (!rawName.trim() || !selectedFiles.length || !els.consent.checked) return;

  uploadQueue.push({ rawName: rawName.trim(), files: [...selectedFiles] });
  selectedFiles = [];
  els.photoInput.value = "";
  closeModal();
  els.submit.textContent = "Join the wall";
  await processUploadQueue();
}

async function processUploadQueue() {
  if (processingUploads) return;
  processingUploads = true;

  while (uploadQueue.length) {
    const submission = uploadQueue.shift();
    const key = normalizeName(submission.rawName);
    let visitor = visitors.find(item => item.key === key);

    if (!visitor) {
      const id = crypto.randomUUID ? crypto.randomUUID() : `${Date.now()}-${Math.random()}`;
      visitor = { id, key, name: displayName(submission.rawName), createdAt: Date.now(), updatedAt: Date.now(), photos: [] };
    } else {
      visitor.updatedAt = Date.now();
    }

    await put("visitors", visitor);

    for (const file of submission.files) {
      const url = await fileToDataUrl(file);
      await add("photos", { visitorId: visitor.id, url, name: file.name, createdAt: Date.now() });
    }

    await refreshVisitors();
    const refreshed = visitors.find(item => item.id === visitor.id);
    queue = els.shuffle.checked
      ? shuffled([...refreshed.photos])
      : [...refreshed.photos].reverse();
    queueIndex = 0;
    playCurrentSlide();
    showToast(`${refreshed.name}'s photos are on the wall`);
  }

  processingUploads = false;
}

function shuffled(items) {
  const copy = [...items];
  for (let i = copy.length - 1; i > 0; i--) {
    const j = Math.floor(Math.random() * (i + 1));
    [copy[i], copy[j]] = [copy[j], copy[i]];
  }
  return copy;
}

function playVisitor(visitor) {
  queue = els.shuffle.checked ? shuffled([...visitor.photos]) : [...visitor.photos].reverse();
  queueIndex = 0;
  playCurrentSlide();
}

function playCurrentSlide() {
  clearTimeout(slideTimer);
  if (!queue.length) return;

  if (queueIndex >= queue.length) queueIndex = 0;
  const photo = queue[queueIndex];
  const visitor = visitors.find(item => item.id === photo.visitorId);

  els.emptyState.style.display = "none";
  els.slideshow.classList.add("active");
  els.slideImage.classList.remove("visible");

  const preload = new Image();
  preload.onload = () => {
    els.slideImage.src = photo.url;
    els.slideName.textContent = visitor?.name || "Welcome";
    requestAnimationFrame(() => els.slideImage.classList.add("visible"));
  };
  preload.src = photo.url;

  els.progress.classList.remove("running");
  void els.progress.offsetWidth;
  const duration = Number(els.duration.value);
  els.progress.style.setProperty("--duration", `${duration}ms`);
  els.progress.classList.add("running");

  slideTimer = setTimeout(() => {
    queueIndex += 1;
    playCurrentSlide();
  }, duration);
}

function updateClock() {
  document.querySelector("#clock").textContent = new Intl.DateTimeFormat([], {
    hour: "numeric", minute: "2-digit"
  }).format(new Date());
}

function toggleFullscreen() {
  if (!document.fullscreenElement) {
    document.documentElement.requestFullscreen?.();
  } else {
    document.exitFullscreen?.();
  }
}

document.querySelector("#openVisitorForm").addEventListener("click", openModal);
document.querySelector("#addVisitorBtn").addEventListener("click", openModal);
document.querySelector("#closeModal").addEventListener("click", closeModal);
document.querySelector("#cancelBtn").addEventListener("click", closeModal);
document.querySelector("#fullscreenBtn").addEventListener("click", toggleFullscreen);
els.modal.addEventListener("click", event => { if (event.target === els.modal) closeModal(); });
els.form.addEventListener("submit", submitVisitor);
els.photoInput.addEventListener("change", event => processSelectedFiles(event.target.files));
function updateSubmitAvailability() {
  els.submit.disabled = selectedFiles.length === 0 || !els.name.value.trim() || !els.consent.checked;
}
els.name.addEventListener("input", updateSubmitAvailability);
els.consent.addEventListener("change", updateSubmitAvailability);

["dragenter", "dragover"].forEach(type => els.uploadZone.addEventListener(type, event => {
  event.preventDefault();
  els.uploadZone.classList.add("dragging");
}));
["dragleave", "drop"].forEach(type => els.uploadZone.addEventListener(type, event => {
  event.preventDefault();
  els.uploadZone.classList.remove("dragging");
}));
els.uploadZone.addEventListener("drop", event => processSelectedFiles(event.dataTransfer.files));

els.duration.addEventListener("change", () => {
  if (queue.length) playCurrentSlide();
});
els.shuffle.addEventListener("change", () => {
  if (queue.length) {
    queue = els.shuffle.checked ? shuffled([...queue]) : [...queue].reverse();
    queueIndex = 0;
    playCurrentSlide();
  }
});

window.addEventListener("keydown", event => {
  if (event.key === "Escape" && els.modal.classList.contains("open")) closeModal();
});

(async function init() {
  db = await openDatabase();
  await refreshVisitors();
  updateClock();
  setInterval(updateClock, 30000);
})();

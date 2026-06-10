const STORAGE_KEY = "linly-chat-messages-v1";
const PROFILE_KEY = "linly-chat-profile-v1";
const THEME_KEY = "linly-chat-theme-v1";
const CHANNEL_NAME = "linly-chat-room-v1";

const palette = ["#29a874", "#e07b57", "#6579d8", "#bd6cb5", "#d29a35", "#3c91b8"];
const guestNames = ["青禾", "小满", "云舟", "南枝", "听澜", "朝雨"];
const emojis = ["😊", "😂", "🥳", "🤔", "👍", "👏", "❤️", "✨", "☕", "🌿", "🌙", "🎉"];

const elements = {
  messages: document.querySelector("#messages"),
  messageForm: document.querySelector("#messageForm"),
  messageInput: document.querySelector("#messageInput"),
  sendButton: document.querySelector("#sendButton"),
  charCount: document.querySelector("#charCount"),
  emojiButton: document.querySelector("#emojiButton"),
  emojiPicker: document.querySelector("#emojiPicker"),
  profileButton: document.querySelector("#profileButton"),
  profileDialog: document.querySelector("#profileDialog"),
  profileForm: document.querySelector("#profileForm"),
  profileName: document.querySelector("#profileName"),
  profileAvatar: document.querySelector("#profileAvatar"),
  nameInput: document.querySelector("#nameInput"),
  colorOptions: document.querySelector("#colorOptions"),
  memberList: document.querySelector("#memberList"),
  onlineCount: document.querySelector("#onlineCount"),
  headerOnlineCount: document.querySelector("#headerOnlineCount"),
  themeToggle: document.querySelector("#themeToggle"),
  clearButton: document.querySelector("#clearButton"),
  toast: document.querySelector("#toast"),
  sidebar: document.querySelector("#sidebar"),
  menuButton: document.querySelector("#menuButton"),
  sidebarClose: document.querySelector("#sidebarClose"),
  sidebarBackdrop: document.querySelector("#sidebarBackdrop"),
  typingRow: document.querySelector("#typingRow")
};

const sessionId = sessionStorage.getItem("linly-session-id") || crypto.randomUUID();
sessionStorage.setItem("linly-session-id", sessionId);

let profile = loadProfile();
let messages = loadMessages();
let selectedColor = profile.color;
let channel = null;
let toastTimer = null;
let typingTimer = null;
let lastTypingSignal = 0;
const members = new Map();

function loadProfile() {
  const stored = localStorage.getItem(PROFILE_KEY);
  if (stored) {
    try {
      const parsed = JSON.parse(stored);
      return {
        id: sessionId,
        name: parsed.name || randomName(),
        color: parsed.color || randomColor()
      };
    } catch {
      localStorage.removeItem(PROFILE_KEY);
    }
  }

  return {
    id: sessionId,
    name: randomName(),
    color: randomColor()
  };
}

function loadMessages() {
  const stored = localStorage.getItem(STORAGE_KEY);
  if (stored) {
    try {
      const parsed = JSON.parse(stored);
      if (Array.isArray(parsed)) return parsed.slice(-150);
    } catch {
      localStorage.removeItem(STORAGE_KEY);
    }
  }

  const now = Date.now();
  return [
    {
      id: crypto.randomUUID(),
      authorId: "guide-qinghe",
      author: "青禾",
      color: "#e07b57",
      text: "嗨，欢迎来到闲聊大厅 👋",
      timestamp: now - 1000 * 60 * 8
    },
    {
      id: crypto.randomUUID(),
      authorId: "guide-yunzhou",
      author: "云舟",
      color: "#6579d8",
      text: "这里适合分享今天的小事，也可以打开另一个标签页，体验实时聊天。",
      timestamp: now - 1000 * 60 * 6
    }
  ];
}

function randomName() {
  return `${guestNames[Math.floor(Math.random() * guestNames.length)]}${Math.floor(Math.random() * 90 + 10)}`;
}

function randomColor() {
  return palette[Math.floor(Math.random() * palette.length)];
}

function initials(name) {
  return [...name.trim()].slice(0, 2).join("").toUpperCase() || "你";
}

function formatTime(timestamp) {
  return new Intl.DateTimeFormat("zh-CN", {
    hour: "2-digit",
    minute: "2-digit",
    hour12: false
  }).format(timestamp);
}

function saveMessages() {
  localStorage.setItem(STORAGE_KEY, JSON.stringify(messages.slice(-150)));
}

function renderMessages(animateLast = false) {
  const fragment = document.createDocumentFragment();
  const divider = document.createElement("div");
  divider.className = "date-divider";
  divider.innerHTML = "<span>今天</span>";
  fragment.append(divider);

  messages.forEach((message, index) => {
    const item = document.createElement("article");
    const own = message.authorId === profile.id;
    item.className = `message${own ? " own" : ""}`;
    item.dataset.id = message.id;

    if (!animateLast || index !== messages.length - 1) {
      item.style.animation = "none";
    }

    const avatar = document.createElement("span");
    avatar.className = "avatar";
    avatar.style.setProperty("--avatar-color", message.color);
    avatar.textContent = initials(message.author);

    const body = document.createElement("div");
    body.className = "message-body";

    const meta = document.createElement("div");
    meta.className = "message-meta";

    const author = document.createElement("span");
    author.className = "message-author";
    author.textContent = own ? "你" : message.author;

    const time = document.createElement("time");
    time.className = "message-time";
    time.dateTime = new Date(message.timestamp).toISOString();
    time.textContent = formatTime(message.timestamp);

    const bubble = document.createElement("div");
    bubble.className = "message-bubble";
    bubble.textContent = message.text;

    meta.append(author, time);
    body.append(meta, bubble);
    item.append(avatar, body);
    fragment.append(item);
  });

  elements.messages.replaceChildren(fragment);
  requestAnimationFrame(() => {
    elements.messages.scrollTop = elements.messages.scrollHeight;
  });
}

function renderProfile() {
  elements.profileName.textContent = profile.name;
  elements.profileAvatar.textContent = initials(profile.name);
  elements.profileAvatar.style.setProperty("--avatar-color", profile.color);
  elements.nameInput.value = profile.name;
  renderMembers();
}

function renderMembers() {
  const activeMembers = [
    profile,
    ...Array.from(members.values())
      .filter((member) => member.id !== profile.id && Date.now() - member.seenAt < 12000)
  ];
  const uniqueMembers = Array.from(new Map(activeMembers.map((member) => [member.id, member])).values());
  elements.memberList.replaceChildren();

  uniqueMembers.forEach((member) => {
    const row = document.createElement("div");
    row.className = "member";

    const avatar = document.createElement("span");
    avatar.className = "avatar";
    avatar.style.setProperty("--avatar-color", member.color);
    avatar.textContent = initials(member.name);

    const copy = document.createElement("span");
    copy.className = "member-copy";

    const name = document.createElement("strong");
    name.textContent = member.id === profile.id ? `${member.name}（你）` : member.name;

    const status = document.createElement("small");
    status.textContent = member.id === profile.id ? "正在浏览" : "同一浏览器中的访客";

    copy.append(name, status);
    row.append(avatar, copy);
    elements.memberList.append(row);
  });

  elements.onlineCount.textContent = uniqueMembers.length;
  elements.headerOnlineCount.textContent = uniqueMembers.length;
}

function renderColorOptions() {
  elements.colorOptions.replaceChildren();
  palette.forEach((color) => {
    const button = document.createElement("button");
    button.type = "button";
    button.className = `color-option${color === selectedColor ? " selected" : ""}`;
    button.style.setProperty("--option-color", color);
    button.dataset.color = color;
    button.setAttribute("aria-label", `选择颜色 ${color}`);
    button.addEventListener("click", () => {
      selectedColor = color;
      renderColorOptions();
    });
    elements.colorOptions.append(button);
  });
}

function renderEmojiPicker() {
  const fragment = document.createDocumentFragment();
  emojis.forEach((emoji) => {
    const button = document.createElement("button");
    button.type = "button";
    button.textContent = emoji;
    button.setAttribute("aria-label", `插入 ${emoji}`);
    button.addEventListener("click", () => {
      insertAtCursor(emoji);
      closeEmojiPicker();
    });
    fragment.append(button);
  });
  elements.emojiPicker.append(fragment);
}

function insertAtCursor(text) {
  const input = elements.messageInput;
  const start = input.selectionStart;
  const end = input.selectionEnd;
  input.value = `${input.value.slice(0, start)}${text}${input.value.slice(end)}`;
  input.selectionStart = input.selectionEnd = start + text.length;
  updateComposer();
  input.focus();
}

function updateComposer() {
  const input = elements.messageInput;
  input.style.height = "auto";
  input.style.height = `${Math.min(input.scrollHeight, 130)}px`;
  elements.charCount.textContent = `${input.value.length} / 500`;
  elements.sendButton.disabled = !input.value.trim();
}

function sendMessage() {
  const text = elements.messageInput.value.trim();
  if (!text) return;

  const message = {
    id: crypto.randomUUID(),
    authorId: profile.id,
    author: profile.name,
    color: profile.color,
    text,
    timestamp: Date.now()
  };

  messages.push(message);
  messages = messages.slice(-150);
  saveMessages();
  renderMessages(true);
  broadcast({ type: "message", message });

  elements.messageInput.value = "";
  updateComposer();
  closeEmojiPicker();
  elements.messageInput.focus();
}

function clearMessages() {
  messages = [];
  saveMessages();
  renderMessages();
  broadcast({ type: "clear" });
  showToast("聊天记录已清空");
}

function showToast(text) {
  clearTimeout(toastTimer);
  elements.toast.textContent = text;
  elements.toast.classList.add("show");
  toastTimer = setTimeout(() => elements.toast.classList.remove("show"), 2200);
}

function closeEmojiPicker() {
  elements.emojiPicker.classList.remove("open");
  elements.emojiButton.classList.remove("active");
}

function toggleSidebar(open) {
  elements.sidebar.classList.toggle("open", open);
  elements.sidebarBackdrop.classList.toggle("open", open);
}

function broadcast(payload) {
  channel?.postMessage({
    ...payload,
    senderId: profile.id,
    sentAt: Date.now()
  });
}

function announcePresence(type = "presence") {
  broadcast({
    type,
    member: {
      id: profile.id,
      name: profile.name,
      color: profile.color,
      seenAt: Date.now()
    }
  });
}

function setupChannel() {
  if (!("BroadcastChannel" in window)) return;
  channel = new BroadcastChannel(CHANNEL_NAME);

  channel.addEventListener("message", ({ data }) => {
    if (!data || data.senderId === profile.id) return;

    if (data.type === "message" && data.message) {
      if (!messages.some((message) => message.id === data.message.id)) {
        messages.push(data.message);
        saveMessages();
        renderMessages(true);
      }
    }

    if (data.type === "clear") {
      messages = [];
      saveMessages();
      renderMessages();
      showToast("另一位成员清空了聊天记录");
    }

    if ((data.type === "presence" || data.type === "hello") && data.member) {
      members.set(data.member.id, { ...data.member, seenAt: Date.now() });
      renderMembers();
      if (data.type === "hello") announcePresence();
    }

    if (data.type === "leave") {
      members.delete(data.senderId);
      renderMembers();
    }

    if (data.type === "typing" && data.member) {
      elements.typingRow.textContent = `${data.member.name} 正在输入…`;
      elements.typingRow.classList.add("active");
      clearTimeout(typingTimer);
      typingTimer = setTimeout(() => {
        elements.typingRow.textContent = "";
        elements.typingRow.classList.remove("active");
      }, 1600);
    }
  });

  announcePresence("hello");
  setInterval(() => {
    announcePresence();
    for (const [id, member] of members) {
      if (Date.now() - member.seenAt > 12000) members.delete(id);
    }
    renderMembers();
  }, 5000);
}

function applyTheme(theme) {
  document.documentElement.dataset.theme = theme;
  localStorage.setItem(THEME_KEY, theme);
  document.querySelector('meta[name="theme-color"]').content = theme === "dark" ? "#111815" : "#f4f7f5";
}

elements.messageForm.addEventListener("submit", (event) => {
  event.preventDefault();
  sendMessage();
});

elements.messageInput.addEventListener("input", () => {
  updateComposer();
  if (Date.now() - lastTypingSignal > 900) {
    broadcast({ type: "typing", member: profile });
    lastTypingSignal = Date.now();
  }
});

elements.messageInput.addEventListener("keydown", (event) => {
  if (event.key === "Enter" && !event.shiftKey) {
    event.preventDefault();
    sendMessage();
  }
});

elements.emojiButton.addEventListener("click", () => {
  const open = elements.emojiPicker.classList.toggle("open");
  elements.emojiButton.classList.toggle("active", open);
});

document.addEventListener("click", (event) => {
  if (!elements.emojiPicker.contains(event.target) && !elements.emojiButton.contains(event.target)) {
    closeEmojiPicker();
  }
});

elements.profileButton.addEventListener("click", () => {
  selectedColor = profile.color;
  elements.nameInput.value = profile.name;
  renderColorOptions();
  elements.profileDialog.showModal();
  requestAnimationFrame(() => elements.nameInput.select());
});

elements.profileForm.addEventListener("submit", (event) => {
  if (event.submitter?.value === "cancel") return;
  event.preventDefault();
  const name = elements.nameInput.value.trim();
  if (!name) return;

  profile = { ...profile, name: name.slice(0, 16), color: selectedColor };
  localStorage.setItem(PROFILE_KEY, JSON.stringify({ name: profile.name, color: profile.color }));
  renderProfile();
  renderMessages();
  announcePresence();
  elements.profileDialog.close();
  showToast("个人资料已更新");
});

elements.themeToggle.addEventListener("click", () => {
  applyTheme(document.documentElement.dataset.theme === "dark" ? "light" : "dark");
});

elements.clearButton.addEventListener("click", () => {
  if (messages.length === 0) {
    showToast("这里已经很干净了");
    return;
  }
  clearMessages();
});

elements.menuButton.addEventListener("click", () => toggleSidebar(true));
elements.sidebarClose.addEventListener("click", () => toggleSidebar(false));
elements.sidebarBackdrop.addEventListener("click", () => toggleSidebar(false));

window.addEventListener("storage", (event) => {
  if (event.key === STORAGE_KEY) {
    messages = loadMessages();
    renderMessages();
  }
  if (event.key === THEME_KEY && event.newValue) {
    document.documentElement.dataset.theme = event.newValue;
  }
});

window.addEventListener("beforeunload", () => {
  announcePresence("leave");
  channel?.close();
});

const savedTheme = localStorage.getItem(THEME_KEY);
const preferredTheme = matchMedia("(prefers-color-scheme: dark)").matches ? "dark" : "light";
applyTheme(savedTheme || preferredTheme);
renderEmojiPicker();
renderColorOptions();
renderProfile();
renderMessages();
updateComposer();
setupChannel();

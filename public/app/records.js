import { getApp, getApps, initializeApp } from "https://www.gstatic.com/firebasejs/12.16.0/firebase-app.js";
import {
  addDoc,
  collection,
  deleteDoc,
  doc,
  getFirestore,
  limit,
  onSnapshot,
  orderBy,
  query,
  serverTimestamp,
  updateDoc,
} from "https://www.gstatic.com/firebasejs/12.16.0/firebase-firestore.js";
import { getAuth, onAuthStateChanged } from "https://www.gstatic.com/firebasejs/12.16.0/firebase-auth.js";

const firebaseConfig = {
  apiKey: "AIzaSyCoCmjgBKJ_DkRvAk2YtFQxz1IKROjU6eA",
  authDomain: "dlwlrma-46cf0.firebaseapp.com",
  projectId: "dlwlrma-46cf0",
  storageBucket: "dlwlrma-46cf0.firebasestorage.app",
  messagingSenderId: "153252221286",
  appId: "1:153252221286:web:f54eb0344f815f869678a7",
  measurementId: "G-86QESLE3KS",
};

const app = getApps().length ? getApp() : initializeApp(firebaseConfig);
const db = getFirestore(app);
const auth = getAuth(app);
const ADMIN_EMAIL = "yuseonu29@gmail.com";
const recordsCollection = collection(db, "dailyRecords");
const guestbookCollection = collection(db, "guestbook");

const loginButton = document.querySelector("#records-login");
const form = document.querySelector("#records-form");
const titleInput = document.querySelector("#record-title");
const contentInput = document.querySelector("#record-content");
const count = document.querySelector("#record-count");
const cancelButton = document.querySelector("#record-cancel");
const submitButton = document.querySelector("#record-submit");
const status = document.querySelector("#record-status");
const empty = document.querySelector("#records-empty");
const list = document.querySelector("#records-list");
const treeLeaves = document.querySelector("#tree-leaves");
const treeFlowers = document.querySelector("#tree-flowers");
const treeFireflies = document.querySelector("#tree-fireflies");
const growthRecordCount = document.querySelector("#growth-record-count");
const growthGuestCount = document.querySelector("#growth-guest-count");
const growthStage = document.querySelector("#growth-stage");

let currentUser = null;
let currentDocuments = [];
let editingId = null;
let totalRecordCount = 0;
let totalGuestCount = 0;

const svgNamespace = "http://www.w3.org/2000/svg";

const createSvgElement = (tagName, attributes) => {
  const element = document.createElementNS(svgNamespace, tagName);
  Object.entries(attributes).forEach(([key, value]) => element.setAttribute(key, value));
  return element;
};

const getGrowthStage = (count) => {
  if (count === 0) return "첫 기록을 기다리는 나무";
  if (count < 5) return "새잎을 틔우는 중";
  if (count < 10) return "어린 나무로 성장 중";
  if (count < 20) return "꽃을 피우는 나무";
  return "나만의 숲을 만드는 중";
};

const renderGrowthTree = () => {
  growthRecordCount.textContent = totalRecordCount;
  growthGuestCount.textContent = totalGuestCount;
  growthStage.textContent = getGrowthStage(totalRecordCount);
  treeLeaves.replaceChildren();
  treeFlowers.replaceChildren();
  treeFireflies.replaceChildren();

  const leafCount = Math.min(totalRecordCount, 48);
  for (let index = 0; index < leafCount; index += 1) {
    const angle = index * 2.39996;
    const radius = 34 + Math.sqrt(index + 1) * 16;
    const x = 260 + Math.cos(angle) * radius * 1.15;
    const y = 225 + Math.sin(angle) * radius * 0.72;
    const leaf = createSvgElement("ellipse", {
      cx: x.toFixed(1),
      cy: y.toFixed(1),
      rx: index % 3 === 0 ? 13 : 10,
      ry: index % 3 === 0 ? 7 : 6,
      transform: `rotate(${(angle * 57.3 + 35).toFixed(1)} ${x.toFixed(1)} ${y.toFixed(1)})`,
      class: `tree-leaf leaf-tone-${index % 3}`,
      style: `--leaf-delay:${(index * 0.035).toFixed(2)}s`,
    });
    treeLeaves.append(leaf);
  }

  const flowerCount = Math.min(Math.max(totalRecordCount - 9, 0), 14);
  for (let index = 0; index < flowerCount; index += 1) {
    const angle = index * 2.73 + 0.5;
    const radius = 58 + (index % 5) * 20;
    const x = 260 + Math.cos(angle) * radius * 1.1;
    const y = 220 + Math.sin(angle) * radius * 0.68;
    const flower = createSvgElement("g", {
      class: "tree-flower",
      transform: `translate(${x.toFixed(1)} ${y.toFixed(1)})`,
      style: `--flower-delay:${(index * 0.06).toFixed(2)}s`,
    });
    for (let petal = 0; petal < 5; petal += 1) {
      flower.append(createSvgElement("circle", {
        cx: (Math.cos((petal * Math.PI * 2) / 5) * 5).toFixed(1),
        cy: (Math.sin((petal * Math.PI * 2) / 5) * 5).toFixed(1),
        r: 3.8,
      }));
    }
    flower.append(createSvgElement("circle", { cx: 0, cy: 0, r: 2.4, class: "flower-center" }));
    treeFlowers.append(flower);
  }

  const fireflyCount = Math.min(totalGuestCount, 24);
  for (let index = 0; index < fireflyCount; index += 1) {
    const x = 80 + ((index * 83) % 365);
    const y = 75 + ((index * 61) % 310);
    treeFireflies.append(createSvgElement("circle", {
      cx: x,
      cy: y,
      r: index % 4 === 0 ? 4 : 2.8,
      class: "tree-firefly",
      style: `--fly-delay:${(index * 0.19).toFixed(2)}s`,
    }));
  }
};

const isAdmin = () => currentUser?.email === ADMIN_EMAIL && currentUser.emailVerified;

const formatDate = (timestamp) => {
  if (!timestamp) return "방금 전";
  return new Intl.DateTimeFormat("ko-KR", {
    year: "numeric",
    month: "long",
    day: "numeric",
  }).format(timestamp.toDate());
};

const resetForm = () => {
  editingId = null;
  form.reset();
  count.textContent = "0 / 1000";
  cancelButton.hidden = true;
  submitButton.textContent = "기록 남기기";
};

const startEditing = (documentSnapshot) => {
  const record = documentSnapshot.data();
  editingId = documentSnapshot.id;
  titleInput.value = record.title;
  contentInput.value = record.content;
  count.textContent = `${record.content.length} / 1000`;
  cancelButton.hidden = false;
  submitButton.textContent = "수정 저장";
  form.scrollIntoView({ behavior: "smooth", block: "center" });
  titleInput.focus();
};

const renderRecord = (documentSnapshot) => {
  const record = documentSnapshot.data();
  const item = document.createElement("li");
  const meta = document.createElement("div");
  const date = document.createElement("time");
  const actions = document.createElement("div");
  const title = document.createElement("h3");
  const content = document.createElement("p");

  date.textContent = formatDate(record.createdAt);
  title.textContent = record.title;
  content.textContent = record.content;
  meta.className = "record-meta";
  actions.className = "record-actions";
  meta.append(date);

  if (isAdmin()) {
    const editButton = document.createElement("button");
    const deleteButton = document.createElement("button");
    editButton.type = "button";
    deleteButton.type = "button";
    editButton.textContent = "수정";
    deleteButton.textContent = "삭제";
    editButton.addEventListener("click", () => startEditing(documentSnapshot));
    deleteButton.addEventListener("click", async () => {
      if (!window.confirm("이 기록을 삭제할까요?")) return;
      deleteButton.disabled = true;
      try {
        await deleteDoc(doc(db, "dailyRecords", documentSnapshot.id));
      } catch (error) {
        console.error("기록 삭제 실패:", error);
        window.alert("기록을 삭제하지 못했습니다.");
        deleteButton.disabled = false;
      }
    });
    actions.append(editButton, deleteButton);
    meta.append(actions);
  }

  item.append(meta, title, content);
  return item;
};

const renderRecords = () => {
  list.replaceChildren(...currentDocuments.map(renderRecord));
};

contentInput.addEventListener("input", () => {
  count.textContent = `${contentInput.value.length} / 1000`;
});

loginButton.addEventListener("click", () => {
  document.querySelector("#admin-login")?.click();
});

cancelButton.addEventListener("click", resetForm);

onAuthStateChanged(auth, (user) => {
  currentUser = user;
  const admin = isAdmin();
  form.hidden = !admin;
  loginButton.hidden = admin;
  if (!admin) resetForm();
  renderRecords();
});

const recordsQuery = query(recordsCollection, orderBy("createdAt", "desc"), limit(12));

onSnapshot(
  recordsQuery,
  (snapshot) => {
    currentDocuments = snapshot.docs;
    renderRecords();
    empty.textContent = snapshot.empty ? "아직 기록이 없습니다." : "";
  },
  (error) => {
    console.error("오늘의 기록 불러오기 실패:", error);
    empty.textContent = "기록을 불러오지 못했습니다.";
  },
);

onSnapshot(recordsCollection, (snapshot) => {
  totalRecordCount = snapshot.size;
  renderGrowthTree();
});

onSnapshot(guestbookCollection, (snapshot) => {
  totalGuestCount = snapshot.size;
  renderGrowthTree();
});

form.addEventListener("submit", async (event) => {
  event.preventDefault();
  if (!isAdmin()) return;

  const title = titleInput.value.trim();
  const content = contentInput.value.trim();
  if (!title || !content) {
    status.textContent = "제목과 내용을 모두 입력해 주세요.";
    return;
  }

  submitButton.disabled = true;
  const wasEditing = Boolean(editingId);
  status.textContent = wasEditing ? "수정 내용을 저장하고 있습니다." : "오늘의 기록을 저장하고 있습니다.";
  try {
    if (editingId) {
      await updateDoc(doc(db, "dailyRecords", editingId), {
        title,
        content,
        updatedAt: serverTimestamp(),
      });
    } else {
      await addDoc(recordsCollection, {
        title,
        content,
        createdAt: serverTimestamp(),
      });
    }
    resetForm();
    status.textContent = wasEditing ? "기록을 수정했습니다." : "오늘의 기록을 남겼습니다.";
  } catch (error) {
    console.error("기록 저장 실패:", error);
    status.textContent = "기록을 저장하지 못했습니다.";
  } finally {
    submitButton.disabled = false;
  }
});

import { initializeApp } from "https://www.gstatic.com/firebasejs/12.16.0/firebase-app.js";
import {
  addDoc,
  collection,
  getFirestore,
  limit,
  onSnapshot,
  orderBy,
  query,
  serverTimestamp,
} from "https://www.gstatic.com/firebasejs/12.16.0/firebase-firestore.js";
import {
  getAuth,
  GoogleAuthProvider,
  onAuthStateChanged,
  signInWithPopup,
  signOut,
} from "https://www.gstatic.com/firebasejs/12.16.0/firebase-auth.js";
import { deleteDoc, doc } from "https://www.gstatic.com/firebasejs/12.16.0/firebase-firestore.js";

const firebaseConfig = {
  apiKey: "AIzaSyCoCmjgBKJ_DkRvAk2YtFQxz1IKROjU6eA",
  authDomain: "dlwlrma-46cf0.firebaseapp.com",
  projectId: "dlwlrma-46cf0",
  storageBucket: "dlwlrma-46cf0.firebasestorage.app",
  messagingSenderId: "153252221286",
  appId: "1:153252221286:web:f54eb0344f815f869678a7",
  measurementId: "G-86QESLE3KS",
};

const app = initializeApp(firebaseConfig);
const db = getFirestore(app);
const auth = getAuth(app);
const googleProvider = new GoogleAuthProvider();
const guestbookCollection = collection(db, "guestbook");
const ADMIN_EMAIL = "yuseonu29@gmail.com";

const form = document.querySelector("#guestbook-form");
const nameInput = document.querySelector("#guest-name");
const messageInput = document.querySelector("#guest-message");
const messageCount = document.querySelector("#message-count");
const status = document.querySelector("#guestbook-status");
const loading = document.querySelector("#guestbook-loading");
const list = document.querySelector("#guestbook-list");
const submitButton = form.querySelector("button[type='submit']");
const adminLoginButton = document.querySelector("#admin-login");
const adminLogoutButton = document.querySelector("#admin-logout");
const adminStatus = document.querySelector("#admin-status");
let currentUser = null;
let currentDocuments = [];

messageInput.addEventListener("input", () => {
  messageCount.textContent = `${messageInput.value.length} / 300`;
});

const formatDate = (timestamp) => {
  if (!timestamp) return "방금 전";
  return new Intl.DateTimeFormat("ko-KR", {
    year: "numeric",
    month: "short",
    day: "numeric",
  }).format(timestamp.toDate());
};

const isAdmin = () => currentUser?.email === ADMIN_EMAIL && currentUser.emailVerified;

const renderEntry = (documentSnapshot) => {
  const entry = documentSnapshot.data();
  const item = document.createElement("li");
  const head = document.createElement("div");
  const identity = document.createElement("div");
  const name = document.createElement("strong");
  const date = document.createElement("time");
  const message = document.createElement("p");

  name.textContent = entry.name;
  date.textContent = formatDate(entry.createdAt);
  message.textContent = entry.message;
  identity.className = "guestbook-identity";
  identity.append(name, date);
  head.append(identity);

  if (isAdmin()) {
    const deleteButton = document.createElement("button");
    deleteButton.type = "button";
    deleteButton.className = "guestbook-delete";
    deleteButton.textContent = "삭제";
    deleteButton.setAttribute("aria-label", `${entry.name}님의 방명록 삭제`);
    deleteButton.addEventListener("click", async () => {
      if (!window.confirm("이 방명록을 삭제할까요?")) return;
      deleteButton.disabled = true;
      try {
        await deleteDoc(doc(db, "guestbook", documentSnapshot.id));
      } catch (error) {
        console.error("방명록 삭제 실패:", error);
        window.alert("삭제하지 못했습니다. 관리자 계정을 확인해 주세요.");
        deleteButton.disabled = false;
      }
    });
    head.append(deleteButton);
  }

  item.append(head, message);
  return item;
};

const renderEntries = () => {
  list.replaceChildren(...currentDocuments.map(renderEntry));
};

googleProvider.setCustomParameters({ prompt: "select_account" });

adminLoginButton.addEventListener("click", async () => {
  adminLoginButton.disabled = true;
  adminStatus.textContent = "Google 로그인을 여는 중…";
  try {
    const result = await signInWithPopup(auth, googleProvider);
    if (result.user.email !== ADMIN_EMAIL) {
      await signOut(auth);
      window.alert("등록된 관리자 Google 계정만 사용할 수 있습니다.");
    }
  } catch (error) {
    console.error("관리자 로그인 실패:", error);
    adminStatus.textContent = error.code === "auth/popup-closed-by-user"
      ? "로그인이 취소되었습니다."
      : "로그인하지 못했습니다.";
  } finally {
    adminLoginButton.disabled = false;
  }
});

adminLogoutButton.addEventListener("click", () => signOut(auth));

onAuthStateChanged(auth, (user) => {
  currentUser = user;
  const admin = isAdmin();
  adminLoginButton.hidden = admin;
  adminLogoutButton.hidden = !admin;
  adminStatus.textContent = admin ? "관리자 모드" : "방문자 모드";
  renderEntries();
});

const guestbookQuery = query(
  guestbookCollection,
  orderBy("createdAt", "desc"),
  limit(30),
);

onSnapshot(
  guestbookQuery,
  (snapshot) => {
    currentDocuments = snapshot.docs;
    renderEntries();
    loading.textContent = snapshot.empty ? "아직 남겨진 글이 없습니다. 첫 인사를 건네주세요." : "";
  },
  (error) => {
    console.error("방명록 불러오기 실패:", error);
    loading.textContent = "방명록을 불러오지 못했습니다. 잠시 후 다시 시도해 주세요.";
  },
);

form.addEventListener("submit", async (event) => {
  event.preventDefault();

  const name = nameInput.value.trim();
  const message = messageInput.value.trim();
  if (!name || !message) {
    status.textContent = "이름과 메시지를 모두 입력해 주세요.";
    return;
  }

  submitButton.disabled = true;
  status.textContent = "메시지를 기록하고 있습니다.";

  try {
    await addDoc(guestbookCollection, {
      name,
      message,
      createdAt: serverTimestamp(),
    });
    form.reset();
    messageCount.textContent = "0 / 300";
    status.textContent = "방명록이 등록되었습니다. 고마워요!";
  } catch (error) {
    console.error("방명록 등록 실패:", error);
    status.textContent = "등록하지 못했습니다. 잠시 후 다시 시도해 주세요.";
  } finally {
    submitButton.disabled = false;
  }
});

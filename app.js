import { initializeApp } from "https://www.gstatic.com/firebasejs/12.13.0/firebase-app.js";
import {
  getDatabase,
  onValue,
  push,
  ref,
  remove,
  serverTimestamp,
  update,
} from "https://www.gstatic.com/firebasejs/12.13.0/firebase-database.js";

const firebaseConfig = {
  apiKey: "AIzaSyC-uf8u7g2bV3djXCs0eXRBrEJBKaA7XIA",
  authDomain: "todo-cursor-34f1b.firebaseapp.com",
  databaseURL: "https://todo-cursor-34f1b-default-rtdb.firebaseio.com/",
  projectId: "todo-cursor-34f1b",
  storageBucket: "todo-cursor-34f1b.firebasestorage.app",
  messagingSenderId: "979445035602",
  appId: "1:979445035602:web:d21fa94c87238363b7258b",
};

const app = initializeApp(firebaseConfig);
const database = getDatabase(app);
const todosRef = ref(database, "todos");

const addForm = document.getElementById("addForm");
const todoInput = document.getElementById("todoInput");
const todoList = document.getElementById("todoList");
const emptyState = document.getElementById("emptyState");
const statsEl = document.getElementById("stats");

let todos = [];

function render() {
  todoList.innerHTML = "";

  todos.forEach((todo) => {
    const li = document.createElement("li");
    li.className = "todo-item" + (todo.completed ? " completed" : "");
    li.dataset.id = todo.id;

    const checkbox = document.createElement("input");
    checkbox.type = "checkbox";
    checkbox.className = "todo-checkbox";
    checkbox.checked = todo.completed;
    checkbox.setAttribute("aria-label", "완료 표시");
    checkbox.addEventListener("change", () => toggleComplete(todo.id));

    const text = document.createElement("span");
    text.className = "todo-text";
    text.textContent = todo.text;

    const editWrap = document.createElement("div");
    editWrap.className = "todo-edit-wrap";

    const editInput = document.createElement("input");
    editInput.type = "text";
    editInput.className = "todo-edit-input";
    editInput.value = todo.text;
    editInput.maxLength = 200;

    const saveBtn = document.createElement("button");
    saveBtn.type = "button";
    saveBtn.className = "btn btn-primary";
    saveBtn.textContent = "저장";
    saveBtn.addEventListener("click", () => finishEdit(todo.id, editInput));

    editInput.addEventListener("keydown", (e) => {
      if (e.key === "Enter") finishEdit(todo.id, editInput);
      if (e.key === "Escape") cancelEdit(li);
    });

    editWrap.append(editInput, saveBtn);

    const actions = document.createElement("div");
    actions.className = "todo-actions";

    const editBtn = document.createElement("button");
    editBtn.type = "button";
    editBtn.className = "btn btn-icon";
    editBtn.setAttribute("aria-label", "수정");
    editBtn.innerHTML = editIconSvg();
    editBtn.addEventListener("click", () => startEdit(li, editInput));

    const deleteBtn = document.createElement("button");
    deleteBtn.type = "button";
    deleteBtn.className = "btn btn-icon danger";
    deleteBtn.setAttribute("aria-label", "삭제");
    deleteBtn.innerHTML = deleteIconSvg();
    deleteBtn.addEventListener("click", () => deleteTodo(todo.id));

    actions.append(editBtn, deleteBtn);
    li.append(checkbox, text, editWrap, actions);
    todoList.appendChild(li);
  });

  const total = todos.length;
  const done = todos.filter((t) => t.completed).length;
  emptyState.classList.toggle("hidden", total > 0);
  statsEl.textContent =
    total === 0 ? "" : `전체 ${total}개 · 완료 ${done}개 · 남은 ${total - done}개`;
}

function editIconSvg() {
  return `<svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" aria-hidden="true"><path d="M11 4H4a2 2 0 0 0-2 2v14a2 2 0 0 0 2 2h14a2 2 0 0 0 2-2v-7"/><path d="M18.5 2.5a2.121 2.121 0 0 1 3 3L12 15l-4 1 1-4 9.5-9.5z"/></svg>`;
}

function deleteIconSvg() {
  return `<svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" aria-hidden="true"><polyline points="3 6 5 6 21 6"/><path d="M19 6v14a2 2 0 0 1-2 2H7a2 2 0 0 1-2-2V6m3 0V4a2 2 0 0 1 2-2h4a2 2 0 0 1 2 2v2"/></svg>`;
}

async function addTodo(text) {
  const trimmed = text.trim();
  if (!trimmed) return;

  await push(todosRef, {
    text: trimmed,
    completed: false,
    createdAt: serverTimestamp(),
  });
}

async function deleteTodo(id) {
  await remove(ref(database, `todos/${id}`));
}

async function toggleComplete(id) {
  const todo = todos.find((t) => t.id === id);
  if (todo) {
    await update(ref(database, `todos/${id}`), {
      completed: !todo.completed,
    });
  }
}

function startEdit(li, editInput) {
  document.querySelectorAll(".todo-item.editing").forEach((el) => {
    el.classList.remove("editing");
  });
  li.classList.add("editing");
  editInput.focus();
  editInput.select();
}

function cancelEdit(li) {
  li.classList.remove("editing");
}

async function finishEdit(id, editInput) {
  const trimmed = editInput.value.trim();
  if (!trimmed) {
    deleteTodo(id);
    return;
  }

  await update(ref(database, `todos/${id}`), {
    text: trimmed,
  });
}

addForm.addEventListener("submit", async (e) => {
  e.preventDefault();

  try {
    await addTodo(todoInput.value);
    todoInput.value = "";
    todoInput.focus();
  } catch (error) {
    console.error("Failed to add todo:", error);
    alert("할 일을 저장하지 못했습니다. Firebase 설정을 확인해 주세요.");
  }
});

onValue(
  todosRef,
  (snapshot) => {
    const data = snapshot.val() ?? {};

    todos = Object.entries(data)
      .map(([id, todo]) => ({
        id,
        text: todo.text,
        completed: Boolean(todo.completed),
        createdAt: typeof todo.createdAt === "number" ? todo.createdAt : 0,
      }))
      .sort((a, b) => b.createdAt - a.createdAt);

    render();
  },
  (error) => {
    console.error("Failed to load todos:", error);
    statsEl.textContent = "Firebase에서 할 일을 불러오지 못했습니다.";
  },
);

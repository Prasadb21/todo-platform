// Configuration
const API_BASE_URL =
  window.location.hostname === "localhost" ? "http://localhost:3000" : "/api";

// State
let todos = [];
let isLoading = false;

// DOM Elements
const todoList = document.getElementById("todoList");
const todoInput = document.getElementById("todoInput");
const addTodoForm = document.getElementById("addTodoForm");
const loadingState = document.getElementById("loadingState");
const errorState = document.getElementById("errorState");
const emptyState = document.getElementById("emptyState");
const errorText = document.getElementById("errorText");
const connectionStatus = document.getElementById("connectionStatus");
const statusMessage = document.getElementById("statusMessage");
const healthStatus = document.getElementById("healthStatus");
const totalCount = document.getElementById("totalCount");
const activeCount = document.getElementById("activeCount");
const completedCount = document.getElementById("completedCount");

// Utility Functions
function showLoading() {
  isLoading = true;
  loadingState.classList.remove("hidden");
  todoList.classList.add("hidden");
  errorState.classList.add("hidden");
  emptyState.classList.add("hidden");
}

function hideLoading() {
  isLoading = false;
  loadingState.classList.add("hidden");
}

function showError(message) {
  errorText.textContent = message;
  errorState.classList.remove("hidden");
  todoList.classList.add("hidden");
  emptyState.classList.add("hidden");
  showConnectionStatus(message, "error");
}

function showConnectionStatus(message, type = "warning") {
  statusMessage.textContent = message;
  connectionStatus.className = `status-bar ${type}`;
  connectionStatus.classList.remove("hidden");

  if (type === "success") {
    setTimeout(() => {
      connectionStatus.classList.add("hidden");
    }, 3000);
  }
}

function updateStats() {
  const total = todos.length;
  const completed = todos.filter((t) => t.completed).length;
  const active = total - completed;

  totalCount.textContent = total;
  activeCount.textContent = active;
  completedCount.textContent = completed;
}

function formatDate(dateString) {
  const date = new Date(dateString);
  const now = new Date();
  const diff = now - date;

  // Less than 1 minute
  if (diff < 60000) return "Just now";

  // Less than 1 hour
  if (diff < 3600000) {
    const minutes = Math.floor(diff / 60000);
    return `${minutes} minute${minutes > 1 ? "s" : ""} ago`;
  }

  // Less than 1 day
  if (diff < 86400000) {
    const hours = Math.floor(diff / 3600000);
    return `${hours} hour${hours > 1 ? "s" : ""} ago`;
  }

  // Format as date
  return date.toLocaleDateString("en-US", {
    month: "short",
    day: "numeric",
    year: date.getFullYear() !== now.getFullYear() ? "numeric" : undefined,
  });
}

// API Functions
async function fetchWithErrorHandling(url, options = {}) {
  try {
    const response = await fetch(url, {
      ...options,
      headers: {
        "Content-Type": "application/json",
        ...options.headers,
      },
    });

    if (!response.ok) {
      const error = await response
        .json()
        .catch(() => ({ error: "Unknown error" }));
      throw new Error(error.error || `HTTP ${response.status}`);
    }

    return await response.json();
  } catch (err) {
    if (err.name === "TypeError" && err.message === "Failed to fetch") {
      throw new Error(
        "Cannot connect to server. Please check if the backend is running.",
      );
    }
    throw err;
  }
}

async function checkHealth() {
  try {
    await fetchWithErrorHandling(`${API_BASE_URL}/health`);
    healthStatus.textContent = "✅";
    healthStatus.title = "Server is healthy";
    return true;
  } catch (err) {
    healthStatus.textContent = "❌";
    healthStatus.title = "Server is down";
    return false;
  }
}

async function fetchTodos() {
  try {
    showLoading();
    const data = await fetchWithErrorHandling(`${API_BASE_URL}/todos`);
    todos = data;
    renderTodos();
    hideLoading();
    updateStats();
  } catch (err) {
    hideLoading();
    showError(err.message);
    console.error("Failed to fetch todos:", err);
  }
}

async function createTodo(title) {
  try {
    const newTodo = await fetchWithErrorHandling(`${API_BASE_URL}/todos`, {
      method: "POST",
      body: JSON.stringify({ title }),
    });

    todos.unshift(newTodo);
    renderTodos();
    updateStats();
    showConnectionStatus("Todo added successfully!", "success");
    return newTodo;
  } catch (err) {
    showConnectionStatus(`Failed to add todo: ${err.message}`, "error");
    throw err;
  }
}

async function updateTodo(id, updates) {
  try {
    const updatedTodo = await fetchWithErrorHandling(
      `${API_BASE_URL}/todos/${id}`,
      {
        method: "PUT",
        body: JSON.stringify(updates),
      },
    );

    const index = todos.findIndex((t) => t.id === id);
    if (index !== -1) {
      todos[index] = updatedTodo;
      renderTodos();
      updateStats();
    }

    return updatedTodo;
  } catch (err) {
    showConnectionStatus(`Failed to update todo: ${err.message}`, "error");
    throw err;
  }
}

async function deleteTodo(id) {
  try {
    await fetchWithErrorHandling(`${API_BASE_URL}/todos/${id}`, {
      method: "DELETE",
    });

    todos = todos.filter((t) => t.id !== id);
    renderTodos();
    updateStats();
    showConnectionStatus("Todo deleted successfully!", "success");
  } catch (err) {
    showConnectionStatus(`Failed to delete todo: ${err.message}`, "error");
    throw err;
  }
}

// Render Functions
function renderTodos() {
  if (todos.length === 0) {
    todoList.classList.add("hidden");
    emptyState.classList.remove("hidden");
    errorState.classList.add("hidden");
    return;
  }

  todoList.classList.remove("hidden");
  emptyState.classList.add("hidden");
  errorState.classList.add("hidden");

  todoList.innerHTML = todos
    .map(
      (todo) => `
        <li class="todo-item ${todo.completed ? "completed" : ""}" data-id="${todo.id}">
            <input 
                type="checkbox" 
                class="todo-checkbox" 
                ${todo.completed ? "checked" : ""}
                onchange="handleToggleTodo(${todo.id}, this)"
            >
            <div class="todo-content">
                <span class="todo-title">${escapeHtml(todo.title)}</span>
                <span class="todo-date">${formatDate(todo.created_at)}</span>
            </div>
            <button 
                class="delete-btn" 
                onclick="handleDeleteTodo(${todo.id}, this)"
            >
                Delete
            </button>
        </li>
    `,
    )
    .join("");
}

function escapeHtml(text) {
  const div = document.createElement("div");
  div.textContent = text;
  return div.innerHTML;
}

// Event Handlers
async function handleAddTodo(e) {
  e.preventDefault();

  const title = todoInput.value.trim();
  if (!title) return;

  const submitBtn = e.target.querySelector('button[type="submit"]');
  const btnText = submitBtn.querySelector(".btn-text");
  const btnLoader = submitBtn.querySelector(".btn-loader");

  try {
    submitBtn.disabled = true;
    btnText.classList.add("hidden");
    btnLoader.classList.remove("hidden");

    await createTodo(title);
    todoInput.value = "";
    todoInput.focus();
  } catch (err) {
    console.error("Failed to add todo:", err);
  } finally {
    submitBtn.disabled = false;
    btnText.classList.remove("hidden");
    btnLoader.classList.add("hidden");
  }
}

async function handleToggleTodo(id, checkbox) {
  const originalState = checkbox.checked;

  try {
    checkbox.disabled = true;
    await updateTodo(id, { completed: checkbox.checked });
  } catch (err) {
    checkbox.checked = !originalState;
    console.error("Failed to toggle todo:", err);
  } finally {
    checkbox.disabled = false;
  }
}

async function handleDeleteTodo(id, button) {
  const todoItem = button.closest(".todo-item");

  try {
    button.disabled = true;
    button.textContent = "Deleting...";
    todoItem.classList.add("deleting");

    await new Promise((resolve) => setTimeout(resolve, 300)); // Wait for animation
    await deleteTodo(id);
  } catch (err) {
    button.disabled = false;
    button.textContent = "Delete";
    todoItem.classList.remove("deleting");
    console.error("Failed to delete todo:", err);
  }
}

// Initialize App
async function init() {
  console.log("🚀 Initializing Todo App...");
  console.log("API Base URL:", API_BASE_URL);

  // Check server health
  const isHealthy = await checkHealth();
  if (!isHealthy) {
    showError(
      "Server is not responding. Please ensure the backend is running.",
    );
    return;
  }

  // Fetch initial todos
  await fetchTodos();

  // Setup event listeners
  addTodoForm.addEventListener("submit", handleAddTodo);

  // Periodic health check
  setInterval(checkHealth, 30000); // Every 30 seconds

  console.log("✅ App initialized successfully");
}

// Start the app
if (document.readyState === "loading") {
  document.addEventListener("DOMContentLoaded", init);
} else {
  init();
}

// Handle visibility change to refresh when tab becomes active
document.addEventListener("visibilitychange", () => {
  if (!document.hidden && !isLoading) {
    fetchTodos();
    checkHealth();
  }
});

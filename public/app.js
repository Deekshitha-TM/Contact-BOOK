const form = document.getElementById("contact-form");
const nameInput = document.getElementById("name");
const phoneInput = document.getElementById("phone");
const emailInput = document.getElementById("email");
const submitBtn = document.getElementById("submit-btn");
const tbody = document.getElementById("contacts-body");
const message = document.getElementById("message");
const searchInput = document.getElementById("search");

let contacts = [];
let editingId = null;

function showMessage(text, isError = false) {
  message.textContent = text;
  message.style.color = isError ? "#b02a37" : "#666";
}

function clearForm() {
  editingId = null;
  form.reset();
  submitBtn.textContent = "Add Contact";
}

function renderContacts() {
  const query = searchInput.value.trim().toLowerCase();
  const filtered = contacts.filter((contact) =>
    contact.name.toLowerCase().includes(query) ||
    contact.email.toLowerCase().includes(query)
  );

  tbody.innerHTML = "";

  if (filtered.length === 0) {
    showMessage("No contacts found.");
    return;
  }

  showMessage(`${filtered.length} contact(s) shown.`);

  filtered.forEach((contact) => {
    const row = document.createElement("tr");

    const nameCell = document.createElement("td");
    nameCell.textContent = contact.name;
    const emailCell = document.createElement("td");
    emailCell.textContent = contact.email;
    const phoneCell = document.createElement("td");
    phoneCell.textContent = contact.phone;

    const actions = document.createElement("div");
    actions.className = "actions";

    const editBtn = document.createElement("button");
    editBtn.textContent = "Edit";
    editBtn.className = "btn-secondary";
    editBtn.addEventListener("click", () => {
      editingId = contact.id;
      nameInput.value = contact.name;
      emailInput.value = contact.email;
      phoneInput.value = contact.phone;
      submitBtn.textContent = "Update Contact";
      nameInput.focus();
    });

    const deleteBtn = document.createElement("button");
    deleteBtn.textContent = "Delete";
    deleteBtn.className = "btn-danger";
    deleteBtn.addEventListener("click", async () => {
      try {
        const response = await fetch(`/contacts/${contact.id}`, {
          method: "DELETE",
        });
        if (!response.ok) {
          throw new Error("Failed to delete contact");
        }
        await loadContacts();
      } catch (error) {
        showMessage(error.message, true);
      }
    });

    const actionCell = document.createElement("td");
    actions.append(editBtn, deleteBtn);
    actionCell.appendChild(actions);
    row.append(nameCell, emailCell, phoneCell, actionCell);
    tbody.appendChild(row);
  });
}

async function loadContacts() {
  try {
    const response = await fetch("/contacts");
    if (!response.ok) {
      throw new Error("Failed to fetch contacts");
    }
    contacts = await response.json();
    renderContacts();
  } catch (error) {
    showMessage(error.message, true);
  }
}

form.addEventListener("submit", async (event) => {
  event.preventDefault();

  const payload = {
    name: nameInput.value.trim(),
    email: emailInput.value.trim(),
    phone: phoneInput.value.trim(),
  };

  if (!payload.name || !payload.email || !payload.phone) {
    showMessage("Name, email and phone are required.", true);
    return;
  }

  try {
    const isEditing = editingId !== null;
    const endpoint = isEditing ? `/contacts/${editingId}` : "/contacts";
    const method = isEditing ? "PUT" : "POST";

    const response = await fetch(endpoint, {
      method,
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify(payload),
    });

    const data = await response.json().catch(() => ({}));
    if (!response.ok) {
      throw new Error(data.error || "Failed to save contact");
    }

    clearForm();
    await loadContacts();
  } catch (error) {
    showMessage(error.message, true);
  }
});

searchInput.addEventListener("input", renderContacts);

loadContacts();

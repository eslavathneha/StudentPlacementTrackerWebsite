
const STORAGE_KEY = "studentApplications";

let applications = loadApplications();
let editingId = null;
let selectedDetailsId = null;
let toastTimer;

const $ = id => document.getElementById(id);

const statusColors = {
    Applied: "#7055d9",
    Interview: "#e8a43b",
    Selected: "#2caa75",
    Rejected: "#df6470"
};

function loadApplications() {
    try {
        const saved = JSON.parse(localStorage.getItem(STORAGE_KEY) || "[]");
        return Array.isArray(saved) ? saved.map(app => ({
            id: app.id || createId(),
            company: app.company || "",
            role: app.role || "",
            date: app.date || "",
            status: app.status || "Applied",
            history: Array.isArray(app.history) ? app.history : []
        })) : [];
    } catch {
        return [];
    }
}

function createId() {
    return Date.now().toString(36) + Math.random().toString(36).slice(2, 8);
}

function saveApplications() {
    localStorage.setItem(STORAGE_KEY, JSON.stringify(applications));
}

function escapeHTML(value) {
    return String(value).replace(/[&<>"']/g, char => ({
        "&": "&amp;",
        "<": "&lt;",
        ">": "&gt;",
        '"': "&quot;",
        "'": "&#039;"
    })[char]);
}

function formatDate(date) {
    if (!date) return "—";
    const parts = date.split("-");
    if (parts.length !== 3) return date;
    return `${parts[2]}-${parts[1]}-${parts[0]}`;
}

function showToast(message) {
    const toast = $("toast");
    toast.textContent = message;
    toast.classList.add("show");
    clearTimeout(toastTimer);
    toastTimer = setTimeout(() => toast.classList.remove("show"), 2600);
}

function openModal(id) {
    $(id).classList.add("show");
}

function closeModal(id) {
    $(id).classList.remove("show");
}

function closeAllModals() {
    document.querySelectorAll(".modal-overlay").forEach(modal => {
        modal.classList.remove("show");
    });
}

function addHistory(app, status) {
    if (!app.history) app.history = [];
    app.history.unshift({
        status,
        date: new Date().toISOString()
    });
}

function openAddModal() {
    editingId = null;
    $("application-form").reset();
    $("modal-title").textContent = "Add Application";
    $("date").value = new Date().toISOString().slice(0, 10);
    openModal("application-modal");
}

function openEditModal(id) {
    const app = applications.find(item => item.id === id);
    if (!app) return;

    editingId = id;
    $("modal-title").textContent = "Edit Application";
    $("company").value = app.company;
    $("role").value = app.role;
    $("date").value = app.date;
    $("status").value = app.status;
    openModal("application-modal");
}

function handleFormSubmit(event) {
    event.preventDefault();

    const company = $("company").value.trim();
    const role = $("role").value.trim();
    const date = $("date").value;
    const status = $("status").value;

    if (!company || !role || !date) {
        showToast("Please fill in all fields.");
        return;
    }

    if (editingId) {
        const app = applications.find(item => item.id === editingId);
        if (!app) return;

        const oldStatus = app.status;
        app.company = company;
        app.role = role;
        app.date = date;
        app.status = status;

        if (oldStatus !== status) addHistory(app, status);

        showToast("Application updated successfully!");
    } else {
        const app = {
            id: createId(),
            company,
            role,
            date,
            status,
            history: []
        };

        addHistory(app, status);
        applications.push(app);
        showToast("Application added successfully!");
    }

    saveApplications();
    closeModal("application-modal");
    renderAll();
}

function deleteApplication(id) {
    const app = applications.find(item => item.id === id);
    if (!app) return;

    if (!confirm(`Delete the application for ${app.company}?`)) return;

    applications = applications.filter(item => item.id !== id);
    saveApplications();
    renderAll();
    showToast("Application deleted.");
}

function openDetails(id) {
    const app = applications.find(item => item.id === id);
    if (!app) return;

    selectedDetailsId = id;

    $("details-content").innerHTML = `
        <div class="detail-item"><span>Company Name</span><strong>${escapeHTML(app.company)}</strong></div>
        <div class="detail-item"><span>Job Role</span><strong>${escapeHTML(app.role)}</strong></div>
        <div class="detail-item"><span>Application Date</span><strong>${escapeHTML(formatDate(app.date))}</strong></div>
        <div class="detail-item"><span>Current Status</span><strong><span class="status-badge status-${escapeHTML(app.status)}">${escapeHTML(app.status)}</span></strong></div>
        <div class="detail-item"><span>History Entries</span><strong>${app.history.length}</strong></div>
    `;

    openModal("details-modal");
}

function openHistory(id) {
    const app = applications.find(item => item.id === id);
    if (!app) return;

    const history = app.history || [];

    $("history-content").innerHTML = history.length
        ? history.map(entry => `
            <div class="history-entry">
                <strong>${escapeHTML(entry.status)}</strong>
                <small>${escapeHTML(new Date(entry.date).toLocaleString())}</small>
            </div>
        `).join("")
        : "<p class='empty-message'>No status history available.</p>";

    openModal("history-modal");
}

function getFilteredApplications() {
    const search = $("search-input").value.trim().toLowerCase();
    const filter = $("status-filter").value;
    const sort = $("sort-select").value;

    let result = applications.filter(app => {
        const matchesSearch =
            app.company.toLowerCase().includes(search) ||
            app.role.toLowerCase().includes(search);

        const matchesStatus = filter === "All" || app.status === filter;
        return matchesSearch && matchesStatus;
    });

    if (sort === "newest") result.sort((a, b) => b.date.localeCompare(a.date));
    if (sort === "oldest") result.sort((a, b) => a.date.localeCompare(b.date));
    if (sort === "company-asc") result.sort((a, b) => a.company.localeCompare(b.company));
    if (sort === "company-desc") result.sort((a, b) => b.company.localeCompare(a.company));
    if (sort === "status") result.sort((a, b) => a.status.localeCompare(b.status));

    return result;
}

function renderApplications() {
    const filtered = getFilteredApplications();

    $("application-table").innerHTML = filtered.map(app => `
        <tr>
            <td>${escapeHTML(app.company)}</td>
            <td>${escapeHTML(app.role)}</td>
            <td>${escapeHTML(formatDate(app.date))}</td>
            <td><span class="status-badge status-${escapeHTML(app.status)}">${escapeHTML(app.status)}</span></td>
            <td>
                <div class="action-buttons">
                    <button class="action-btn" data-action="view" data-id="${escapeHTML(app.id)}" title="View details">View</button>
                    <button class="action-btn" data-action="edit" data-id="${escapeHTML(app.id)}" title="Edit">Edit</button>
                    <button class="action-btn delete" data-action="delete" data-id="${escapeHTML(app.id)}" title="Delete">Delete</button>
                </div>
            </td>
        </tr>
    `).join("");

    $("empty-message").style.display = filtered.length ? "none" : "block";
    $("table-count").textContent = `Showing ${filtered.length} of ${applications.length} applications`;
}

function renderRecentApplications() {
    const recent = [...applications]
        .sort((a, b) => b.date.localeCompare(a.date))
        .slice(0, 5);

    $("recent-table").innerHTML = recent.map(app => `
        <tr>
            <td>${escapeHTML(app.company)}</td>
            <td>${escapeHTML(app.role)}</td>
            <td>${escapeHTML(formatDate(app.date))}</td>
            <td><span class="status-badge status-${escapeHTML(app.status)}">${escapeHTML(app.status)}</span></td>
        </tr>
    `).join("");

    $("recent-empty").style.display = recent.length ? "none" : "block";
}

function renderDashboard() {
    const total = applications.length;
    const statuses = ["Applied", "Interview", "Selected", "Rejected"];

    const counts = {};
    statuses.forEach(status => {
        counts[status] = applications.filter(app => app.status === status).length;
    });

    $("total-count").textContent = total;
    $("applied-count").textContent = counts.Applied;
    $("interview-count").textContent = counts.Interview;
    $("selected-count").textContent = counts.Selected;
    $("chart-total").textContent = total;

    let currentDegree = 0;
    const segments = statuses.map(status => {
        const degrees = total ? counts[status] / total * 360 : 0;
        const segment = `${statusColors[status]} ${currentDegree}deg ${currentDegree + degrees}deg`;
        currentDegree += degrees;
        return segment;
    });

    $("donut-chart").style.background = total
        ? `conic-gradient(${segments.join(",")})`
        : "#eae9f0";

    $("chart-legend").innerHTML = statuses.map(status => `
        <div class="legend-item">
            <span class="legend-dot" style="background:${statusColors[status]}"></span>
            <span>${status}: <strong>${counts[status]}</strong></span>
        </div>
    `).join("");

    $("status-overview").innerHTML = statuses.map(status => {
        const percentage = total ? Math.round(counts[status] / total * 100) : 0;
        return `
            <div class="status-row">
                <div class="status-label">
                    <span>${status}</span><strong>${counts[status]} (${percentage}%)</strong>
                </div>
                <div class="progress-track">
                    <div class="progress-fill" style="width:${percentage}%;background:${statusColors[status]}"></div>
                </div>
            </div>
        `;
    }).join("");
}

function renderAll() {
    renderDashboard();
    renderApplications();
    renderRecentApplications();
}

function exportCSV() {
    if (!applications.length) {
        showToast("There are no applications to export.");
        return;
    }

    const headers = ["Company", "Job Role", "Application Date", "Status"];

    const rows = applications.map(app => [
        app.company,
        app.role,
        app.date,
        app.status
    ]);

    const csv = [headers, ...rows]
        .map(row => row.map(value =>
            `"${String(value).replace(/"/g, '""')}"`
        ).join(","))
        .join("\r\n");

    const blob = new Blob(["\uFEFF" + csv], {
        type: "text/csv;charset=utf-8;"
    });

    const url = URL.createObjectURL(blob);
    const link = document.createElement("a");
    link.href = url;
    link.download = "student-placement-applications.csv";
    document.body.appendChild(link);
    link.click();
    link.remove();
    URL.revokeObjectURL(url);

    showToast("CSV file exported successfully!");
}

function showPage(page) {
    document.querySelectorAll(".page-section").forEach(section => {
        section.style.display = section.id === page ? "block" : "none";
    });

    document.querySelectorAll(".nav-link").forEach(link => {
        link.classList.toggle("active", link.dataset.page === page);
    });

    $("page-title").textContent = page === "dashboard" ? "Dashboard" : "Applications";
    $("sidebar").classList.remove("open");
}

$("open-modal-btn").addEventListener("click", openAddModal);
$("close-modal-btn").addEventListener("click", () => closeModal("application-modal"));
$("cancel-btn").addEventListener("click", () => closeModal("application-modal"));
$("application-form").addEventListener("submit", handleFormSubmit);

$("search-input").addEventListener("input", renderApplications);
$("status-filter").addEventListener("change", renderApplications);
$("sort-select").addEventListener("change", renderApplications);
$("export-btn").addEventListener("click", exportCSV);

$("view-all-btn").addEventListener("click", () => showPage("applications"));

$("application-table").addEventListener("click", event => {
    const button = event.target.closest("button[data-action]");
    if (!button) return;

    const { action, id } = button.dataset;

    if (action === "view") openDetails(id);
    if (action === "edit") openEditModal(id);
    if (action === "delete") deleteApplication(id);
});

$("details-history-btn").addEventListener("click", () => {
    if (!selectedDetailsId) return;
    closeModal("details-modal");
    openHistory(selectedDetailsId);
});

document.querySelectorAll("[data-close]").forEach(button => {
    button.addEventListener("click", () => closeModal(button.dataset.close));
});

document.querySelectorAll(".nav-link").forEach(link => {
    link.addEventListener("click", () => showPage(link.dataset.page));
});

$("menu-toggle").addEventListener("click", () => {
    $("sidebar").classList.toggle("open");
});

document.querySelectorAll(".modal-overlay").forEach(overlay => {
    overlay.addEventListener("click", event => {
        if (event.target === overlay) closeModal(overlay.id);
    });
});

document.addEventListener("keydown", event => {
    if (event.key === "Escape") closeAllModals();
});

renderAll();
showPage("dashboard");


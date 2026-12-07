// ==========================================
// 1. APPLICATION CONFIGURATION
// ==========================================

const K = {
    users: "sb_users",
    food: "sb_food",
    requests: "sb_requests",
    session: "sb_session"
};

const $ = selector => document.querySelector(selector);
const $$ = selector => [...document.querySelectorAll(selector)];

const read = (key, fallback = []) => {
    try {
        return JSON.parse(localStorage.getItem(key)) ?? fallback;
    } catch {
        return fallback;
    }
};

const save = (key, value) => {
    localStorage.setItem(key, JSON.stringify(value));
};

const id = () =>
    Date.now() + "-" + Math.random().toString(16).slice(2, 8);

const esc = value =>
    String(value ?? "").replace(/[&<>"']/g, char => ({
        "&": "&amp;",
        "<": "&lt;",
        ">": "&gt;",
        '"': "&quot;",
        "'": "&#39;"
    })[char]);

const niceDate = value => {
    const date = new Date(value);

    return isNaN(date)
        ? "—"
        : date.toLocaleString([], {
            dateStyle: "medium",
            timeStyle: "short"
        });
};

const expired = item =>
    new Date(item.deadline).getTime() < Date.now();

const users = () => read(K.users);
const foods = () => read(K.food);
const reqs = () => read(K.requests);

let user = read(K.session, null);
let view = "home";

let searchText = "";
let categoryValue = "";
let locationValue = "";


// ==========================================
// 2. DEMO DATA
// ==========================================

function seed() {

    // Create demo accounts if they do not exist.
    if (!localStorage.getItem(K.users)) {

        save(K.users, [
            {
                id: "demo-donor",
                name: "Green Garden Cafe",
                email: "donor@gmail.com",
                password: "donor123",
                role: "donor",
                area: "New Baneshwor"
            },
            {
                id: "demo-recipient",
                name: "Community Food Hub",
                email: "recipient@gmail.com",
                password: "recipient123",
                role: "recipient",
                area: "Kathmandu"
            },
            {
                id: "demo-admin",
                name: "ShareBite Admin",
                email: "admin@gmail.com",
                password: "admin123",
                role: "admin",
                area: "Kathmandu"
            }
        ]);
    }

    // Update existing demo accounts created by earlier app versions.
    const demoCredentials = {
        "demo-donor": { email: "donor@gmail.com", password: "donor123" },
        "demo-recipient": { email: "recipient@gmail.com", password: "recipient123" },
        "demo-admin": { email: "admin@gmail.com", password: "admin123" }
    };
    let demoUsersUpdated = false;
    let existingUsers = users().map(account => {
        const credentials = demoCredentials[account.id];
        if (!credentials) return account;

        if (account.email !== credentials.email || account.password !== credentials.password) {
            demoUsersUpdated = true;
            return { ...account, ...credentials };
        }
        return account;
    });

    if (demoUsersUpdated) {
        save(K.users, existingUsers);
    }

    // Create sample food donations.
    if (!localStorage.getItem(K.food)) {

        let now = Date.now();

        save(K.food, [

            {
                id: "sample1",
                donorId: "demo-donor",
                donorName: "Green Garden Cafe",
                name: "Fresh vegetable meal boxes",
                category: "Cooked meals",
                quantity: 12,
                unit: "servings",
                location: "New Baneshwor, Kathmandu",
                deadline: new Date(
                    now + 8 * 3600000
                ).toISOString(),
                description:
                    "Freshly prepared vegetable and rice meal boxes. Please collect within the listed time.",
                status: "available",
                createdAt: new Date(now).toISOString()
            },

            {
                id: "sample2",
                donorId: "demo-donor",
                donorName: "Green Garden Cafe",
                name: "Seasonal fresh vegetables",
                category: "Fresh produce",
                quantity: 5,
                unit: "kg",
                location: "Baneshwor, Kathmandu",
                deadline: new Date(
                    now + 18 * 3600000
                ).toISOString(),
                description:
                    "A selection of clean seasonal vegetables. Please bring a reusable bag.",
                status: "available",
                createdAt: new Date(now).toISOString()
            },

            {
                id: "sample3",
                donorId: "demo-donor",
                donorName: "Green Garden Cafe",
                name: "Assorted bakery bread",
                category: "Bakery",
                quantity: 20,
                unit: "items",
                location: "Koteshwor, Kathmandu",
                deadline: new Date(
                    now + 12 * 3600000
                ).toISOString(),
                description:
                    "Assorted bread prepared today and packed for collection.",
                status: "available",
                createdAt: new Date(now).toISOString()
            }

        ]);
    }

    if (!localStorage.getItem(K.requests)) {
        save(K.requests, []);
    }
}

seed();


// ==========================================
// 3. NOTIFICATION SYSTEM
// ==========================================

function toast(message, error = false) {

    let element = document.createElement("div");

    element.className = "toast" + (error ? " error" : "");
    element.textContent = message;

    $("#toasts").append(element);

    setTimeout(() => {
        element.remove();
    }, 3000);
}


// ==========================================
// 4. PAGE NAVIGATION
// ==========================================

function show(page) {

    if (page === "dashboard" && !user) {
        return auth("login");
    }

    view = page;

    $$(".view").forEach(element => {
        element.classList.toggle(
            "active",
            element.id === "view-" + page
        );
    });

    $$(".navlink").forEach(element => {
        element.classList.toggle(
            "active",
            element.dataset.view === page
        );
    });

    $("#nav").classList.remove("open");

    window.scrollTo({
        top: 0,
        behavior: "smooth"
    });

    if (page === "home") home();
    if (page === "browse") browse();
    if (page === "dashboard") dashboard();

    header();
}


// ==========================================
// 5. HEADER MANAGEMENT
// ==========================================

function header() {

    let headerActions = $("#headerActions");

    headerActions.innerHTML = user

        ? `
            <button class="btn light" data-view="dashboard">
                My dashboard
            </button>

            <button class="btn primary" data-action="logout">
                Log out
            </button>
        `

        : `
            <button class="btn light" data-action="login">
                Log in
            </button>

            <button class="btn primary" data-action="register">
                Join ShareBite ↗
            </button>
        `;
}


// ==========================================
// 6. FOOD CATEGORY ICONS
// ==========================================

function emoji(category) {

    return ({
        "Fresh produce": "🥬",
        "Bakery": "🥖",
        "Cooked meals": "🍱",
        "Dairy": "🥛",
        "Packaged food": "🥫",
        "Other": "🍽️"
    })[category] || "🍽️";
}


// ==========================================
// 7. FOOD CARD DESIGN
// ==========================================

function card(item) {

    let type =
        item.category === "Bakery"
            ? "bakery"
            : item.category === "Dairy"
                ? "dairy"
                : "";

    return `
        <article class="foodcard">

            <div class="foodvisual ${type}">
                ${emoji(item.category)}

                <span class="tag">
                    ${esc(item.category)}
                </span>
            </div>

            <div class="foodbody">

                <h3>${esc(item.name)}</h3>

                <div class="meta">

                    <span>
                        ⌖ ${esc(item.location)}
                    </span>

                    <span>
                        ◷ ${esc(niceDate(item.deadline))}
                    </span>

                </div>

                <p>
                    ${esc(item.description || "Contact donor for details.")}
                </p>

                <div class="foodfoot">

                    <span>
                        ${esc(item.quantity)} ${esc(item.unit)}

                        <small>Available quantity</small>
                    </span>

                    <button
                        class="btn primary"
                        data-action="request"
                        data-id="${esc(item.id)}"
                    >
                        Request food
                    </button>

                </div>

            </div>

        </article>
    `;
}


// ==========================================
// 8. HOME PAGE
// ==========================================

function home() {

    let all = foods();

    let available = all.filter(item =>
        item.status === "available" && !expired(item)
    );

    $("#totalCount").textContent = all.length;

    $("#availableCount").textContent = available.length;

    $("#homeGrid").innerHTML = available.length

        ? available.slice(0, 3).map(card).join("")

        : `
            <div class="empty">
                🥕
                <h3>No listings yet</h3>
                <p>New donations will appear here.</p>
            </div>
        `;
}


// ==========================================
// 9. BROWSE AND SEARCH FOOD
// ==========================================

function browse() {

    let all = foods().filter(item =>
        item.status === "available" && !expired(item)
    );

    let locations = [
        ...new Set(all.map(item => item.location))
    ].sort();

    let select = $("#location");

    select.innerHTML =
        '<option value="">All pickup areas</option>' +
        locations.map(location =>
            `<option>${esc(location)}</option>`
        ).join("");

    if (locations.includes(locationValue)) {
        select.value = locationValue;
    } else {
        locationValue = "";
    }

    let query = searchText.toLowerCase().trim();

    let found = all.filter(item => {

        let matchesSearch =
            !query ||
            `${item.name} ${item.description} ${item.location} ${item.category}`
                .toLowerCase()
                .includes(query);

        let matchesCategory =
            !categoryValue ||
            item.category === categoryValue;

        let matchesLocation =
            !locationValue ||
            item.location === locationValue;

        return matchesSearch &&
            matchesCategory &&
            matchesLocation;
    });

    $("#resultCount").textContent =
        found.length +
        " listing" +
        (found.length === 1 ? "" : "s");

    $("#browseGrid").innerHTML =
        found.map(card).join("");

    $("#browseEmpty").classList.toggle(
        "hidden",
        !!found.length
    );
}


// ==========================================
// 10. LOGIN AND REGISTRATION PAGES
// ==========================================

function auth(mode) {

    view = "auth";

    $$(".view").forEach(element => {
        element.classList.toggle(
            "active",
            element.id === "view-auth"
        );
    });

    $("#nav").classList.remove("open");

    $("#authContent").innerHTML =

        mode === "register"

            ? `

                <h2>Create your account</h2>

                <p class="sub">
                    Join the community and help food find a new home.
                </p>

                <form class="authform" id="registerForm">

                    <label>
                        Full name / organisation

                        <input
                            name="name"
                            required
                            minlength="2"
                            maxlength="70"
                            placeholder="Your name"
                        >
                    </label>

                    <label>
                        Email address

                        <input
                            name="email"
                            type="email"
                            required
                            placeholder="you@example.com"
                        >
                    </label>

                    <label>
                        Password

                        <input
                            name="password"
                            type="password"
                            required
                            minlength="6"
                            placeholder="At least 6 characters"
                        >
                    </label>

                    <label>
                        Your role

                        <select name="role">

                            <option value="donor">
                                Food donor
                            </option>

                            <option value="recipient">
                                Food recipient / organisation
                            </option>

                        </select>
                    </label>

                    <label>
                        Your area

                        <input
                            name="area"
                            required
                            placeholder="e.g. Patan, Lalitpur"
                        >
                    </label>

                    <button class="btn primary">
                        Create account
                    </button>

                </form>

                <p class="switch">
                    Already registered?

                    <button data-action="login">
                        Log in
                    </button>
                </p>

                ${demoBox()}

            `

            : `

                <h2>Welcome back</h2>

                <p class="sub">
                    Log in to manage your ShareBite activity.
                </p>

                <form class="authform" id="loginForm">

                    <label>
                        Email address

                        <input
                            name="email"
                            type="email"
                            required
                            placeholder="you@example.com"
                        >
                    </label>

                    <label>
                        Password

                        <input
                            name="password"
                            type="password"
                            required
                            placeholder="Your password"
                        >
                    </label>

                    <button class="btn primary">
                        Log in
                    </button>

                </form>

                <p class="switch">
                    New to ShareBite?

                    <button data-action="register">
                        Create an account
                    </button>
                </p>

                ${demoBox()}

            `;

    window.scrollTo({
        top: 0,
        behavior: "smooth"
    });
}


// ==========================================
// 11. DEMO ACCOUNT INFORMATION
// ==========================================

function demoBox() {

    return `

        <div class="demo">

            <b>TRY THE DEMO ACCOUNTS</b>

            <div class="demobtns">

                <button data-action="demo" data-role="donor">
                    Donor demo
                </button>

                <button data-action="demo" data-role="recipient">
                    Recipient demo
                </button>

                <button data-action="demo" data-role="admin">
                    Admin demo
                </button>

            </div>

            <p style="font-size:9px;margin-top:7px">
                Donor: donor@gmail.com / donor123<br>
                Recipient: recipient@gmail.com / recipient123<br>
                Admin: admin@gmail.com / admin123
            </p>

        </div>
    `;
}


// ==========================================
// 12. USER LOGIN
// ==========================================

function login(email, password) {

    let account = users().find(item =>
        item.email.toLowerCase() === email.toLowerCase() &&
        item.password === password
    );

    if (!account) {
        return toast(
            "Email or password is incorrect.",
            true
        );
    }

    user = {
        id: account.id,
        name: account.name,
        email: account.email,
        role: account.role,
        area: account.area
    };

    save(K.session, user);

    toast("Welcome, " + account.name + "!");

    show("dashboard");
}


// ==========================================
// 13. USER REGISTRATION
// ==========================================

function register(form) {

    let data = new FormData(form);

    let email = String(data.get("email"))
        .trim()
        .toLowerCase();

    if (users().some(item => item.email.toLowerCase() === email)) {

        return toast(
            "An account with this email already exists.",
            true
        );
    }

    let account = {

        id: id(),

        name: String(data.get("name")).trim(),

        email: email,

        password: String(data.get("password")),

        role: String(data.get("role")),

        area: String(data.get("area")).trim()
    };

    save(K.users, [
        ...users(),
        account
    ]);

    user = {
        id: account.id,
        name: account.name,
        email: account.email,
        role: account.role,
        area: account.area
    };

    save(K.session, user);

    toast("Account created successfully.");

    show("dashboard");
}


// ==========================================
// 14. USER LOGOUT
// ==========================================

function logout() {

    user = null;

    localStorage.removeItem(K.session);

    toast("You have logged out.");

    show("home");
}


// ==========================================
// 15. DONATION FORM
// ==========================================

function dateInput(iso) {

    let date = new Date(iso);

    date.setMinutes(
        date.getMinutes() - date.getTimezoneOffset()
    );

    return date.toISOString().slice(0, 16);
}


function openModal(item = null) {

    if (!user) {
        return auth("login");
    }

    if (user.role !== "donor") {

        return toast(
            "Only donor accounts can publish food listings.",
            true
        );
    }

    $("#donationForm").reset();

    $("#foodId").value = item?.id || "";

    $("#modalTitle").textContent =
        item ? "Edit food donation" : "Add a food donation";

    $("#foodName").value = item?.name || "";

    $("#foodCategory").value = item?.category || "";

    $("#foodQty").value = item?.quantity || "";

    $("#foodUnit").value = item?.unit || "servings";

    $("#foodLocation").value =
        item?.location || user.area || "";

    $("#foodDeadline").value = item
        ? dateInput(item.deadline)
        : dateInput(
            new Date(Date.now() + 86400000).toISOString()
        );

    $("#foodDesc").value = item?.description || "";

    $("#modal").classList.remove("hidden");
}


function closeModal() {

    $("#modal").classList.add("hidden");
}


// ==========================================
// 16. SAVE FOOD DONATION
// ==========================================

function saveFood() {

    let oldId = $("#foodId").value;

    let deadline = new Date($("#foodDeadline").value);

    if (isNaN(deadline) || deadline <= new Date()) {

        return toast(
            "Choose a future collection deadline.",
            true
        );
    }

    let previous = oldId
        ? foods().find(item => item.id === oldId)
        : null;

    let item = {

        id: oldId || id(),

        donorId: user.id,

        donorName: user.name,

        name: $("#foodName").value.trim(),

        category: $("#foodCategory").value,

        quantity: Number($("#foodQty").value),

        unit: $("#foodUnit").value,

        location: $("#foodLocation").value.trim(),

        deadline: deadline.toISOString(),

        description: $("#foodDesc").value.trim(),

        status: oldId
            ? (previous?.status || "available")
            : "available",

        createdAt: oldId
            ? (previous?.createdAt || new Date().toISOString())
            : new Date().toISOString()
    };

    if (
        !item.name ||
        !item.category ||
        !item.quantity ||
        item.quantity < 1 ||
        !item.location
    ) {

        return toast(
            "Complete all required fields.",
            true
        );
    }

    if (oldId) {

        save(
            K.food,
            foods().map(existing =>
                existing.id === oldId &&
                existing.donorId === user.id
                    ? item
                    : existing
            )
        );

    } else {

        save(K.food, [
            item,
            ...foods()
        ]);
    }

    closeModal();

    toast(
        oldId
            ? "Donation updated."
            : "Food donation published."
    );

    dashboard();
    home();
    browse();
}


// ==========================================
// 17. REQUEST FOOD
// ==========================================

function requestFood(foodId) {

    if (!user) {
        return auth("login");
    }

    if (user.role !== "recipient") {

        return toast(
            "Log in with a recipient account to request food.",
            true
        );
    }

    let item = foods().find(food =>
        food.id === foodId
    );

    if (
        !item ||
        item.status !== "available" ||
        expired(item)
    ) {

        return toast(
            "This listing is no longer available.",
            true
        );
    }

    let alreadyRequested = reqs().some(request =>
        request.foodId === foodId &&
        request.recipientId === user.id &&
        !["cancelled", "rejected"].includes(request.status)
    );

    if (alreadyRequested) {

        return toast(
            "You have already requested this listing.",
            true
        );
    }

    save(K.requests, [

        {
            id: id(),

            foodId: foodId,

            recipientId: user.id,

            recipientName: user.name,

            donorId: item.donorId,

            status: "pending",

            createdAt: new Date().toISOString()
        },

        ...reqs()
    ]);

    toast("Request sent to the donor.");

    dashboard();
}


// ==========================================
// 18. ACCEPT OR REJECT REQUESTS
// ==========================================

function setRequest(requestId, newStatus) {

    let request = reqs().find(item =>
        item.id === requestId
    );

    if (!request) return;

    let food = foods().find(item =>
        item.id === request.foodId
    );

    if (!food) return;

    if (
        user.role === "donor" &&
        food.donorId !== user.id
    ) {
        return;
    }

    if (
        newStatus === "accepted" &&
        food.status !== "available"
    ) {

        return toast(
            "This listing is no longer available.",
            true
        );
    }

    save(
        K.requests,
        reqs().map(item =>
            item.id === requestId
                ? { ...item, status: newStatus }
                : item
        )
    );

    if (newStatus === "accepted") {

        save(
            K.food,
            foods().map(item =>
                item.id === food.id
                    ? { ...item, status: "requested" }
                    : item
            )
        );
    }

    if (
        newStatus === "rejected" &&
        food.status === "requested"
    ) {

        save(
            K.food,
            foods().map(item =>
                item.id === food.id
                    ? { ...item, status: "available" }
                    : item
            )
        );
    }

    toast("Request " + newStatus + ".");

    dashboard();
    home();
    browse();
}


// ==========================================
// 19. CANCEL FOOD REQUEST
// ==========================================

function cancelRequest(requestId) {

    let request = reqs().find(item =>
        item.id === requestId
    );

    if (
        !request ||
        request.recipientId !== user.id
    ) {
        return;
    }

    let food = foods().find(item =>
        item.id === request.foodId
    );

    save(
        K.requests,
        reqs().map(item =>
            item.id === requestId
                ? { ...item, status: "cancelled" }
                : item
        )
    );

    if (food && food.status === "requested") {

        save(
            K.food,
            foods().map(item =>
                item.id === food.id
                    ? { ...item, status: "available" }
                    : item
            )
        );
    }

    toast("Request cancelled.");

    dashboard();
    browse();
    home();
}


// ==========================================
// 20. STATUS LABELS AND STATISTICS
// ==========================================

function status(value) {

    return `
        <span class="pill ${esc(value)}">
            ${esc(value)}
        </span>
    `;
}


function stat(label, number) {

    return `
        <div class="stat">

            <small>${esc(label)}</small>

            <b>${number}</b>

        </div>
    `;
}


function empty(message) {

    return `
        <div class="empty">

            🌱

            <h3>Nothing here yet</h3>

            <p>${esc(message)}</p>

        </div>
    `;
}


// ==========================================
// 21. REMOVE FOOD LISTING
// ==========================================

function removeFood(foodId) {

    let item = foods().find(food =>
        food.id === foodId
    );

    if (!item) return;

    if (
        user.role !== "admin" &&
        item.donorId !== user.id
    ) {
        return;
    }

    if (!confirm("Remove this food listing?")) {
        return;
    }

    save(
        K.food,
        foods().map(food =>
            food.id === foodId
                ? { ...food, status: "removed" }
                : food
        )
    );

    toast("Listing removed.");

    dashboard();
    browse();
    home();
}


// ==========================================
// 22. MARK FOOD AS COLLECTED
// ==========================================

function markCollected(foodId) {

    let item = foods().find(food =>
        food.id === foodId
    );

    if (!item) return;

    save(
        K.food,
        foods().map(food =>
            food.id === foodId
                ? { ...food, status: "collected" }
                : food
        )
    );

    let request = reqs().find(item =>
        item.foodId === foodId &&
        item.status === "accepted"
    );

    if (request) {

        save(
            K.requests,
            reqs().map(item =>
                item.id === request.id
                    ? { ...item, status: "collected" }
                    : item
            )
        );
    }

    toast("Marked as collected.");

    dashboard();
    home();
}


// ==========================================
// 23. DASHBOARD COMPONENTS
// ==========================================

function panel(title, subtitle, content, chip = "") {

    return `

        <section class="panel">

            <div class="panelhead">

                <div>

                    <h2>${title}</h2>

                    <p>${subtitle}</p>

                </div>

                ${
                    chip
                        ? `<span class="role">${chip}</span>`
                        : ""
                }

            </div>

            ${content}

        </section>
    `;
}


function table(headers, rows) {

    return `

        <div class="tablewrap">

            <table>

                <thead>

                    <tr>

                        ${headers.map(header =>
                            `<th>${header}</th>`
                        ).join("")}

                    </tr>

                </thead>

                <tbody>

                    ${rows || ""}

                </tbody>

            </table>

        </div>
    `;
}


// ==========================================
// 24. MAIN DASHBOARD
// ==========================================

function dashboard() {

    if (!user) {
        return auth("login");
    }

    $("#dashTitle").textContent =
        "Hello, " + user.name;

    $("#dashSub").textContent =

        user.role === "donor"

            ? "Manage your food donations and recipient requests."

            : user.role === "recipient"

                ? "Discover food and track your requests."

                : "Review platform activity and moderate listings.";

    $("#addFood").classList.toggle(
        "hidden",
        user.role !== "donor"
    );

    $("#addFood").onclick = () => openModal();

    let all = foods();
    let requests = reqs();

    let output = "";


    // --------------------------------------
    // DONOR DASHBOARD
    // --------------------------------------

    if (user.role === "donor") {

        let mine = all.filter(item =>
            item.donorId === user.id &&
            item.status !== "removed"
        );

        let incoming = requests.filter(item =>
            item.donorId === user.id
        );

        $("#stats").innerHTML =

            stat("My listings", mine.length) +

            stat(
                "Available",
                mine.filter(item =>
                    item.status === "available"
                ).length
            ) +

            stat(
                "Pending requests",
                incoming.filter(item =>
                    item.status === "pending"
                ).length
            ) +

            stat(
                "Collected",
                mine.filter(item =>
                    item.status === "collected"
                ).length
            );


        let foodRows = mine.map(item => `

            <tr>

                <td>
                    <b>${esc(item.name)}</b>
                    <br>
                    ${esc(item.quantity)} ${esc(item.unit)}
                </td>

                <td>${esc(item.location)}</td>

                <td>${niceDate(item.deadline)}</td>

                <td>${status(item.status)}</td>

                <td>

                    ${
                        item.status !== "collected"
                            ? `
                                <button
                                    class="mini"
                                    data-action="edit"
                                    data-id="${esc(item.id)}"
                                >
                                    Edit
                                </button>
                            `
                            : ""
                    }

                    <button
                        class="mini danger"
                        data-action="remove"
                        data-id="${esc(item.id)}"
                    >
                        Remove
                    </button>

                    ${
                        item.status === "requested"
                            ? `
                                <button
                                    class="mini"
                                    data-action="collected"
                                    data-id="${esc(item.id)}"
                                >
                                    Collected
                                </button>
                            `
                            : ""
                    }

                </td>

            </tr>

        `).join("");


        let requestRows = incoming.map(request => {

            let food = all.find(item =>
                item.id === request.foodId
            );

            return `

                <tr>

                    <td>
                        ${esc(food?.name || "Removed listing")}
                    </td>

                    <td>
                        ${esc(request.recipientName)}
                    </td>

                    <td>
                        ${status(request.status)}
                    </td>

                    <td>

                        ${
                            request.status === "pending"
                                ? `
                                    <button
                                        class="mini"
                                        data-action="accept"
                                        data-id="${esc(request.id)}"
                                    >
                                        Accept
                                    </button>

                                    <button
                                        class="mini danger"
                                        data-action="reject"
                                        data-id="${esc(request.id)}"
                                    >
                                        Reject
                                    </button>
                                `
                                : "—"
                        }

                    </td>

                </tr>
            `;
        }).join("");


        output =

            panel(
                "Your food listings",
                "Manage donations you have published.",
                mine.length
                    ? table(
                        [
                            "Food",
                            "Pickup area",
                            "Collect by",
                            "Status",
                            "Actions"
                        ],
                        foodRows
                    )
                    : empty("You have not published any food yet."),
                "DONOR"
            ) +

            panel(
                "Incoming requests",
                "Review requests from recipients.",
                incoming.length
                    ? table(
                        [
                            "Food",
                            "Recipient",
                            "Status",
                            "Actions"
                        ],
                        requestRows
                    )
                    : empty("No recipient requests yet.")
            );
    }


    // --------------------------------------
    // RECIPIENT DASHBOARD
    // --------------------------------------

    else if (user.role === "recipient") {

        let mine = requests.filter(item =>
            item.recipientId === user.id
        );

        let available = all.filter(item =>
            item.status === "available" &&
            !expired(item)
        ).slice(0, 3);


        $("#stats").innerHTML =

            stat("My requests", mine.length) +

            stat(
                "Pending",
                mine.filter(item =>
                    item.status === "pending"
                ).length
            ) +

            stat(
                "Accepted",
                mine.filter(item =>
                    item.status === "accepted"
                ).length
            ) +

            stat(
                "Collected",
                mine.filter(item =>
                    item.status === "collected"
                ).length
            );


        let requestRows = mine.map(request => {

            let food = all.find(item =>
                item.id === request.foodId
            );

            return `

                <tr>

                    <td>
                        <b>${esc(food?.name || "Unavailable")}</b>
                    </td>

                    <td>
                        ${esc(food?.donorName || "—")}
                    </td>

                    <td>
                        ${status(request.status)}
                    </td>

                    <td>

                        ${
                            ["pending", "accepted"].includes(request.status)
                                ? `
                                    <button
                                        class="mini danger"
                                        data-action="cancel-request"
                                        data-id="${esc(request.id)}"
                                    >
                                        Cancel
                                    </button>
                                `
                                : "—"
                        }

                    </td>

                </tr>
            `;
        }).join("");


        output =

            panel(
                "Your donation requests",
                "Track food you have requested.",
                mine.length
                    ? table(
                        [
                            "Food",
                            "Donor",
                            "Status",
                            "Action"
                        ],
                        requestRows
                    )
                    : empty("You have not requested any donations yet.")
            ) +

            panel(
                "Available food",
                "Explore some current listings.",
                available.length
                    ? `
                        <div class="foodgrid">
                            ${available.map(card).join("")}
                        </div>
                    `
                    : empty("No food is available right now.")
            );
    }


    // --------------------------------------
    // ADMIN DASHBOARD
    // --------------------------------------

    else {

        $("#stats").innerHTML =

            stat("Registered users", users().length) +

            stat(
                "Food listings",
                all.filter(item =>
                    item.status !== "removed"
                ).length
            ) +

            stat(
                "Open requests",
                requests.filter(item =>
                    item.status === "pending"
                ).length
            ) +

            stat(
                "Collected",
                all.filter(item =>
                    item.status === "collected"
                ).length
            );


        let active = all.filter(item =>
            item.status !== "removed"
        );


        let foodRows = active.map(item => `

            <tr>

                <td>
                    <b>${esc(item.name)}</b>
                    <br>
                    ${esc(item.donorName)}
                </td>

                <td>${esc(item.location)}</td>

                <td>${status(item.status)}</td>

                <td>

                    <button
                        class="mini danger"
                        data-action="remove"
                        data-id="${esc(item.id)}"
                    >
                        Remove
                    </button>

                    ${
                        item.status === "requested"
                            ? `
                                <button
                                    class="mini"
                                    data-action="collected"
                                    data-id="${esc(item.id)}"
                                >
                                    Collected
                                </button>
                            `
                            : ""
                    }

                </td>

            </tr>

        `).join("");


        let userRows = users().map(account => `

            <tr>

                <td>${esc(account.name)}</td>

                <td>${esc(account.email)}</td>

                <td>${esc(account.role)}</td>

                <td>${esc(account.area)}</td>

            </tr>

        `).join("");


        output =

            panel(
                "Food listing moderation",
                "Review listings and remove inappropriate entries.",
                active.length
                    ? table(
                        [
                            "Food / donor",
                            "Pickup area",
                            "Status",
                            "Actions"
                        ],
                        foodRows
                    )
                    : empty("No listings to moderate."),
                "ADMIN"
            ) +

            panel(
                "Registered accounts",
                "Prototype accounts stored in this browser.",
                table(
                    [
                        "Name",
                        "Email",
                        "Role",
                        "Area"
                    ],
                    userRows
                )
            );
    }


    $("#dashContent").innerHTML = output;
}


// ==========================================
// 25. BUTTON CLICK EVENTS
// ==========================================

document.addEventListener("click", event => {

    let viewButton = event.target.closest("[data-view]");

    if (viewButton) {

        event.preventDefault();

        show(viewButton.dataset.view);

        return;
    }

    let actionButton = event.target.closest("[data-action]");

    if (!actionButton) return;

    let action = actionButton.dataset.action;

    let foodId = actionButton.dataset.id;


    if (action === "login") auth("login");

    if (action === "register") auth("register");

    if (action === "logout") logout();

    if (action === "donate") {

        user
            ? openModal()
            : auth("register");
    }

    if (action === "close") closeModal();


    if (action === "demo") {

        let account = users().find(item =>
            item.role === actionButton.dataset.role &&
            item.email.endsWith("@gmail.com")
        );

        if (account) {
            login(account.email, account.password);
        }
    }


    if (action === "request") {
        requestFood(foodId);
    }


    if (action === "edit") {

        let item = foods().find(food =>
            food.id === foodId
        );

        if (item) openModal(item);
    }


    if (action === "remove") {
        removeFood(foodId);
    }


    if (action === "accept") {
        setRequest(foodId, "accepted");
    }


    if (action === "reject") {
        setRequest(foodId, "rejected");
    }


    if (action === "cancel-request") {
        cancelRequest(foodId);
    }


    if (action === "collected") {
        markCollected(foodId);
    }

});


// ==========================================
// 26. FORM SUBMISSION EVENTS
// ==========================================

document.addEventListener("submit", event => {

    if (event.target.id === "loginForm") {

        event.preventDefault();

        let data = new FormData(event.target);

        login(
            String(data.get("email")).trim(),
            String(data.get("password"))
        );
    }


    if (event.target.id === "registerForm") {

        event.preventDefault();

        register(event.target);
    }


    if (event.target.id === "donationForm") {

        event.preventDefault();

        saveFood();
    }

});


// ==========================================
// 27. SEARCH AND FILTER EVENTS
// ==========================================

$("#search").addEventListener("input", event => {

    searchText = event.target.value;

    browse();

    $("#search").value = searchText;

    $("#search").focus();
});


$("#category").addEventListener("change", event => {

    categoryValue = event.target.value;

    browse();
});


$("#location").addEventListener("change", event => {

    locationValue = event.target.value;

    browse();
});


// ==========================================
// 28. MOBILE NAVIGATION
// ==========================================

$("#menuToggle").addEventListener("click", () => {

    $("#nav").classList.toggle("open");

});


// ==========================================
// 29. MODAL EVENTS
// ==========================================

$("#modal").addEventListener("click", event => {

    if (event.target.id === "modal") {
        closeModal();
    }

});


document.addEventListener("keydown", event => {

    if (event.key === "Escape") {
        closeModal();
    }

});


// ==========================================
// 30. INITIAL APPLICATION LOAD
// ==========================================

// Check whether the saved session belongs
// to an account that still exists.

if (
    user &&
    !users().some(account => account.id === user.id)
) {

    user = null;

    localStorage.removeItem(K.session);
}


// Display the application.

header();

home();

show("home");

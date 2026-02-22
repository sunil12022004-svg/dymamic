document.addEventListener('DOMContentLoaded', () => {
    // --- Context Path Detection ---
    const getAutoContextPath = () => {
        const path = window.location.pathname;
        if (path === '/' || path === '/index.html') return '';
        const firstSlash = path.indexOf('/');
        const secondSlash = path.indexOf('/', firstSlash + 1);
        if (secondSlash === -1) return path === '/index.html' ? '' : path;
        return path.substring(firstSlash, secondSlash);
    };

    const API_URL = getAutoContextPath() + '/api';
    console.log('[Nexus] API Base URL:', API_URL);

    // --- State ---
    let userProfiles = [];
    let currentPage = 0;
    let pageSize = 10;
    let totalItems = 0;
    let currentUser = JSON.parse(localStorage.getItem('user')) || null;

    // --- DOM Elements ---
    const getEl = (id) => document.getElementById(id);

    const usersTable = getEl('usersTable');
    const usersList = getEl('usersList');
    const loadingState = getEl('loadingState');
    const emptyState = getEl('emptyState');
    const totalUsersStat = getEl('totalUsersStat');
    const activeUsersStat = getEl('activeUsersStat');
    const userModal = getEl('userModal');
    const loginModal = getEl('loginModal');
    const registerModal = getEl('registerModal');
    const userForm = getEl('userForm');
    const loginForm = getEl('loginForm');
    const registerForm = getEl('registerForm');
    const openAddModalBtn = getEl('openAddModalBtn');
    const btnSignOut = getEl('btnSignOut');
    const showRegisterLink = getEl('showRegisterLink');
    const closeRegisterBtn = getEl('closeRegisterBtn');
    const searchInput = getEl('searchInput');
    const prevPageBtn = getEl('prevPage');
    const nextPageBtn = getEl('nextPage');

    // --- Constants ---
    const EXTENSIVE_ROLES = [
        "Software Engineer", "Senior Software Engineer", "Lead Developer", "Full Stack Developer", "Frontend Developer", "Backend Developer", "Mobile Developer", "DevOps Engineer", "Cloud Architect", "Systems Administrator", "Network Engineer", "Security Analyst", "Data Scientist", "Data Analyst", "Machine Learning Engineer", "AI Researcher", "QA Engineer", "Automation Test Engineer", "Database Administrator", "IT Manager", "CTO", "CIO",
        "Product Manager", "Product Owner", "Scrum Master", "Agile Coach", "UX Designer", "UI Designer", "Product Designer", "Graphic Designer", "Art Director", "Creative Director", "UX Researcher", "Interaction Designer",
        "Marketing Manager", "Digital Marketing Specialist", "SEO Specialist", "Content Strategist", "Copywriter", "Social Media Manager", "Email Marketing Manager", "Growth Hacker", "Sales Representative", "Account Executive", "Sales Manager", "Business Development Manager", "Customer Success Manager", "VP of Sales", "CMO",
        "Accountant", "Senior Accountant", "Financial Analyst", "Financial Controller", "CFO", "Payroll Specialist", "Billing Specialist", "Tax Advisor", "Auditor",
        "HR Manager", "HR Generalist", "Recruiter", "Talent Acquisition Specialist", "Operations Manager", "Office Manager", "Executive Assistant", "Administrative Assistant", "COO", "Supply Chain Manager", "Logistics Coordinator",
        "Legal Counsel", "General Counsel", "Compliance Officer", "Paralegal", "Data Privacy Officer",
        "Customer Support Representative", "Technical Support Specialist", "Support Team Lead", "Helpdesk Technician",
        "CEO", "President", "Vice President", "Director of Operations", "Director of Engineering", "Director of Marketing", "Board Member",
        "Instructional Designer", "Corporate Trainer", "L&D Manager",
        "Medical Director", "Clinical Researcher", "Lab Technician", "Healthcare Administrator",
        "Consultant", "Freelancer", "Contractor", "Intern", "Volunteer"
    ].sort();

    // --- Initialization ---
    function init() {
        try {
            console.log('[Nexus] Starting Initialization...');
            populateRoleDropdowns();
            checkLoginStatus();
            setupNavigation();
            attachEventListeners();
            console.log('[Nexus] Initialization Complete');
        } catch (err) {
            console.error('[Nexus] Initialization Failed:', err);
        }
    }

    function populateRoleDropdowns() {
        const roleOptions = EXTENSIVE_ROLES.map(role => `<option value="${role}">${role}</option>`).join('');
        const userRole = getEl('userRole');
        const prefDefaultRole = getEl('prefDefaultRole');
        if (userRole) userRole.innerHTML = roleOptions;
        if (prefDefaultRole) prefDefaultRole.innerHTML = roleOptions;
    }

    function checkLoginStatus() {
        if (currentUser && currentUser.token) {
            if (loginModal) loginModal.classList.remove('active');
            if (btnSignOut) btnSignOut.style.display = 'flex';
            fetchUsersPaged();
        } else {
            console.log('[Nexus] No active session found');
            if (loginModal) loginModal.classList.add('active');
            if (btnSignOut) btnSignOut.style.display = 'none';
        }
    }

    // --- API Interactions ---
    async function authorizedFetch(url, options = {}) {
        const headers = options.headers || {};
        if (currentUser && currentUser.token) {
            headers['Authorization'] = `Bearer ${currentUser.token}`;
        }
        headers['Content-Type'] = 'application/json';

        const response = await fetch(url, { ...options, headers });
        if (response.status === 401 || response.status === 403) {
            console.warn('[Nexus] Session unauthorized/expired');
            handleLogout();
            throw new Error('Session expired. Please login again.');
        }
        return response;
    }

    async function fetchUsersPaged() {
        showLoading(true);
        try {
            const url = `${API_URL}/users/paged?page=${currentPage}&size=${pageSize}&sortBy=id&direction=desc`;
            const response = await authorizedFetch(url);
            if (!response.ok) throw new Error('Failed to fetch users');

            const data = await response.json();
            userProfiles = data.content;
            totalItems = data.totalElements;

            renderTable(userProfiles);
            updatePaginationInfo(data);
            updateStats(userProfiles);
        } catch (error) {
            console.error('[Nexus] Fetch Users Error:', error);
            showToast(error.message, 'error');
            setEmptyState(true);
        } finally {
            showLoading(false);
        }
    }

    // --- Auth Handlers ---
    function attachEventListeners() {
        console.log('[Nexus] Attaching event listeners...');

        if (loginForm) {
            loginForm.addEventListener('submit', async (e) => {
                e.preventDefault();
                console.log('[Nexus] Login form submitted');
                const email = getEl('loginEmail')?.value;
                const password = getEl('loginPassword')?.value;

                try {
                    const response = await fetch(`${API_URL}/auth/login`, {
                        method: 'POST',
                        headers: { 'Content-Type': 'application/json' },
                        body: JSON.stringify({ email, password })
                    });

                    if (!response.ok) {
                        const errText = await response.text();
                        console.warn('[Nexus] Login failed:', errText);
                        throw new Error('Invalid credentials');
                    }

                    const data = await response.json();
                    console.log('[Nexus] Login success:', data.email);
                    localStorage.setItem('user', JSON.stringify(data));
                    currentUser = data;

                    showToast(`Welcome back, ${data.name}!`, 'success');
                    checkLoginStatus();
                } catch (error) {
                    showToast(error.message, 'error');
                }
            });
        }

        if (registerForm) {
            registerForm.addEventListener('submit', async (e) => {
                e.preventDefault();
                console.log('[Nexus] Register form submitted');
                const userData = {
                    name: getEl('regName')?.value,
                    email: getEl('regEmail')?.value,
                    password: getEl('regPassword')?.value,
                    phone: getEl('regPhone')?.value,
                    role: 'User'
                };

                try {
                    const response = await fetch(`${API_URL}/auth/register`, {
                        method: 'POST',
                        headers: { 'Content-Type': 'application/json' },
                        body: JSON.stringify(userData)
                    });

                    if (!response.ok) {
                        const err = await response.text();
                        throw new Error(err || 'Registration failed');
                    }

                    showToast('Account created! Please login.', 'success');
                    if (registerModal) registerModal.classList.remove('active');
                } catch (error) {
                    showToast(error.message, 'error');
                }
            });
        }

        if (btnSignOut) btnSignOut.addEventListener('click', handleLogout);

        if (showRegisterLink) {
            showRegisterLink.addEventListener('click', (e) => {
                e.preventDefault();
                if (registerModal) registerModal.classList.add('active');
            });
        }

        if (closeRegisterBtn) closeRegisterBtn.addEventListener('click', () => registerModal.classList.remove('active'));

        if (openAddModalBtn) {
            openAddModalBtn.addEventListener('click', () => {
                if (userForm) userForm.reset();
                const userIdField = getEl('userId');
                if (userIdField) userIdField.value = '';
                const modalTitle = getEl('modalTitle');
                if (modalTitle) modalTitle.textContent = 'Add New User';
                const pwdGrp = getEl('passwordGroup');
                if (pwdGrp) pwdGrp.style.display = 'block';
                if (userModal) userModal.classList.add('active');
            });
        }

        if (getEl('closeModalBtn')) getEl('closeModalBtn').addEventListener('click', () => userModal.classList.remove('active'));
        if (getEl('cancelModalBtn')) getEl('cancelModalBtn').addEventListener('click', () => userModal.classList.remove('active'));

        if (userForm) {
            userForm.addEventListener('submit', async (e) => {
                e.preventDefault();
                const idField = getEl('userId');
                const id = idField?.value;
                const isUpdate = !!id;

                const userData = {
                    name: getEl('userName')?.value,
                    email: getEl('userEmail')?.value,
                    role: getEl('userRole')?.value,
                    status: getEl('userStatus')?.value,
                    phone: getEl('userPhone')?.value,
                    resumeUrl: getEl('userResume')?.value
                };

                if (!isUpdate) {
                    userData.password = getEl('userPassword')?.value;
                }

                try {
                    const url = isUpdate ? `${API_URL}/users/${id}` : `${API_URL}/auth/register`;
                    const method = isUpdate ? 'PUT' : 'POST';

                    const response = await authorizedFetch(url, {
                        method: method,
                        body: JSON.stringify(userData)
                    });

                    if (!response.ok) {
                        const err = await response.text();
                        throw new Error(err || 'Failed to save user');
                    }

                    showToast(`User ${isUpdate ? 'updated' : 'added'} successfully`, 'success');
                    if (userModal) userModal.classList.remove('active');
                    fetchUsersPaged();
                } catch (error) {
                    showToast(error.message, 'error');
                }
            });
        }

        if (prevPageBtn) {
            prevPageBtn.addEventListener('click', () => {
                if (currentPage > 0) {
                    currentPage--;
                    fetchUsersPaged();
                }
            });
        }

        if (nextPageBtn) {
            nextPageBtn.addEventListener('click', () => {
                currentPage++;
                fetchUsersPaged();
            });
        }

        if (searchInput) {
            searchInput.addEventListener('input', (e) => {
                const term = e.target.value.toLowerCase();
                // This local filter is for the current page; for full search, we'd need a backend endpoint
                const filtered = userProfiles.filter(u =>
                    u.name.toLowerCase().includes(term) || u.email.toLowerCase().includes(term)
                );
                renderTable(filtered);
            });
        }
    }

    function handleLogout() {
        console.log('[Nexus] Logging out...');
        localStorage.removeItem('user');
        currentUser = null;
        checkLoginStatus();
        showToast('You have been signed out.', 'success');
    }

    // --- UI Helpers ---
    function renderTable(users) {
        if (!usersList) return;
        usersList.innerHTML = '';
        if (users.length === 0) {
            setEmptyState(true);
            return;
        }
        setEmptyState(false);

        users.forEach((user, index) => {
            const tr = document.createElement('tr');
            tr.className = 'row-animate';
            tr.style.animationDelay = `${index * 0.05}s`;

            tr.innerHTML = `
                <td>
                    <div style="display: flex; align-items: center; gap: 0.75rem;">
                        <div style="width: 32px; height: 32px; border-radius: 50%; background: var(--primary); color: white; display: flex; align-items: center; justify-content: center; font-weight: 600; font-size: 0.85rem;">
                            ${user.name ? user.name.charAt(0).toUpperCase() : '?'}
                        </div>
                        <strong>${user.name || 'Unknown'}</strong>
                    </div>
                </td>
                <td>${user.email}</td>
                <td>${user.phone || '-'}</td>
                <td>${user.role}</td>
                <td><span class="status-badge ${user.status ? user.status.toLowerCase() : 'inactive'}">${user.status || 'Active'}</span></td>
                <td>
                    <div class="action-btns">
                        <button class="icon-btn edit" onclick="editUserRequest(${user.id})"><i class="fa-solid fa-pen"></i></button>
                        <button class="icon-btn delete" onclick="deleteUserRequest(${user.id})"><i class="fa-solid fa-trash"></i></button>
                    </div>
                </td>
            `;
            usersList.appendChild(tr);
        });
    }

    function updatePaginationInfo(data) {
        const ps = getEl('pageStart');
        const pe = getEl('pageEnd');
        const ti = getEl('totalItems');
        const cp = getEl('currentPage');

        if (ps) ps.textContent = data.empty ? 0 : (data.number * data.size) + 1;
        if (pe) pe.textContent = (data.number * data.size) + data.numberOfElements;
        if (ti) ti.textContent = data.totalElements;
        if (cp) cp.textContent = data.number + 1;

        if (prevPageBtn) prevPageBtn.disabled = data.first;
        if (nextPageBtn) nextPageBtn.disabled = data.last;
    }

    function updateStats(users) {
        if (totalUsersStat) totalUsersStat.textContent = totalItems;
        if (activeUsersStat) activeUsersStat.textContent = users.filter(u => u.status === 'Active').length + (totalItems > pageSize ? '+' : '');
    }

    function showLoading(show) {
        if (loadingState) loadingState.classList.toggle('hidden', !show);
        if (usersTable) usersTable.classList.toggle('hidden', show);
    }

    function setEmptyState(empty) {
        if (emptyState) emptyState.classList.toggle('hidden', !empty);
        if (usersTable) usersTable.classList.toggle('hidden', empty);
    }

    function showToast(message, type = 'success') {
        const container = getEl('toastContainer');
        if (!container) {
            console.warn('[Nexus] Toast container missing:', message);
            return;
        }
        const toast = document.createElement('div');
        toast.className = `toast ${type}`;

        const icon = type === 'success' ? '<i class="fa-solid fa-circle-check"></i>' : '<i class="fa-solid fa-circle-exclamation"></i>';

        toast.innerHTML = `${icon} <span>${message}</span>`;
        container.appendChild(toast);

        setTimeout(() => {
            toast.style.animation = 'fadeOut 0.3s ease forwards';
            setTimeout(() => toast.remove(), 300);
        }, 3000);
    }

    function setupNavigation() {
        const navItems = [
            { id: 'navUsers', view: 'viewUsers', title: 'User Management', subtitle: 'Manage access and profiles' },
            { id: 'navAnalytics', view: 'viewAnalytics', title: 'Data Analytics', subtitle: 'System insights' },
            { id: 'navSettings', view: 'viewSettings', title: 'Settings', subtitle: 'Preferences' }
        ];

        navItems.forEach(item => {
            const elem = getEl(item.id);
            if (!elem) return;

            elem.addEventListener('click', (e) => {
                e.preventDefault();
                navItems.forEach(i => {
                    const n = getEl(i.id);
                    const v = getEl(i.view);
                    if (n) n.classList.remove('active');
                    if (v) {
                        v.classList.add('hidden-view');
                        v.classList.remove('active-view');
                    }
                });
                elem.classList.add('active');
                const view = getEl(item.view);
                if (view) {
                    view.classList.remove('hidden-view');
                    view.classList.add('active-view');
                }
                const pt = getEl('pageTitle');
                if (pt) pt.textContent = item.title;
                const ps = getEl('pageSubtitle');
                if (ps) ps.textContent = item.subtitle;

                if (openAddModalBtn) openAddModalBtn.style.display = item.id === 'navUsers' ? 'flex' : 'none';
            });
        });
    }

    // --- Global Window Hooks ---
    window.editUserRequest = (id) => {
        const user = userProfiles.find(u => u.id === id);
        if (!user) return;

        const modalTitle = getEl('modalTitle');
        if (modalTitle) modalTitle.textContent = 'Edit Profile';

        if (getEl('userId')) getEl('userId').value = user.id;
        if (getEl('userName')) getEl('userName').value = user.name || '';
        if (getEl('userEmail')) getEl('userEmail').value = user.email || '';
        if (getEl('userRole')) getEl('userRole').value = user.role || '';
        if (getEl('userStatus')) getEl('userStatus').value = user.status || 'Active';
        if (getEl('userPhone')) getEl('userPhone').value = user.phone || '';
        if (getEl('userResume')) getEl('userResume').value = user.resumeUrl || '';

        const pwdGrp = getEl('passwordGroup');
        if (pwdGrp) pwdGrp.style.display = 'none';
        if (userModal) userModal.classList.add('active');
    };

    window.deleteUserRequest = async (id) => {
        if (!currentUser || currentUser.role !== 'Administrator') {
            showToast('Only Administrators can delete users.', 'error');
            return;
        }

        if (!confirm('Are you sure you want to delete this user?')) return;

        try {
            const response = await authorizedFetch(`${API_URL}/users/${id}`, { method: 'DELETE' });
            if (!response.ok) throw new Error('Deletion failed');

            showToast('User deleted successfully', 'success');
            fetchUsersPaged();
        } catch (error) {
            showToast(error.message, 'error');
        }
    };

    init();
});

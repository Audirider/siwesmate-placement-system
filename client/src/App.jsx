import { useEffect, useState } from "react";
import {
  LayoutDashboard, Building2, FileText, Users, LogOut, Plus,
  Search, CheckCircle, XCircle, Clock, MapPin, Bell,
  BriefcaseBusiness, Upload, ArrowRight, Trash2, Eye
} from "lucide-react";
import "./App.css";

const API_URL = "/api";

async function apiRequest(endpoint, options = {}, token = "") {
  const headers = { ...options.headers };

  if (token) headers.Authorization = `Bearer ${token}`;
  if (!(options.body instanceof FormData) && options.body) {
    headers["Content-Type"] = "application/json";
  }

  const response = await fetch(`${API_URL}${endpoint}`, {
    ...options,
    headers,
  });

  const contentType = response.headers.get("content-type") || "";

  if (!response.ok) {
    let errorMessage = "Something went wrong.";
    if (contentType.includes("application/json")) {
      const result = await response.json();
      errorMessage = result.message || errorMessage;
    } else {
      errorMessage = await response.text();
    }
    throw new Error(errorMessage);
  }

  if (contentType.includes("application/json")) return response.json();
  return response.blob();
}

function App() {
  const [token, setToken] = useState(() => localStorage.getItem("siwesmate_token") || "");
  const [user, setUser] = useState(() => {
    try {
      return JSON.parse(localStorage.getItem("siwesmate_user") || "null");
    } catch {
      return null;
    }
  });

  const [page, setPage] = useState("Dashboard");
  const [showRegister, setShowRegister] = useState(false);
  const [showApply, setShowApply] = useState(false);
  const [showOrgForm, setShowOrgForm] = useState(false);
  const [selectedOrg, setSelectedOrg] = useState(null);

  const [departments, setDepartments] = useState([]);
  const [organizations, setOrganizations] = useState([]);
  const [applications, setApplications] = useState([]);
  const [coordinators, setCoordinators] = useState([]);

  const [search, setSearch] = useState("");
  const [message, setMessage] = useState("");
  const [error, setError] = useState("");
  const [loading, setLoading] = useState(false);

  const role = user?.role || "";

  const notify = (text) => {
    setMessage(text);
    setError("");
    setTimeout(() => setMessage(""), 3500);
  };

  const showError = (text) => {
    setError(text);
    setMessage("");
  };

  // LOAD DEPARTMENTS
  useEffect(() => {
    apiRequest("/departments")
      .then(result => setDepartments(result.departments || []))
      .catch(err => showError(err.message));
  }, []);

  // LOAD DATA BASED ON ACCOUNT ROLE
  useEffect(() => {
    if (!user || !token) return;

    let cancelled = false;

    async function loadData() {
      setLoading(true);

      try {
        if (role === "STUDENT") {
          const [orgResult, appResult] = await Promise.all([
            apiRequest("/student/organizations", {}, token),
            apiRequest("/student/applications", {}, token),
          ]);

          if (!cancelled) {
            setOrganizations(orgResult.organizations || []);
            setApplications(appResult.applications || []);
          }
        }

        if (role === "COORDINATOR") {
          const [orgResult, appResult] = await Promise.all([
            apiRequest("/coordinator/organizations", {}, token),
            apiRequest("/coordinator/applications", {}, token),
          ]);

          if (!cancelled) {
            setOrganizations(orgResult.organizations || []);
            setApplications(appResult.applications || []);
          }
        }

        if (role === "ADMIN") {
          const [deptResult, coordinatorResult] = await Promise.all([
            apiRequest("/admin/departments", {}, token),
            apiRequest("/admin/coordinators/pending", {}, token),
          ]);

          if (!cancelled) {
            setDepartments(deptResult.departments || []);
            setCoordinators(coordinatorResult.coordinators || []);
          }
        }
      } catch (err) {
        if (!cancelled) showError(err.message);
      } finally {
        if (!cancelled) setLoading(false);
      }
    }

    loadData();

    return () => {
      cancelled = true;
    };
  }, [user, token, role, page]);

  // LOGIN
  const login = async (e) => {
    e.preventDefault();
    setLoading(true);

    try {
      const form = new FormData(e.target);

      const result = await apiRequest("/auth/login", {
        method: "POST",
        body: JSON.stringify({
          email: form.get("email"),
          password: form.get("password"),
        }),
      });

      localStorage.setItem("siwesmate_token", result.token);
      localStorage.setItem("siwesmate_user", JSON.stringify(result.user));

      setToken(result.token);
      setUser(result.user);
      setPage("Dashboard");
      setShowRegister(false);
      notify("Welcome back!");
    } catch (err) {
      showError(err.message);
    } finally {
      setLoading(false);
    }
  };

  // REGISTER STUDENT OR COORDINATOR
  const register = async (e) => {
    e.preventDefault();
    setLoading(true);

    try {
      const form = new FormData(e.target);
      const roleValue = form.get("role");

      const result = await apiRequest("/auth/register", {
        method: "POST",
        body: JSON.stringify({
          fullName: form.get("fullName"),
          email: form.get("email"),
          password: form.get("password"),
          phone: form.get("phone"),
          departmentId: form.get("departmentId"),
          role: roleValue,
          matricNumber: form.get("matricNumber"),
        }),
      });

      notify(result.message);
      setShowRegister(false);
      e.target.reset();
    } catch (err) {
      showError(err.message);
    } finally {
      setLoading(false);
    }
  };

  // LOGOUT
  const logout = () => {
    localStorage.removeItem("siwesmate_token");
    localStorage.removeItem("siwesmate_user");
    setToken("");
    setUser(null);
    setPage("Dashboard");
    setOrganizations([]);
    setApplications([]);
    setCoordinators([]);
    setShowRegister(false);
    notify("Signed out successfully.");
  };

  // STUDENT APPLICATION
  const submitApplication = async (e) => {
    e.preventDefault();
    setLoading(true);

    try {
      const form = new FormData(e.target);
      const body = new FormData();

      body.append(
        "organizationType",
        selectedOrg ? "RECOMMENDED" : "SELF_FOUND"
      );

      if (selectedOrg) {
        body.append("organizationId", selectedOrg.id);
      } else {
        body.append("organizationName", form.get("organizationName"));
        body.append("specialty", form.get("specialty"));
        body.append("address", form.get("address"));
        body.append("contactPhone", form.get("contactPhone"));
        body.append("contactEmail", form.get("contactEmail"));
      }

      body.append("acceptanceLetter", form.get("acceptanceLetter"));

      const result = await apiRequest("/student/applications", {
        method: "POST",
        body,
      }, token);

      setShowApply(false);
      setSelectedOrg(null);
      const updated = await apiRequest("/student/applications", {}, token);
      setApplications(updated.applications || []);
      notify(result.message);
    } catch (err) {
      showError(err.message);
    } finally {
      setLoading(false);
    }
  };

  // COORDINATOR ADDS ORGANIZATION
  const addOrganization = async (e) => {
    e.preventDefault();
    setLoading(true);

    try {
      const form = new FormData(e.target);

      const result = await apiRequest("/coordinator/organizations", {
        method: "POST",
        body: JSON.stringify({
          name: form.get("name"),
          specialty: form.get("specialty"),
          address: form.get("address"),
          phone: form.get("phone"),
          email: form.get("email"),
        }),
      }, token);

      const updated = await apiRequest("/coordinator/organizations", {}, token);
      setOrganizations(updated.organizations || []);
      setShowOrgForm(false);
      notify(result.message);
    } catch (err) {
      showError(err.message);
    } finally {
      setLoading(false);
    }
  };

  // DELETE ORGANIZATION
  const deleteOrganization = async (id) => {
    if (!window.confirm("Delete this recommended organization?")) return;

    try {
      const result = await apiRequest(`/coordinator/organizations/${id}`, {
        method: "DELETE",
      }, token);

      setOrganizations(organizations.filter(org => org.id !== id));
      notify(result.message);
    } catch (err) {
      showError(err.message);
    }
  };

  // COORDINATOR REVIEWS APPLICATION
  const updateApplication = async (id, status) => {
    let reviewReason = "";

    if (status === "REJECTED") {
      reviewReason = window.prompt("Enter the reason for rejecting this application:");

      if (!reviewReason || !reviewReason.trim()) {
        notify("A rejection reason is required.");
        return;
      }
    }

    try {
      const result = await apiRequest(`/coordinator/applications/${id}/review`, {
        method: "PATCH",
        body: JSON.stringify({ status, reviewReason }),
      }, token);

      const updated = await apiRequest("/coordinator/applications", {}, token);
      setApplications(updated.applications || []);
      notify(result.message);
    } catch (err) {
      showError(err.message);
    }
  };

  // ADMIN ADDS DEPARTMENT
  const addDepartment = async (e) => {
    e.preventDefault();

    try {
      const form = new FormData(e.target);

      const result = await apiRequest("/admin/departments", {
        method: "POST",
        body: JSON.stringify({
          name: form.get("department"),
          code: form.get("code"),
        }),
      }, token);

      const updated = await apiRequest("/admin/departments", {}, token);
      setDepartments(updated.departments || []);
      e.target.reset();
      notify(result.message);
    } catch (err) {
      showError(err.message);
    }
  };

  // ADMIN APPROVES OR REJECTS COORDINATOR
  const approveCoordinator = async (id, status) => {
    try {
      const result = await apiRequest(`/admin/coordinators/${id}/status`, {
        method: "PATCH",
        body: JSON.stringify({ status }),
      }, token);

      const updated = await apiRequest("/admin/coordinators/pending", {}, token);
      setCoordinators(updated.coordinators || []);
      notify(result.message);
    } catch (err) {
      showError(err.message);
    }
  };

  // OPEN ACCEPTANCE LETTER SECURELY
  const openLetter = async (id) => {
    try {
      const endpoint = role === "COORDINATOR"
        ? `/coordinator/applications/${id}/acceptance-letter`
        : `/student/applications/${id}/acceptance-letter`;

      const blob = await apiRequest(endpoint, {}, token);
      const url = URL.createObjectURL(blob);
      const link = document.createElement("a");

      link.href = url;
      link.target = "_blank";
      link.rel = "noopener";
      link.click();

      setTimeout(() => URL.revokeObjectURL(url), 60000);
    } catch (err) {
      showError(err.message);
    }
  };

  const navItems = role === "STUDENT"
    ? ["Dashboard", "Recommended Organizations", "My Applications"]
    : role === "COORDINATOR"
      ? ["Dashboard", "Organizations", "Applications"]
      : ["Dashboard", "Departments", "Coordinator Accounts"];

  const filteredOrganizations = organizations.filter(org =>
    `${org.name} ${org.specialty} ${org.address}`
      .toLowerCase()
      .includes(search.toLowerCase())
  );

  // AUTHENTICATION SCREEN
  if (!user) {
    return (
      <div className="auth-page">
        <div className="auth-brand">
          <div className="brand-icon logo-box">
            <img src="/kasu-logo.png" alt="Kaduna State University logo" />
          </div>
          <h1>SIWES<span>Mate</span></h1>
          <p>Kaduna State University · SIWES Placement Portal</p>
        </div>

        <div className="auth-card">
          <h2>{showRegister ? "Create an account" : "Welcome back"}</h2>
          <p className="muted">
            {showRegister
              ? "Register to access the SIWESMate portal."
              : "Sign in to continue to your dashboard."}
          </p>

          {showRegister ? (
            <form onSubmit={register}>
              <label>Full name</label>
              <input name="fullName" required placeholder="Enter your full name" />

              <label>Email address</label>
              <input name="email" type="email" required placeholder="you@example.com" />

              <label>Phone number</label>
              <input name="phone" required placeholder="Phone number" />

              <label>Register as</label>
              <select name="role" required defaultValue="STUDENT">
                <option value="STUDENT">Student</option>
                <option value="COORDINATOR">Department Coordinator</option>
              </select>

              <label>Department</label>
              <select name="departmentId" required defaultValue="">
                <option value="" disabled>Select department</option>
                {departments.map(d => (
                  <option key={d.id} value={d.id}>{d.name}</option>
                ))}
              </select>

              <label>Matric number (students only)</label>
              <input name="matricNumber" placeholder="e.g. INF/2023/001" />

              <label>Password (minimum 8 characters)</label>
              <input name="password" type="password" minLength="8" required placeholder="Create a password" />

              <button className="primary-btn full" disabled={loading}>
                {loading ? "Creating account..." : "Create account"}
                <ArrowRight size={17} />
              </button>
            </form>
          ) : (
            <form onSubmit={login}>
              <label>Email address</label>
              <input name="email" type="email" required placeholder="Enter your email" />

              <label>Password</label>
              <input name="password" type="password" required placeholder="Enter your password" />

              <button className="primary-btn full" disabled={loading}>
                {loading ? "Signing in..." : "Sign in"}
                <ArrowRight size={17} />
              </button>
            </form>
          )}

          <p className="auth-switch">
            {showRegister ? "Already have an account?" : "Don't have an account?"}
            <button onClick={() => { setShowRegister(!showRegister); setError(""); }}>
              {showRegister ? "Sign in" : "Register"}
            </button>
          </p>

          {error && <p className="error-message">{error}</p>}
          <p className="demo-note">Kaduna State University · SIWESMate Portal</p>
        </div>
      </div>
    );
  }

  const displayRole = role === "ADMIN"
    ? "Admin"
    : role === "COORDINATOR"
      ? "Coordinator"
      : "Student";

  const pendingApplications = applications.filter(a => a.status === "PENDING");
  const pendingCoordinators = coordinators.length;

  return (
    <div className="app-shell">
      <aside className="sidebar">
        <div className="side-brand">
          <div className="brand-icon logo-box">
            <img src="/kasu-logo.png" alt="Kaduna State University logo" />
          </div>
          <div>
            <strong>SIWES<span>Mate</span></strong>
            <small>Kaduna State University</small>
          </div>
        </div>

        <div className="profile">
          <div className="avatar">{user.fullName?.charAt(0)?.toUpperCase()}</div>
          <div>
            <strong>{user.fullName}</strong>
            <small>{displayRole}</small>
            {user.staffNumber && <small className="profile-id">{user.staffNumber}</small>}
          </div>
        </div>

        <p className="nav-caption">WORKSPACE</p>

        {navItems.map((item, index) => (
          <button
            key={item}
            className={`nav-link ${page === item ? "active" : ""}`}
            onClick={() => setPage(item)}
          >
            {index === 0
              ? <LayoutDashboard size={18} />
              : item.includes("Organization") || item === "Organizations" || item === "Departments"
                ? <Building2 size={18} />
                : item.includes("Coordinator")
                  ? <Users size={18} />
                  : <FileText size={18} />}
            {item}
          </button>
        ))}

        <div className="sidebar-bottom">
          <button className="nav-link" onClick={logout}>
            <LogOut size={18} /> Sign out
          </button>
          <small>SIWESMate · KASU © 2026</small>
        </div>
      </aside>

      <main className="main-area">
        <header className="topbar">
          <div>
            <span className="muted">Workspace / </span>
            <strong>{page}</strong>
          </div>
          <div className="top-actions">
            <span className="top-role">{displayRole}</span>
          </div>
        </header>

        <div className="content">
          <div className="welcome-row">
            <div>
              <p className="eyebrow">{displayRole.toUpperCase()} PORTAL</p>
              <h1>{page === "Dashboard" ? "Dashboard overview" : page}</h1>
              <p className="muted">
                {user.department?.name
                  ? `${user.department.name} · `
                  : ""}
                {role === "STUDENT"
                  ? "Manage your SIWES placement application."
                  : role === "COORDINATOR"
                    ? "Manage your department's SIWES placement activities."
                    : "Manage departments and coordinator access."}
              </p>
            </div>

            {role === "COORDINATOR" && page === "Organizations" && (
              <button className="primary-btn" onClick={() => setShowOrgForm(true)}>
                <Plus size={17} /> Add organization
              </button>
            )}

            {role === "STUDENT" && page === "Recommended Organizations" && (
              <button
                className="primary-btn"
                onClick={() => { setSelectedOrg(null); setShowApply(true); }}
              >
                <Plus size={17} /> Self-found organization
              </button>
            )}
          </div>

          {error && <div className="error-message">{error}</div>}

          {loading && <p className="muted">Loading...</p>}

          {/* DASHBOARD */}
          {page === "Dashboard" && (
            <>
              {role === "ADMIN" && (
                <section className="panel admin-profile-panel">
                  <div className="panel-heading">
                    <div>
                      <h3>Administrator profile</h3>
                      <p className="muted">Your SIWESMate administrator identification details.</p>
                    </div>
                  </div>
                  <div className="admin-profile-grid">
                    <div><small>Full name</small><strong>{user.fullName || "—"}</strong></div>
                    <div><small>Department</small><strong>{user.department?.name || "—"}</strong></div>
                    <div><small>Email address</small><strong>{user.email || "—"}</strong></div>
                    <div><small>Internal Staff ID</small><strong>{user.staffNumber || "Not assigned"}</strong></div>
                  </div>
                </section>
              )}
              <div className="stats-grid">
                {(role === "STUDENT"
                  ? [
                    ["Recommended places", organizations.length, Building2],
                    ["My applications", applications.length, FileText],
                    ["Pending review", pendingApplications.length, Clock],
                  ]
                  : role === "COORDINATOR"
                    ? [
                      ["Organizations", organizations.length, Building2],
                      ["Applications", applications.length, FileText],
                      ["Awaiting review", pendingApplications.length, Clock],
                    ]
                    : [
                      ["Departments", departments.length, Building2],
                      ["Pending coordinators", pendingCoordinators, Users],
                      ["Total departments", departments.length, Building2],
                    ]
                ).map(([label, value, Icon]) => (
                  <div className="stat-card" key={label}>
                    <div className="stat-icon"><Icon size={20} /></div>
                    <p>{label}</p>
                    <h2>{value}</h2>
                  </div>
                ))}
              </div>

              <section className="panel">
                <div className="panel-heading">
                  <div>
                    <h3>{role === "ADMIN" ? "Coordinator account requests" : "Recent applications"}</h3>
                    <p className="muted">A quick overview of recent activity.</p>
                  </div>
                </div>

                {role === "ADMIN" ? (
                  coordinators.slice(0, 5).map(c => (
                    <div className="simple-row" key={c.id}>
                      <div>
                        <strong>{c.fullName}</strong>
                        <small>{c.department?.name}</small>
                      </div>
                      <Status value="PENDING" />
                    </div>
                  ))
                ) : (
                  applications.slice(0, 5).map(a => (
                    <div className="simple-row" key={a.id}>
                      <div>
                        <strong>{a.organizationName}</strong>
                        <small>
                          {a.student?.fullName || "You"} · {new Date(a.createdAt).toLocaleDateString()}
                        </small>
                      </div>
                      <Status value={a.status} />
                    </div>
                  ))
                )}

                {role === "ADMIN" && coordinators.length === 0 && (
                  <p className="empty">No pending coordinator registrations.</p>
                )}
                {role !== "ADMIN" && applications.length === 0 && (
                  <p className="empty">No applications yet.</p>
                )}
              </section>
            </>
          )}

          {/* STUDENT ORGANIZATIONS */}
          {page === "Recommended Organizations" && role === "STUDENT" && (
            <section>
              <div className="search-box">
                <Search size={18} />
                <input
                  value={search}
                  onChange={e => setSearch(e.target.value)}
                  placeholder="Search organizations, specialties or locations..."
                />
              </div>

              <div className="org-grid">
                {filteredOrganizations.map(org => (
                  <div className="org-card" key={org.id}>
                    <div className="org-card-icon"><BriefcaseBusiness size={22} /></div>
                    <h3>{org.name}</h3>
                    <p>{org.specialty}</p>
                    <div className="org-meta"><MapPin size={15} /> {org.address}</div>
                    <p className="muted">{org.phone}</p>
                    <button
                      className="primary-btn full"
                      onClick={() => { setSelectedOrg(org); setShowApply(true); }}
                    >
                      Apply to this organization <ArrowRight size={16} />
                    </button>
                  </div>
                ))}
              </div>

              {filteredOrganizations.length === 0 && (
                <div className="panel empty">
                  No recommended organizations found for your department.
                </div>
              )}
            </section>
          )}

          {/* STUDENT APPLICATIONS */}
          {page === "My Applications" && role === "STUDENT" && (
            <ApplicationsTable
              applications={applications}
              onViewLetter={openLetter}
            />
          )}

          {/* COORDINATOR ORGANIZATIONS */}
          {page === "Organizations" && role === "COORDINATOR" && (
            <div className="panel">
              <div className="panel-heading">
                <div>
                  <h3>Recommended organizations</h3>
                  <p className="muted">Organizations available to students in your department.</p>
                </div>
              </div>

              <div className="table-wrap">
                <table>
                  <thead>
                    <tr>
                      <th>Organization</th>
                      <th>Specialty</th>
                      <th>Address</th>
                      <th>Contact</th>
                      <th>Action</th>
                    </tr>
                  </thead>
                  <tbody>
                    {organizations.map(org => (
                      <tr key={org.id}>
                        <td><strong>{org.name}</strong></td>
                        <td>{org.specialty}</td>
                        <td>{org.address}</td>
                        <td>{org.phone}</td>
                        <td>
                          <button className="reject-btn" onClick={() => deleteOrganization(org.id)}>
                            <Trash2 size={15} /> Delete
                          </button>
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>

              {organizations.length === 0 && <p className="empty">No organizations added yet.</p>}
            </div>
          )}

          {/* COORDINATOR APPLICATIONS */}
          {page === "Applications" && role === "COORDINATOR" && (
            <ApplicationsTable
              applications={applications}
              review
              onDecision={updateApplication}
              onViewLetter={openLetter}
            />
          )}

          {/* ADMIN DEPARTMENTS */}
          {page === "Departments" && role === "ADMIN" && (
            <div className="panel">
              <div className="panel-heading">
                <div>
                  <h3>Department management</h3>
                  <p className="muted">Add and manage departments in the institution.</p>
                </div>
              </div>

              <form className="inline-form" onSubmit={addDepartment}>
                <input name="department" required placeholder="Enter department name" />
                <input name="code" placeholder="Department code (optional)" />
                <button className="primary-btn"><Plus size={17} /> Add department</button>
              </form>

              {departments.map(d => (
                <div className="simple-row" key={d.id}>
                  <div>
                    <strong>{d.name}</strong>
                    <small>{d.code || "No department code"}</small>
                  </div>
                  <span className="status approved">Active</span>
                </div>
              ))}
            </div>
          )}

          {/* ADMIN COORDINATOR APPROVALS */}
          {page === "Coordinator Accounts" && role === "ADMIN" && (
            <div className="panel">
              <div className="panel-heading">
                <div>
                  <h3>Coordinator registrations</h3>
                  <p className="muted">Approve or reject department coordinator account requests.</p>
                </div>
              </div>

              <div className="table-wrap">
                <table>
                  <thead>
                    <tr>
                      <th>Coordinator</th>
                      <th>Department</th>
                      <th>Email</th>
                      <th>Action</th>
                    </tr>
                  </thead>
                  <tbody>
                    {coordinators.map(c => (
                      <tr key={c.id}>
                        <td>{c.fullName}</td>
                        <td>{c.department?.name}</td>
                        <td>{c.email}</td>
                        <td>
                          <div className="action-group">
                            <button className="approve-btn" onClick={() => approveCoordinator(c.id, "APPROVED")}>
                              <CheckCircle size={15} /> Approve
                            </button>
                            <button className="reject-btn" onClick={() => approveCoordinator(c.id, "REJECTED")}>
                              <XCircle size={15} /> Reject
                            </button>
                          </div>
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>

              {coordinators.length === 0 && (
                <p className="empty">No pending coordinator registrations.</p>
              )}
            </div>
          )}
        </div>
      </main>

      {/* STUDENT APPLICATION MODAL */}
      {showApply && (
        <div className="modal-backdrop">
          <div className="modal">
            <button className="modal-close" onClick={() => setShowApply(false)}>×</button>
            <h2>SIWES placement application</h2>
            <p className="muted">
              {selectedOrg
                ? `Applying to ${selectedOrg.name}`
                : "Submit details for the organization you found."}
            </p>

            <form onSubmit={submitApplication}>
              {selectedOrg ? (
                <div className="selected-org">
                  <strong>{selectedOrg.name}</strong>
                  <small>{selectedOrg.specialty} · {selectedOrg.address}</small>
                </div>
              ) : (
                <>
                  <label>Organization name</label>
                  <input name="organizationName" required placeholder="Organization name" />

                  <label>Specialty / Area of work</label>
                  <input name="specialty" required placeholder="e.g. Software Development" />

                  <label>Organization address</label>
                  <input name="address" required placeholder="Full address or location" />

                  <label>Contact phone</label>
                  <input name="contactPhone" required placeholder="Organization phone number" />

                  <label>Contact email (optional)</label>
                  <input name="contactEmail" type="email" placeholder="Organization email" />
                </>
              )}

              <label>Acceptance letter (required)</label>
              <div className="upload-field">
                <Upload size={19} />
                <input
                  type="file"
                  name="acceptanceLetter"
                  accept=".pdf,.jpg,.jpeg,.png"
                  required
                />
              </div>
              <p className="field-note">Accepted formats: PDF, JPG or PNG. Maximum size: 5MB.</p>

              <button className="primary-btn full" disabled={loading}>
                {loading ? "Submitting..." : "Submit application"}
                <ArrowRight size={16} />
              </button>
            </form>
          </div>
        </div>
      )}

      {/* COORDINATOR ORGANIZATION MODAL */}
      {showOrgForm && (
        <div className="modal-backdrop">
          <div className="modal">
            <button className="modal-close" onClick={() => setShowOrgForm(false)}>×</button>
            <h2>Add recommended organization</h2>
            <p className="muted">Add a placement opportunity for your department's students.</p>

            <form onSubmit={addOrganization}>
              <label>Organization name</label>
              <input name="name" required placeholder="Organization name" />

              <label>Specialty</label>
              <input name="specialty" required placeholder="e.g. Networking" />

              <label>Address / Location</label>
              <input name="address" required placeholder="City or full address" />

              <label>Contact phone</label>
              <input name="phone" required placeholder="Phone number" />

              <label>Contact email (optional)</label>
              <input name="email" type="email" placeholder="Email address" />

              <button className="primary-btn full" disabled={loading}>
                {loading ? "Saving..." : "Save organization"}
              </button>
            </form>
          </div>
        </div>
      )}

      {message && (
        <div className="toast"><CheckCircle size={18} /> {message}</div>
      )}
    </div>
  );
}

function Status({ value }) {
  const label = value === "APPROVED"
    ? "Approved"
    : value === "REJECTED"
      ? "Rejected"
      : "Pending";

  return <span className={`status ${value.toLowerCase()}`}>{label}</span>;
}

function ApplicationsTable({
  applications,
  review = false,
  onDecision,
  onViewLetter,
}) {
  return (
    <div className="panel">
      <div className="panel-heading">
        <div>
          <h3>{review ? "Student applications" : "Your applications"}</h3>
          <p className="muted">
            {review
              ? "Review placement requests and acceptance letters."
              : "Track the status of your placement requests."}
          </p>
        </div>
      </div>

      <div className="table-wrap">
        <table>
          <thead>
            <tr>
              <th>Organization</th>
              {review && <th>Student name</th>}
              {review && <th>Matric number</th>}
              {review && <th>Department</th>}
              {review && <th>Phone number</th>}
              <th>Type</th>
              <th>Date</th>
              <th>Status</th>
              <th>Acceptance letter</th>
              {review && <th>Decision</th>}
            </tr>
          </thead>
          <tbody>
            {applications.map(app => (
              <tr key={app.id}>
                <td>
                  <strong>{app.organizationName}</strong>
                  {app.reviewReason && (
                    <small className="table-sub">Reason: {app.reviewReason}</small>
                  )}
                </td>

                {review && (
                  <>
                    <td>{app.student?.fullName || "—"}</td>
                    <td>{app.student?.matricNumber || "—"}</td>
                    <td>{app.student?.department?.name || "—"}</td>
                    <td>{app.student?.phone || "—"}</td>
                  </>
                )}

                <td>{app.organizationType === "SELF_FOUND" ? "Self-found" : "Recommended"}</td>
                <td>{new Date(app.createdAt).toLocaleDateString()}</td>
                <td><Status value={app.status} /></td>

                <td>
                  <button className="small-btn" onClick={() => onViewLetter(app.id)}>
                    <Eye size={15} /> View
                  </button>
                </td>

                {review && (
                  <td>
                    {app.status === "PENDING" ? (
                      <div className="action-group">
                        <button className="approve-btn" onClick={() => onDecision(app.id, "APPROVED")}>
                          <CheckCircle size={15} /> Approve
                        </button>
                        <button className="reject-btn" onClick={() => onDecision(app.id, "REJECTED")}>
                          <XCircle size={15} /> Reject
                        </button>
                      </div>
                    ) : "—"}
                  </td>
                )}
              </tr>
            ))}

            {applications.length === 0 && (
              <tr>
                <td colSpan={review ? 10 : 5} className="empty">
                  No applications found.
                </td>
              </tr>
            )}
          </tbody>
        </table>
      </div>
    </div>
  );
}

export default App;

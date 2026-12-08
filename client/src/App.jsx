
import { useState } from "react";
import {
  LayoutDashboard, Building2, FileText, Users, LogOut, Plus,
  Search, CheckCircle, XCircle, Clock, MapPin, Bell,
  BriefcaseBusiness, Upload, ArrowRight
} from "lucide-react";
import "./App.css";

const initialOrganizations = [
  { id: 1, name: "Tech Solutions Nigeria", specialty: "Software Development", location: "Kaduna", phone: "08012345678" },
  { id: 2, name: "Digital Innovation Hub", specialty: "Networking and IT Support", location: "Abuja", phone: "08023456789" },
  { id: 3, name: "Innova Systems Ltd", specialty: "Web and Mobile Development", location: "Lagos", phone: "08034567890" },
];

const initialApplications = [
  { id: 1, student: "Aisha Mohammed", matric: "INF/2023/001", organization: "Tech Solutions Nigeria", type: "Recommended", status: "Pending", date: "08 Dec 2026" },
  { id: 2, student: "Musa Ibrahim", matric: "INF/2023/002", organization: "Digital Innovation Hub", type: "Recommended", status: "Pending", date: "08 Dec 2026" },
];

function App() {
  const [role, setRole] = useState("");
  const [page, setPage] = useState("Dashboard");
  const [showRegister, setShowRegister] = useState(false);
  const [showApply, setShowApply] = useState(false);
  const [showOrgForm, setShowOrgForm] = useState(false);
  const [selectedOrg, setSelectedOrg] = useState(null);
  const [search, setSearch] = useState("");
  const [organizations, setOrganizations] = useState(initialOrganizations);
  const [applications, setApplications] = useState(initialApplications);
  const [coordinators, setCoordinators] = useState([
    { id: 1, name: "John Samuel", department: "Computer Science", status: "Pending" },
    { id: 2, name: "Mary Daniel", department: "Information Technology", status: "Pending" },
  ]);
  const [departments, setDepartments] = useState([
    "Computer Science", "Information Technology",
    "Cyber Security", "Software Engineering"
  ]);
  const [message, setMessage] = useState("");

  const notify = (text) => {
    setMessage(text);
    setTimeout(() => setMessage(""), 3000);
  };

  const login = (chosenRole) => {
    setRole(chosenRole);
    setPage("Dashboard");
    setShowRegister(false);
  };

  const logout = () => {
    setRole("");
    setPage("Dashboard");
    setShowRegister(false);
  };

  const submitApplication = (e) => {
    e.preventDefault();
    const form = new FormData(e.target);
    const organization = selectedOrg?.name || form.get("organization");

    const newApplication = {
      id: Date.now(),
      student: "Demo Student",
      matric: form.get("matric"),
      organization,
      type: selectedOrg ? "Recommended" : "Self-found",
      status: "Pending",
      date: new Date().toLocaleDateString("en-GB"),
    };

    setApplications([newApplication, ...applications]);
    setShowApply(false);
    setSelectedOrg(null);
    notify("Your application has been submitted successfully.");
  };

  const addOrganization = (e) => {
    e.preventDefault();
    const form = new FormData(e.target);

    setOrganizations([...organizations, {
      id: Date.now(),
      name: form.get("name"),
      specialty: form.get("specialty"),
      location: form.get("location"),
      phone: form.get("phone"),
    }]);

    setShowOrgForm(false);
    notify("Recommended organization added.");
  };

  const updateApplication = (id, status) => {
    setApplications(applications.map(app =>
      app.id === id ? { ...app, status } : app
    ));
    notify(`Application ${status.toLowerCase()}.`);
  };

  const approveCoordinator = (id) => {
    setCoordinators(coordinators.map(c =>
      c.id === id ? { ...c, status: "Approved" } : c
    ));
    notify("Coordinator approved.");
  };

  const addDepartment = (e) => {
    e.preventDefault();
    const name = new FormData(e.target).get("department");

    if (name && !departments.includes(name)) {
      setDepartments([...departments, name]);
    }

    e.target.reset();
    notify("Department added.");
  };

  const navItems = role === "Student"
    ? ["Dashboard", "Recommended Organizations", "My Applications"]
    : role === "Coordinator"
    ? ["Dashboard", "Organizations", "Applications"]
    : ["Dashboard", "Departments", "Coordinator Accounts"];

  const filteredOrganizations = organizations.filter(org =>
    `${org.name} ${org.specialty} ${org.location}`
      .toLowerCase().includes(search.toLowerCase())
  );

  if (!role) {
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

          {showRegister && (
            <>
              <label>Full name</label>
              <input placeholder="Enter your full name" />

              <label>Email address</label>
              <input type="email" placeholder="you@example.com" />

              <label>Matric number / Staff ID</label>
              <input placeholder="Enter your ID" />

              <label>Department</label>
              <select defaultValue="">
                <option value="" disabled>Select department</option>
                {departments.map(d => <option key={d}>{d}</option>)}
              </select>
            </>
          )}

          {!showRegister && (
            <>
              <label>Email address</label>
              <input type="email" placeholder="Enter your email" />
            </>
          )}

          <label>Password</label>
          <input type="password" placeholder="Enter your password" />

          <label>Sign in as</label>
          <select id="roleSelect" defaultValue="Student">
            <option>Student</option>
            <option>Coordinator</option>
            <option>Admin</option>
          </select>

          <button
            className="primary-btn full"
            onClick={() => login(document.getElementById("roleSelect").value)}
          >
            {showRegister ? "Create account" : "Sign in"}
            <ArrowRight size={17} />
          </button>

          <p className="auth-switch">
            {showRegister ? "Already have an account?" : "Don't have an account?"}
            <button onClick={() => setShowRegister(!showRegister)}>
              {showRegister ? "Sign in" : "Register"}
            </button>
          </p>

          <p className="demo-note">
            Frontend demo: select a role and sign in to preview each portal.
          </p>
        </div>
      </div>
    );
  }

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
          <div className="avatar">
            {role === "Admin" ? "A" : role === "Coordinator" ? "C" : "S"}
          </div>
          <div>
            <strong>
              {role === "Admin" ? "System Admin" :
                role === "Coordinator" ? "Department Coordinator" : "Demo Student"}
            </strong>
            <small>{role}</small>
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
            <button className="icon-btn"><Bell size={19} /></button>
            <span className="top-role">{role}</span>
          </div>
        </header>

        <div className="content">
          <div className="welcome-row">
            <div>
              <p className="eyebrow">{role.toUpperCase()} PORTAL</p>
              <h1>{page === "Dashboard" ? "Dashboard overview" : page}</h1>
              <p className="muted">
                {role === "Student"
                  ? "Manage your SIWES placement application."
                  : role === "Coordinator"
                  ? "Manage your department's SIWES placement activities."
                  : "Manage departments and coordinator access."}
              </p>
            </div>

            {role === "Coordinator" && page === "Organizations" && (
              <button className="primary-btn" onClick={() => setShowOrgForm(true)}>
                <Plus size={17} /> Add organization
              </button>
            )}

            {role === "Student" && page === "Recommended Organizations" && (
              <button
                className="primary-btn"
                onClick={() => { setSelectedOrg(null); setShowApply(true); }}
              >
                <Plus size={17} /> Self-found organization
              </button>
            )}
          </div>

          {page === "Dashboard" && (
            <>
              <div className="stats-grid">
                {(role === "Student"
                  ? [
                    ["Recommended places", organizations.length, Building2],
                    ["My applications", applications.length, FileText],
                    ["Pending review", applications.filter(a => a.status === "Pending").length, Clock]
                  ]
                  : role === "Coordinator"
                  ? [
                    ["Organizations", organizations.length, Building2],
                    ["Applications", applications.length, FileText],
                    ["Awaiting review", applications.filter(a => a.status === "Pending").length, Clock]
                  ]
                  : [
                    ["Departments", departments.length, Building2],
                    ["Coordinators", coordinators.length, Users],
                    ["Pending approvals", coordinators.filter(c => c.status === "Pending").length, Clock]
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
                    <h3>{role === "Admin" ? "Coordinator account requests" : "Recent applications"}</h3>
                    <p className="muted">A quick overview of recent activity.</p>
                  </div>
                </div>

                {role === "Admin"
                  ? coordinators.slice(0, 4).map(c => (
                    <div className="simple-row" key={c.id}>
                      <div><strong>{c.name}</strong><small>{c.department}</small></div>
                      <Status value={c.status} />
                    </div>
                  ))
                  : applications.slice(0, 4).map(a => (
                    <div className="simple-row" key={a.id}>
                      <div><strong>{a.organization}</strong><small>{a.student} · {a.date}</small></div>
                      <Status value={a.status} />
                    </div>
                  ))}
              </section>
            </>
          )}

          {page === "Recommended Organizations" && role === "Student" && (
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
                    <div className="org-meta"><MapPin size={15} /> {org.location}</div>
                    <button
                      className="primary-btn full"
                      onClick={() => { setSelectedOrg(org); setShowApply(true); }}
                    >
                      Apply to this organization <ArrowRight size={16} />
                    </button>
                  </div>
                ))}
              </div>
            </section>
          )}

          {page === "My Applications" && role === "Student" && (
            <ApplicationsTable applications={applications} />
          )}

          {page === "Organizations" && role === "Coordinator" && (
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
                    <tr><th>Organization</th><th>Specialty</th><th>Location</th><th>Contact</th></tr>
                  </thead>
                  <tbody>
                    {organizations.map(org => (
                      <tr key={org.id}>
                        <td><strong>{org.name}</strong></td>
                        <td>{org.specialty}</td>
                        <td>{org.location}</td>
                        <td>{org.phone}</td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            </div>
          )}

          {page === "Applications" && role === "Coordinator" && (
            <ApplicationsTable applications={applications} review onDecision={updateApplication} />
          )}

          {page === "Departments" && role === "Admin" && (
            <div className="panel">
              <div className="panel-heading">
                <div>
                  <h3>Department management</h3>
                  <p className="muted">Add and manage departments in the institution.</p>
                </div>
              </div>

              <form className="inline-form" onSubmit={addDepartment}>
                <input name="department" required placeholder="Enter new department name" />
                <button className="primary-btn"><Plus size={17} /> Add department</button>
              </form>

              {departments.map(d => (
                <div className="simple-row" key={d}>
                  <strong>{d}</strong>
                  <span className="status approved">Active</span>
                </div>
              ))}
            </div>
          )}

          {page === "Coordinator Accounts" && role === "Admin" && (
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
                    <tr><th>Coordinator</th><th>Department</th><th>Status</th><th>Action</th></tr>
                  </thead>
                  <tbody>
                    {coordinators.map(c => (
                      <tr key={c.id}>
                        <td>{c.name}</td>
                        <td>{c.department}</td>
                        <td><Status value={c.status} /></td>
                        <td>
                          {c.status === "Pending" && (
                            <button className="small-btn" onClick={() => approveCoordinator(c.id)}>
                              Approve
                            </button>
                          )}
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            </div>
          )}
        </div>
      </main>

      {showApply && (
        <div className="modal-backdrop">
          <div className="modal">
            <button className="modal-close" onClick={() => setShowApply(false)}>×</button>
            <h2>SIWES placement application</h2>
            <p className="muted">
              {selectedOrg ? `Applying to ${selectedOrg.name}` : "Submit details for the organization you found."}
            </p>

            <form onSubmit={submitApplication}>
              <label>Matric number</label>
              <input name="matric" required placeholder="Enter your matric number" />

              {selectedOrg ? (
                <div className="selected-org">
                  <strong>{selectedOrg.name}</strong>
                  <small>{selectedOrg.specialty} · {selectedOrg.location}</small>
                </div>
              ) : (
                <>
                  <label>Organization name</label>
                  <input name="organization" required placeholder="Organization name" />
                  <label>Specialty / Area of work</label>
                  <input name="specialty" required placeholder="e.g. Software Development" />
                  <label>Organization address</label>
                  <input name="address" required placeholder="Full address or location" />
                  <label>Contact phone</label>
                  <input name="phone" required placeholder="Organization phone number" />
                </>
              )}

              <label>Acceptance letter (required)</label>
              <div className="upload-field">
                <Upload size={19} />
                <input type="file" name="letter" accept=".pdf,.jpg,.jpeg,.png" required />
              </div>
              <p className="field-note">Accepted formats: PDF, JPG or PNG.</p>
              <button className="primary-btn full">
                Submit application <ArrowRight size={16} />
              </button>
            </form>
          </div>
        </div>
      )}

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
              <label>Location</label>
              <input name="location" required placeholder="City or address" />
              <label>Contact phone</label>
              <input name="phone" required placeholder="Phone number" />
              <button className="primary-btn full">Save organization</button>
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
  return <span className={`status ${value.toLowerCase()}`}>{value}</span>;
}

function ApplicationsTable({ applications, review = false, onDecision }) {
  return (
    <div className="panel">
      <div className="panel-heading">
        <div>
          <h3>{review ? "Student applications" : "Your applications"}</h3>
          <p className="muted">
            {review
              ? "Review submitted placement requests and acceptance letters."
              : "Track the status of your placement requests."}
          </p>
        </div>
      </div>

      <div className="table-wrap">
        <table>
          <thead>
            <tr>
              <th>Organization</th><th>Student / Matric</th><th>Type</th>
              <th>Date</th><th>Status</th>
              {review && <th>Decision</th>}
            </tr>
          </thead>
          <tbody>
            {applications.map(app => (
              <tr key={app.id}>
                <td><strong>{app.organization}</strong></td>
                <td>{app.student}<small className="table-sub">{app.matric}</small></td>
                <td>{app.type}</td>
                <td>{app.date}</td>
                <td><Status value={app.status} /></td>
                {review && (
                  <td>
                    {app.status === "Pending" ? (
                      <div className="action-group">
                        <button className="approve-btn" onClick={() => onDecision(app.id, "Approved")}>
                          <CheckCircle size={15} /> Approve
                        </button>
                        <button className="reject-btn" onClick={() => onDecision(app.id, "Rejected")}>
                          <XCircle size={15} /> Reject
                        </button>
                      </div>
                    ) : "—"}
                  </td>
                )}
              </tr>
            ))}
            {applications.length === 0 && (
              <tr><td colSpan="6" className="empty">No applications found.</td></tr>
            )}
          </tbody>
        </table>
      </div>
    </div>
  );
}

export default App;

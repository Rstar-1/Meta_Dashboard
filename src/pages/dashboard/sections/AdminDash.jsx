import React from "react";
import { useNavigate } from "react-router-dom";
import Container from "../../../components/common/Container";
import Icon from "../../../components/common/Icon";
import { useGetAccountCompaniesQuery, useGetAccountInvoicesQuery, useGetAccountTransactionsQuery } from "../../../api/endpoints/accountApi";
import { useGetBlogsQuery } from "../../../api/endpoints/blogApi";
import { useGetCompaniesQuery, useGetEmployeesQuery } from "../../../api/endpoints/hrApi";
import { useGetLeadsQuery } from "../../../api/endpoints/leadApi";
import { useGetLocationsQuery } from "../../../api/endpoints/locationApi";
import { useGetNotificationsQuery } from "../../../api/endpoints/notificationApi";
import { useGetProductsQuery } from "../../../api/endpoints/productApi";
import { useGetProjectsQuery } from "../../../api/endpoints/projectApi";
import { useGetSchedulesQuery } from "../../../api/endpoints/schedulerApi";
import { useGetUsersQuery } from "../../../api/endpoints/userApi";
import { computeCompanyMetrics, formatRs } from "../../../feature/accountSlice";
import { extractRows } from "../../../feature/useCatalogSection";
import { showToast, useCurrentUser } from "../../../utils";

const getRows = (res) => {
  const rows = extractRows(res)?.rows;
  return Array.isArray(rows) ? rows : [];
};

const MAX_CHARS = 3000;

const HERO_CHIPS = [
  { id: "summary", label: "Workspace Summary", icon: "Globe", color: "#7c3aed", bg: "#f3e8ff", prompt: "Show full workspace summary" },
  { id: "accountant", label: "Accountant Books", icon: "Payment", color: "#0891b2", bg: "#cffafe", prompt: "Show accountant income, expense & invoices" },
  { id: "scheduler", label: "Scheduler Tasks", icon: "Calendar", color: "#db2777", bg: "#fce7f3", prompt: "Show upcoming scheduler tasks" },
  { id: "hr", label: "HR & Candidates", icon: "Users", color: "#e11d48", bg: "#ffe4e6", prompt: "Show HR companies and recruitment pipeline" },
  { id: "users-leads", label: "Users & Leads", icon: "Mail", color: "#4f46e5", bg: "#e0e7ff", prompt: "Show users breakdown and leads status" },
];

const EXTRA_PROMPTS = [
  { category: "Ecommerce", prompt: "Show ecommerce products & blogs count", route: "/management/vendor" },
  { category: "Location", prompt: "List active locations & map pins", route: "/location" },
  { category: "Builder", prompt: "Check builder projects & integrations", route: "/management/builder" },
  { category: "Notifications", prompt: "Show unread notifications", route: "/dashboard" },
  { category: "Accountant", prompt: "List unpaid invoices and net profit", route: "/management/accountant" },
  { category: "HR", prompt: "Show offer letters & hired candidates", route: "/management/hr" },
];

const buildReply = (text, data) => {
  const q = String(text || "").toLowerCase();
  const {
    users, leads, products, blogs, schedules, locations,
    hrCompanies, hrEmployees, accCompanies, accTxns, accInvoices, projects, notifications,
  } = data;

  const accMetrics = computeCompanyMetrics(accTxns, accInvoices);
  const unreadNotifs = notifications.filter((n) => !n.isRead && !n.read).length;
  const openSchedules = schedules.filter((s) => !s.isDeleted).length;
  const hiredCount = hrEmployees.filter((e) => e.stage === "Hired").length;
  const unpaidInvoices = accInvoices.filter((i) => i.status === "Unpaid").length;

  if (/account|invoice|transaction|profit|expense|income|receivable/.test(q)) {
    return {
      title: "Accountant & Financial Summary",
      text: `Tracking ${accCompanies.length} companies with ${accTxns.length} transactions and ${accInvoices.length} invoices (${unpaidInvoices} unpaid).`,
      stats: [
        { label: "Total Income", value: formatRs(accMetrics.totalIncome), tone: "#16a34a" },
        { label: "Total Expense", value: formatRs(accMetrics.totalExpense), tone: "#dc2626" },
        { label: "Net Profit", value: formatRs(accMetrics.netProfit), tone: "#0f172a" },
        { label: "Receivable", value: formatRs(accMetrics.receivable), tone: "#0891b2" },
      ],
      actions: [{ label: "Open Accountant", path: "/management/accountant" }],
    };
  }

  if (/schedule|task|calendar|meeting|upcoming/.test(q)) {
    const preview = schedules.slice(0, 4).map((s) => `${s.title || s.name || "Task"} (${s.date || s.scheduledAt || "Scheduled"})`);
    return {
      title: "Scheduler Overview",
      text: openSchedules ? `Found ${openSchedules} scheduled tasks. Latest: ${preview.join(" · ")}` : "No scheduled tasks found yet.",
      stats: [
        { label: "Total Tasks", value: openSchedules, tone: "#db2777" },
        { label: "Active", value: schedules.filter((s) => s.isActive !== false).length, tone: "#16a34a" },
      ],
      actions: [{ label: "Open Scheduler", path: "/scheduler" }],
    };
  }

  if (/hr|candidate|offer|hired|recruit/.test(q)) {
    return {
      title: "HR & Recruitment Pipeline",
      text: `Managing ${hrCompanies.length} companies and ${hrEmployees.length} candidates (${hiredCount} hired).`,
      stats: [
        { label: "Companies", value: hrCompanies.length, tone: "#4f46e5" },
        { label: "Candidates", value: hrEmployees.length, tone: "#0891b2" },
        { label: "Hired", value: hiredCount, tone: "#16a34a" },
      ],
      actions: [{ label: "Open HR", path: "/management/hr" }],
    };
  }

  if (/user|lead|order|enquiry|customer|vendor|role/.test(q)) {
    return {
      title: "Users & Leads Overview",
      text: `Workspace has ${users.length} active users and ${leads.length} leads across enquiry, orders, and manual channels.`,
      stats: [
        { label: "Active Users", value: users.length, tone: "#4f46e5" },
        { label: "Total Leads", value: leads.length, tone: "#e11d48" },
        { label: "Vendors", value: users.filter((u) => String(u.role || "").toLowerCase() === "vendor").length, tone: "#0891b2" },
      ],
      actions: [
        { label: "Manage Users", path: "/settings/users" },
        { label: "Manage Leads", path: "/management/vendor" },
      ],
    };
  }

  if (/product|blog|ecom|catalog|commerce/.test(q)) {
    return {
      title: "Ecommerce & Manager Catalog",
      text: `Catalog currently contains ${products.length} products and ${blogs.length} blog posts.`,
      stats: [
        { label: "Products", value: products.length, tone: "#0f172a" },
        { label: "Blogs", value: blogs.length, tone: "#4f46e5" },
        { label: "Leads", value: leads.length, tone: "#16a34a" },
      ],
      actions: [
        { label: "Open Vendor", path: "/management/vendor" },
        { label: "Open Manager", path: "/management/manager" },
      ],
    };
  }

  if (/location|map|pin|address/.test(q)) {
    return {
      title: "Location & Map Pins",
      text: `${locations.length} active locations configured on the interactive map.`,
      stats: [
        { label: "Locations", value: locations.length, tone: "#0891b2" },
        { label: "Active Pins", value: locations.filter((l) => l.isActive !== false).length, tone: "#16a34a" },
      ],
      actions: [{ label: "Open Locations", path: "/location" }],
    };
  }

  if (/builder|project|github|hostinger|clarity/.test(q)) {
    return {
      title: "Builder & Project Workspaces",
      text: `${projects.length} project workspaces configured for GitHub, Hostinger, and Clarity integrations.`,
      stats: [
        { label: "Projects", value: projects.length, tone: "#4f46e5" },
        { label: "Active", value: projects.filter((p) => p.isActive !== false).length, tone: "#16a34a" },
      ],
      actions: [
        { label: "Open Builder", path: "/management/builder" },
        { label: "Open Projects", path: "/management/projects" },
      ],
    };
  }

  if (/notif|alert|unread/.test(q)) {
    return {
      title: "Notifications Center",
      text: `You have ${unreadNotifs} unread notifications out of ${notifications.length} recent alerts.`,
      stats: [
        { label: "Unread", value: unreadNotifs, tone: unreadNotifs > 0 ? "#dc2626" : "#16a34a" },
        { label: "Recent Total", value: notifications.length, tone: "#0f172a" },
      ],
      actions: [{ label: "Manage Users", path: "/settings/users" }],
    };
  }

  return {
    title: "Admin Workspace Summary",
    text: "Live snapshot across all modules — ask about Accountant, Scheduler, HR, Users, Leads, Ecommerce, Locations, Builder, or Notifications.",
    stats: [
      { label: "Users", value: users.length, tone: "#4f46e5" },
      { label: "Products", value: products.length, tone: "#0f172a" },
      { label: "Schedules", value: openSchedules, tone: "#db2777" },
      { label: "Locations", value: locations.length, tone: "#0891b2" },
      { label: "HR Candidates", value: hrEmployees.length, tone: "#e11d48" },
      { label: "Net Profit", value: formatRs(accMetrics.netProfit), tone: "#16a34a" },
      { label: "Projects", value: projects.length, tone: "#7c3aed" },
      { label: "Unread Alerts", value: unreadNotifs, tone: "#d97706" },
    ],
    actions: [
      { label: "Accountant", path: "/management/accountant" },
      { label: "Scheduler", path: "/scheduler" },
      { label: "Builder", path: "/management/builder" },
      { label: "HR", path: "/management/hr" },
    ],
  };
};

const AdminDash = () => {
  const navigate = useNavigate();
  const { user } = useCurrentUser();
  const firstName = React.useMemo(() => {
    const full = String(user?.fullname || user?.name || user?.username || "Admin").trim();
    return full.split(/\s+/)[0] || "Admin";
  }, [user]);

  const { data: usersRes } = useGetUsersQuery({ limit: "all" });
  const { data: leadsRes } = useGetLeadsQuery({ limit: "all" });
  const { data: productsRes } = useGetProductsQuery({ limit: "all" });
  const { data: blogsRes } = useGetBlogsQuery({ limit: "all" });
  const { data: schedulesRes } = useGetSchedulesQuery({ limit: "all" });
  const { data: locationsRes } = useGetLocationsQuery({ limit: "all" });
  const { data: hrCompaniesRes } = useGetCompaniesQuery({ limit: "all" });
  const { data: hrEmployeesRes } = useGetEmployeesQuery({ limit: "all" });
  const { data: accCompaniesRes } = useGetAccountCompaniesQuery({ limit: "all" });
  const { data: accTxnsRes } = useGetAccountTransactionsQuery({ limit: "all" });
  const { data: accInvsRes } = useGetAccountInvoicesQuery({ limit: "all" });
  const { data: projectsRes } = useGetProjectsQuery({ limit: "all" });
  const { data: notifsRes } = useGetNotificationsQuery({ limit: 20 });

  const liveData = React.useMemo(() => ({
    users: getRows(usersRes).filter((u) => !u.isDeleted),
    leads: getRows(leadsRes).filter((l) => !l.isDeleted),
    products: getRows(productsRes).filter((p) => !p.isDeleted),
    blogs: getRows(blogsRes).filter((b) => !b.isDeleted),
    schedules: getRows(schedulesRes).filter((s) => !s.isDeleted),
    locations: getRows(locationsRes).filter((l) => !l.isDeleted),
    hrCompanies: getRows(hrCompaniesRes).filter((c) => !c.isDeleted),
    hrEmployees: getRows(hrEmployeesRes).filter((e) => !e.isDeleted),
    accCompanies: getRows(accCompaniesRes).filter((c) => !c.isDeleted),
    accTxns: getRows(accTxnsRes).filter((t) => !t.isDeleted),
    accInvoices: getRows(accInvsRes).filter((i) => !i.isDeleted),
    projects: getRows(projectsRes).filter((p) => !p.isDeleted),
    notifications: getRows(notifsRes),
  }), [usersRes, leadsRes, productsRes, blogsRes, schedulesRes, locationsRes, hrCompaniesRes, hrEmployeesRes, accCompaniesRes, accTxnsRes, accInvsRes, projectsRes, notifsRes]);

  const [prompt, setPrompt] = React.useState("");
  const [messages, setMessages] = React.useState([]);
  const [showPromptMenu, setShowPromptMenu] = React.useState(false);
  const [attachedFile, setAttachedFile] = React.useState("");
  const [listening, setListening] = React.useState(false);
  const fileRef = React.useRef(null);
  const endRef = React.useRef(null);

  const submitPrompt = React.useCallback((overrideText) => {
    const clean = String(overrideText ?? prompt).trim();
    if (!clean) return;
    const reply = buildReply(clean, liveData);
    setMessages((prev) => [
      ...prev,
      { id: `${Date.now()}-u`, role: "user", text: attachedFile ? `${clean} (${attachedFile})` : clean },
      { id: `${Date.now()}-a`, role: "assistant", ...reply },
    ]);
    if (!overrideText) setPrompt("");
    setAttachedFile("");
    setShowPromptMenu(false);
    setTimeout(() => endRef.current?.scrollIntoView({ behavior: "smooth" }), 50);
  }, [prompt, attachedFile, liveData]);

  const handleVoice = React.useCallback(() => {
    const SR = typeof window !== "undefined" && (window.SpeechRecognition || window.webkitSpeechRecognition);
    if (!SR) {
      showToast("Voice input is not supported in this browser", "info");
      return;
    }
    const rec = new SR();
    rec.lang = "en-US";
    rec.onstart = () => setListening(true);
    rec.onend = () => setListening(false);
    rec.onerror = () => setListening(false);
    rec.onresult = (e) => {
      const spoken = e.results?.[0]?.[0]?.transcript || "";
      if (spoken) setPrompt((p) => `${p ? `${p} ` : ""}${spoken}`.slice(0, MAX_CHARS));
    };
    rec.start();
  }, []);

  const hasChat = messages.length > 0;

  return (
    <Container
      version="v0"
      className="flex flex-column justify-between"
      style={{
        minHeight: "calc(100vh - 64px)",
        background: "radial-gradient(circle at 88% 12%, rgba(206, 214, 255, 0.55) 0%, transparent 45%), radial-gradient(circle at 12% 85%, rgba(249, 212, 236, 0.6) 0%, transparent 45%), #ffffff",
        padding: "24px 20px 18px",
        position: "relative",
      }}
    >
      <div className="w-full flex flex-column" style={{ maxWidth: 760, margin: "0 auto", flex: 1, justifyContent: hasChat ? "space-between" : "center" }}>
        {!hasChat ? (
          <div className="flex flex-column items-center text-center" style={{ marginBottom: 42 }}>
            <h1
              className="font-600 text-dark"
              style={{ fontSize: "clamp(26px, 3.6vw, 40px)", lineHeight: 1.22, letterSpacing: "-0.02em", marginBottom: 26 }}
            >
              What&apos;s on your mind
              <br />
              today, {firstName}?
            </h1>

            <div className="flex flex-wrap justify-center gap-10" style={{ maxWidth: 640 }}>
              {HERO_CHIPS.map((chip) => (
                <button
                  key={chip.id}
                  type="button"
                  onClick={() => submitPrompt(chip.prompt)}
                  className="bg-white flex items-center gap-8 px-14 py-9 cursor-pointer"
                  style={{
                    borderRadius: 10,
                    border: "1px solid #eef0f4",
                    boxShadow: "0 2px 10px rgba(15, 23, 42, 0.04)",
                    color: "#334155",
                    fontSize: 13,
                    fontWeight: 500,
                  }}
                >
                  <span
                    className="flex items-center justify-center rounded-5"
                    style={{ width: 22, height: 22, background: chip.bg }}
                  >
                    <Icon name={chip.icon} width="13" height="13" stroke={chip.color} />
                  </span>
                  <span>{chip.label}</span>
                </button>
              ))}
              <button
                type="button"
                onClick={() => setShowPromptMenu((p) => !p)}
                className="bg-white flex items-center px-14 py-9 cursor-pointer"
                style={{
                  borderRadius: 10,
                  border: "1px solid #eef0f4",
                  boxShadow: "0 2px 10px rgba(15, 23, 42, 0.04)",
                  color: "#475569",
                  fontSize: 13,
                  fontWeight: 500,
                }}
              >
                Others
              </button>
            </div>
          </div>
        ) : (
          <div className="flex flex-column gap-12 overflow-y-auto mb-14" style={{ maxHeight: "calc(100vh - 270px)", paddingRight: 4 }}>
            <div className="flex items-center justify-between mb-4">
              <span className="mini-text font-600 text-gray">Admin Workspace Assistant</span>
              <button
                type="button"
                onClick={() => setMessages([])}
                className="mini-text font-600 text-primary cursor-pointer"
                style={{ background: "transparent", border: "none", textDecoration: "underline" }}
              >
                New chat
              </button>
            </div>

            {messages.map((m) =>
              m.role === "user" ? (
                <div key={m.id} className="flex justify-end">
                  <div className="px-14 py-10 small-text font-500 text-white" style={{ background: "#0f172a", borderRadius: 14, maxWidth: "80%" }}>
                    {m.text}
                  </div>
                </div>
              ) : (
                <div key={m.id} className="bg-white border-ec p-16 flex flex-column gap-10" style={{ borderRadius: 16, boxShadow: "0 4px 18px rgba(15, 23, 42, 0.04)" }}>
                  <div>
                    <h4 className="small-text font-700 text-dark">{m.title}</h4>
                    <p className="mini-text text-gray mt-2">{m.text}</p>
                  </div>
                  {m.stats?.length > 0 && (
                    <div className="grid-cols-4 sm-grid-cols-2 gap-8">
                      {m.stats.map((st) => (
                        <div key={st.label} className="bg-forth rounded-5 p-10 border-ec">
                          <p className="mini-text text-gray">{st.label}</p>
                          <p className="mid-text font-700 mt-2" style={{ color: st.tone || "#0f172a" }}>{st.value}</p>
                        </div>
                      ))}
                    </div>
                  )}
                  {m.actions?.length > 0 && (
                    <div className="flex flex-wrap gap-6 pt-4">
                      {m.actions.map((act) => (
                        <button
                          key={act.path + act.label}
                          type="button"
                          onClick={() => navigate(act.path)}
                          className="px-10 py-6 rounded-5 mini-text font-600 cursor-pointer"
                          style={{ background: "#f8fafc", border: "1px solid #e2e8f0", color: "#0f172a" }}
                        >
                          {act.label} →
                        </button>
                      ))}
                    </div>
                  )}
                </div>
              ),
            )}
            <div ref={endRef} />
          </div>
        )}

        {/* Composer Card */}
        <div className="flex flex-column items-center w-full">
          {showPromptMenu && (
            <div
              className="bg-white border-ec w-full p-12 mb-10"
              style={{ borderRadius: 16, boxShadow: "0 10px 30px rgba(15, 23, 42, 0.08)" }}
            >
              <div className="flex items-center justify-between mb-8">
                <span className="mini-text font-600 text-dark">Workspace Quick Prompts</span>
                <button type="button" onClick={() => setShowPromptMenu(false)} className="mini-text text-gray cursor-pointer" style={{ background: "transparent", border: "none" }}>
                  Close
                </button>
              </div>
              <div className="grid-cols-2 sm-grid-cols-1 gap-6">
                {EXTRA_PROMPTS.map((item) => (
                  <button
                    key={item.prompt}
                    type="button"
                    onClick={() => submitPrompt(item.prompt)}
                    className="text-left p-8 rounded-5 bg-forth border-ec cursor-pointer flex items-center justify-between gap-8"
                  >
                    <span className="mini-text font-500 text-dark">{item.prompt}</span>
                    <span className="mini-text text-gray">{item.category}</span>
                  </button>
                ))}
              </div>
            </div>
          )}

          <form
            onSubmit={(e) => { e.preventDefault(); submitPrompt(); }}
            className="bg-white w-full p-16"
            style={{
              borderRadius: 20,
              border: "1px solid #ebeff5",
              boxShadow: "0 10px 34px rgba(15, 23, 42, 0.07)",
            }}
          >
            <div className="flex items-start gap-10">
              <textarea
                rows={2}
                maxLength={MAX_CHARS}
                value={prompt}
                onChange={(e) => setPrompt(e.target.value)}
                onKeyDown={(e) => {
                  if (e.key === "Enter" && !e.shiftKey) {
                    e.preventDefault();
                    submitPrompt();
                  }
                }}
                placeholder="Ask me anything"
                className="w-full small-text text-dark"
                style={{
                  border: "none",
                  outline: "none",
                  resize: "none",
                  background: "transparent",
                  fontFamily: "inherit",
                  lineHeight: 1.5,
                }}
              />
              <button
                type="submit"
                title="Send prompt"
                disabled={!prompt.trim()}
                className="flex items-center justify-center rounded-5 cursor-pointer"
                style={{
                  width: 34,
                  height: 34,
                  border: "none",
                  background: "transparent",
                  color: prompt.trim() ? "#0f172a" : "#94a3b8",
                  flexShrink: 0,
                }}
              >
                <Icon name="Send" width="18" height="18" />
              </button>
            </div>

            {attachedFile && (
              <div className="flex items-center gap-6 mb-8">
                <span className="mini-text bg-forth border-ec px-8 py-4 rounded-5 text-dark flex items-center gap-6">
                  <span>{attachedFile}</span>
                  <button type="button" onClick={() => setAttachedFile("")} style={{ border: "none", background: "transparent", cursor: "pointer" }}>×</button>
                </span>
              </div>
            )}

            <div className="flex flex-wrap items-center justify-between gap-8 mt-6">
              <div className="flex flex-wrap items-center gap-8">
                <input
                  ref={fileRef}
                  type="file"
                  style={{ display: "none" }}
                  onChange={(e) => {
                    const f = e.target.files?.[0];
                    if (f) setAttachedFile(f.name);
                  }}
                />
                <button
                  type="button"
                  onClick={() => fileRef.current?.click()}
                  className="flex items-center gap-6 px-12 py-6 bg-white cursor-pointer mini-text font-500 text-dark"
                  style={{ borderRadius: 20, border: "1px solid #e5e7eb" }}
                >
                  <Icon name="Paperclip" width="13" height="13" />
                  <span>Attach</span>
                </button>
                <button
                  type="button"
                  onClick={handleVoice}
                  className="flex items-center gap-6 px-12 py-6 cursor-pointer mini-text font-500"
                  style={{
                    borderRadius: 20,
                    border: `1px solid ${listening ? "#db2777" : "#e5e7eb"}`,
                    background: listening ? "#fdf2f8" : "#ffffff",
                    color: listening ? "#db2777" : "#0f172a",
                  }}
                >
                  <Icon name="Volume" width="13" height="13" />
                  <span>{listening ? "Listening..." : "Voice Message"}</span>
                </button>
                <button
                  type="button"
                  onClick={() => setShowPromptMenu((p) => !p)}
                  className="flex items-center gap-6 px-12 py-6 bg-white cursor-pointer mini-text font-500 text-dark"
                  style={{ borderRadius: 20, border: "1px solid #e5e7eb" }}
                >
                  <Icon name="Paperclip" width="13" height="13" />
                  <span>Browse Prompts</span>
                </button>
              </div>
              <span className="mini-text font-500 text-dark">{prompt.length}/{MAX_CHARS}</span>
            </div>
          </form>

          <p className="mini-text text-gray text-center mt-10" style={{ fontSize: 11 }}>
            Barasingha AI reads live workspace metrics. Please verify critical business details before taking action.
          </p>
        </div>
      </div>
    </Container>
  );
};

export default React.memo(AdminDash);

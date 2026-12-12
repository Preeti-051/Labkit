"use client";

import { useEffect, useMemo, useState, type FormEvent } from "react";

type Tab = "Equipment" | "Request" | "My Requests" | "Lab Desk";
type Item = {
  id: string;
  name: string;
  category: string;
  total_units: number;
  available_units: number;
};
type RequestStatus = "Pending" | "Approved" | "Rejected" | "Returned" | "Cancelled";
type RequestRecord = {
  id: string;
  student_name: string;
  roll_number: string;
  equipment_id: string;
  quantity: number;
  borrow_date: string;
  return_date: string;
  status: RequestStatus;
  fine?: number;
  final_fine?: number;
};
type DeskPayload = { requests: RequestRecord[]; today: string };

const tabs: Tab[] = ["Equipment", "Request", "My Requests", "Lab Desk"];
const money = (value: number) =>
  new Intl.NumberFormat("en-IN", {
    style: "currency",
    currency: "INR",
    maximumFractionDigits: 0,
  }).format(value);

function localDate() {
  const now = new Date();
  return new Date(now.getTime() - now.getTimezoneOffset() * 60_000).toISOString().slice(0, 10);
}
function addDays(date: string, days: number) {
  const value = new Date(`${date}T00:00:00Z`);
  value.setUTCDate(value.getUTCDate() + days);
  return value.toISOString().slice(0, 10);
}
function prettyDate(value: string) {
  if (!value) return "—";
  return new Intl.DateTimeFormat("en-IN", { day: "2-digit", month: "short", year: "numeric" })
    .format(new Date(`${value}T00:00:00`));
}
function categoryDescription(category: string) {
  if (category === "Boards") return "Programmable boards and development platforms.";
  if (category === "Sensors") return "Small components that help experiments sense the world.";
  if (category === "Instruments") return "Bench instruments for careful measurement and testing.";
  return "Useful components for building and prototyping.";
}
function statusClass(status: RequestStatus) {
  return status.toLowerCase();
}

function equipmentVisual(item: Item) {
  const name = item.name.toLowerCase();
  const variant = name.includes("multimeter")
    ? "meter"
    : name.includes("ultrasonic")
      ? "ultrasonic"
      : name.includes("arduino") || name.includes("raspberry") || name.includes("pico")
        ? "board"
        : name.includes("servo")
          ? "servo"
          : name.includes("motor")
            ? "motor"
            : name.includes("breadboard")
              ? "breadboard"
              : name.includes("jumper") || name.includes("wire")
                ? "wires"
                : "sensor";

  return (
    <div className={`device-render device-${variant}`} aria-hidden="true">
      {variant === "meter" && (
        <div className="meter-shell">
          <div className="meter-screen"><span>08.88</span><i>V DC</i></div>
          <div className="meter-dial"><i /></div>
          <div className="meter-ports"><i /><i /><i /></div>
        </div>
      )}
      {variant === "board" && (
        <div className="board-shell">
          <div className="board-usb" />
          <div className="board-chip"><i /><i /><i /><i /></div>
          <div className="board-label">LK / MCU</div>
          <div className="board-pins">{Array.from({ length: 10 }, (_, index) => <i key={index} />)}</div>
          <div className="board-pins bottom">{Array.from({ length: 10 }, (_, index) => <i key={index} />)}</div>
        </div>
      )}
      {variant === "ultrasonic" && (
        <div className="ultrasonic-shell">
          <div className="sensor-eye"><i /></div>
          <div className="sensor-eye"><i /></div>
          <div className="sensor-board-chip" />
          <div className="sensor-pins"><i /><i /><i /><i /></div>
        </div>
      )}
      {variant === "servo" && (
        <div className="servo-shell">
          <div className="servo-top"><i /><b /></div>
          <div className="servo-body"><i /><i /></div>
          <div className="servo-arm"><i /></div>
          <div className="servo-leads"><i /><i /><i /></div>
        </div>
      )}
      {variant === "motor" && (
        <div className="motor-shell">
          <div className="motor-can"><i /><i /><i /></div>
          <div className="motor-shaft" />
          <div className="motor-base" />
        </div>
      )}
      {variant === "breadboard" && (
        <div className="breadboard-shell">
          <div className="breadboard-rails"><i /><i /></div>
          <div className="breadboard-holes">{Array.from({ length: 48 }, (_, index) => <i key={index} />)}</div>
          <div className="breadboard-center" />
        </div>
      )}
      {variant === "wires" && (
        <div className="wires-shell">
          <i className="wire wire-one" /><i className="wire wire-two" />
          <i className="wire wire-three" /><i className="wire wire-four" />
          <span className="wire-terminal terminal-one" /><span className="wire-terminal terminal-two" />
          <span className="wire-terminal terminal-three" /><span className="wire-terminal terminal-four" />
        </div>
      )}
      {variant === "sensor" && (
        <div className="generic-sensor-shell">
          <div className="generic-sensor-eye"><i /></div>
          <div className="generic-sensor-chip" />
          <div className="generic-sensor-pins"><i /><i /><i /><i /></div>
        </div>
      )}
    </div>
  );
}

export default function Home() {
  const [tab, setTab] = useState<Tab>("Equipment");
  const [heroSelectedId, setHeroSelectedId] = useState("");
  const [items, setItems] = useState<Item[]>([]);
  const [deskRequests, setDeskRequests] = useState<RequestRecord[]>([]);
  const [myRequests, setMyRequests] = useState<RequestRecord[]>([]);
  const [today, setToday] = useState(localDate());
  const [search, setSearch] = useState("");
  const [category, setCategory] = useState("All");
  const [availableOnly, setAvailableOnly] = useState(false);
  const [notice, setNotice] = useState("");
  const [loading, setLoading] = useState(true);
  const [deskLoading, setDeskLoading] = useState(false);
  const [busyId, setBusyId] = useState("");
  const [studentName, setStudentName] = useState("");
  const [studentRoll, setStudentRoll] = useState("");
  const [selectedItem, setSelectedItem] = useState("");
  const [quantity, setQuantity] = useState(1);
  const [borrowDate, setBorrowDate] = useState("");
  const [returnDate, setReturnDate] = useState("");
  const [lookupRoll, setLookupRoll] = useState("");
  const [lookedUp, setLookedUp] = useState(false);
  const [deskFilter, setDeskFilter] = useState("All");

  const selected = items.find((item) => item.id === selectedItem);
  const heroFeaturedIndex = Math.max(0, items.findIndex((item) => item.id === heroSelectedId));
  const heroFeatured = items[heroFeaturedIndex] ?? items[0];
  const heroVisibleItems = items.length
    ? [-1, 0, 1].map((offset) => {
        const index = (heroFeaturedIndex + offset + items.length) % items.length;
        return { item: items[index], index, offset };
      })
    : [];
  const categories = useMemo(
    () => ["All", ...Array.from(new Set(items.map((item) => item.category))).sort()],
    [items],
  );
  const availableCount = items.reduce((total, item) => total + item.available_units, 0);
  const totalCount = items.reduce((total, item) => total + item.total_units, 0);
  const filteredItems = items.filter((item) => {
    const matchesSearch =
      item.name.toLowerCase().includes(search.toLowerCase()) ||
      item.id.toLowerCase().includes(search.toLowerCase());
    const matchesCategory = category === "All" || item.category === category;
    const matchesAvailability = !availableOnly || item.available_units > 0;
    return matchesSearch && matchesCategory && matchesAvailability;
  });
  const pendingCount = deskRequests.filter((request) => request.status === "Pending").length;
  const activeLoans = deskRequests.filter((request) => request.status === "Approved").length;
  const overdueCount = deskRequests.filter(
    (request) => request.status === "Approved" && request.return_date < today,
  ).length;

  useEffect(() => {
    if (!borrowDate) setBorrowDate(today);
    if (!returnDate) setReturnDate(addDays(today, 3));
  }, [today, borrowDate, returnDate]);

  useEffect(() => {
    async function initialise() {
      try {
        const [equipmentResponse, healthResponse] = await Promise.all([
          fetch("/api/equipment", { cache: "no-store" }),
          fetch("/api/health", { cache: "no-store" }),
        ]);
        if (!equipmentResponse.ok) throw new Error("The equipment catalogue could not be loaded.");
        const equipment = (await equipmentResponse.json()) as Item[];
        setItems(equipment);
        setHeroSelectedId((current) =>
          current && equipment.some((item) => item.id === current)
            ? current
            : (equipment.find((item) => item.name === "Digital Multimeter")?.id ?? equipment[0]?.id ?? ""),
        );
        if (healthResponse.ok) {
          const health = (await healthResponse.json()) as { today?: string };
          if (health.today) setToday(health.today);
        }
      } catch (error) {
        setNotice(error instanceof Error ? error.message : "Unable to connect to LabKit.");
      } finally {
        setLoading(false);
      }
    }
    void initialise();
  }, []);

  useEffect(() => {
    const heroElement = document.querySelector<HTMLElement>(".hero");
    if (!heroElement || window.matchMedia("(prefers-reduced-motion: reduce)").matches) return;

    let frame = 0;
    const updateScrollScene = () => {
      window.cancelAnimationFrame(frame);
      frame = window.requestAnimationFrame(() => {
        const bounds = heroElement.getBoundingClientRect();
        const span = Math.max(1, heroElement.offsetHeight * 0.62);
        const progress = Math.min(1, Math.max(0, -bounds.top / span));
        heroElement.style.setProperty("--scene-progress", progress.toFixed(3));
      });
    };
    const updatePointerScene = (event: PointerEvent) => {
      if (event.pointerType === "touch" || window.matchMedia("(hover: none)").matches) return;
      const bounds = heroElement.getBoundingClientRect();
      const x = ((event.clientX - bounds.left) / Math.max(1, bounds.width) - 0.5) * 2;
      const y = ((event.clientY - bounds.top) / Math.max(1, bounds.height) - 0.5) * 2;
      heroElement.style.setProperty("--pointer-x", Math.max(-1, Math.min(1, x)).toFixed(3));
      heroElement.style.setProperty("--pointer-y", Math.max(-1, Math.min(1, y)).toFixed(3));
    };
    const resetPointerScene = () => {
      heroElement.style.setProperty("--pointer-x", "0");
      heroElement.style.setProperty("--pointer-y", "0");
    };

    window.addEventListener("scroll", updateScrollScene, { passive: true });
    window.addEventListener("resize", updateScrollScene);
    heroElement.addEventListener("pointermove", updatePointerScene);
    heroElement.addEventListener("pointerleave", resetPointerScene);
    updateScrollScene();

    return () => {
      window.cancelAnimationFrame(frame);
      window.removeEventListener("scroll", updateScrollScene);
      window.removeEventListener("resize", updateScrollScene);
      heroElement.removeEventListener("pointermove", updatePointerScene);
      heroElement.removeEventListener("pointerleave", resetPointerScene);
    };
  }, [tab]);


  useEffect(() => {
    const targets = Array.from(document.querySelectorAll<HTMLElement>(
      ".metrics-strip, .section-heading, .catalogue-tools, .category-row, .equipment-card, .request-aside, .request-form, .lookup-panel, .request-row, .desk-overview, .desk-heading, .desk-row, .desk-footnote",
    ));
    const reduceMotion = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
    if (reduceMotion || !("IntersectionObserver" in window)) {
      targets.forEach((target) => target.classList.add("is-visible"));
      return;
    }

    document.documentElement.classList.add("motion-ready");
    const observer = new IntersectionObserver(
      (entries) => {
        entries.forEach((entry) => {
          if (entry.isIntersecting) {
            entry.target.classList.add("is-visible");
            observer.unobserve(entry.target);
          }
        });
      },
      { threshold: 0.12, rootMargin: "0px 0px -6% 0px" },
    );
    targets.forEach((target, index) => {
      target.classList.add("reveal-on-scroll");
      if (target.classList.contains("equipment-card")) {
        target.style.setProperty("--reveal-delay", `${Math.min(index, 5) * 65}ms`);
      }
      observer.observe(target);
    });

    return () => observer.disconnect();
  }, [tab, filteredItems.length, search, category, availableOnly, lookedUp, myRequests.length, deskRequests.length, deskLoading]);

  useEffect(() => {
    if (tab !== "Lab Desk") return;
    let cancelled = false;
    async function fetchDesk() {
      setDeskLoading(true);
      try {
        const response = await fetch("/api/lab-desk/requests", { cache: "no-store" });
        const data = (await response.json()) as DeskPayload & { error?: string };
        if (!response.ok) throw new Error(data.error || "The lab desk could not be loaded.");
        if (!cancelled) {
          setDeskRequests(data.requests || []);
          if (data.today) setToday(data.today);
        }
      } catch (error) {
        if (!cancelled) setNotice(error instanceof Error ? error.message : "Unable to load the queue.");
      } finally {
        if (!cancelled) setDeskLoading(false);
      }
    }
    void fetchDesk();
    return () => {
      cancelled = true;
    };
  }, [tab]);

  async function refreshEquipment() {
    const response = await fetch("/api/equipment", { cache: "no-store" });
    if (!response.ok) throw new Error("Could not refresh equipment stock.");
    setItems((await response.json()) as Item[]);
  }

  async function refreshDesk() {
    const response = await fetch("/api/lab-desk/requests", { cache: "no-store" });
    const data = (await response.json()) as DeskPayload & { error?: string };
    if (!response.ok) throw new Error(data.error || "Could not refresh the request queue.");
    setDeskRequests(data.requests || []);
    if (data.today) setToday(data.today);
  }

  async function fetchMyRequests(roll: string) {
    const response = await fetch(`/api/requests?roll=${encodeURIComponent(roll.trim())}`, {
      cache: "no-store",
    });
    const data = (await response.json()) as RequestRecord[] & { error?: string };
    if (!response.ok) throw new Error((data as { error?: string }).error || "Could not find requests.");
    setMyRequests(data as RequestRecord[]);
    setLookedUp(true);
  }

  async function submitRequest(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    const roll = studentRoll.trim();
    if (!studentName.trim() || !roll || !selectedItem || !borrowDate || !returnDate) {
      setNotice("Please complete each field before submitting.");
      return;
    }
    const duration =
      (Date.parse(`${returnDate}T00:00:00Z`) - Date.parse(`${borrowDate}T00:00:00Z`)) /
      86_400_000;
    if (borrowDate < today) {
      setNotice("The borrow date cannot be in the past.");
      return;
    }
    if (duration < 0 || duration > 7) {
      setNotice("Choose a return date between the borrow date and 7 days later.");
      return;
    }
    try {
      const response = await fetch("/api/requests", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          studentName: studentName.trim(),
          rollNumber: roll,
          equipmentId: selectedItem,
          quantity,
          borrowDate,
          returnDate,
        }),
      });
      const data = (await response.json()) as { error?: string; message?: string };
      if (!response.ok) throw new Error(data.error || "Your request could not be submitted.");
      setNotice(data.message || "Your request has been submitted.");
      setLookupRoll(roll);
      setStudentName("");
      setStudentRoll("");
      setSelectedItem("");
      setQuantity(1);
      await fetchMyRequests(roll);
      setTab("My Requests");
      await refreshEquipment();
    } catch (error) {
      setNotice(error instanceof Error ? error.message : "Request failed. Please retry.");
    }
  }

  async function runAction(url: string, id = "") {
    setBusyId(id || url);
    try {
      const response = await fetch(url, { method: "POST" });
      const data = (await response.json()) as { error?: string; message?: string; status?: string };
      if (!response.ok) throw new Error(data.error || "That action could not be completed.");
      setNotice(data.message || (data.status ? `Request marked ${data.status.toLowerCase()}.` : "Changes saved."));
      await Promise.all([refreshEquipment(), refreshDesk()]);
      if (lookupRoll) await fetchMyRequests(lookupRoll);
    } catch (error) {
      setNotice(error instanceof Error ? error.message : "Action failed. Please retry.");
    } finally {
      setBusyId("");
    }
  }

  async function lookupRequests(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (!lookupRoll.trim()) {
      setNotice("Enter your roll number to look up your requests.");
      return;
    }
    try {
      await fetchMyRequests(lookupRoll);
    } catch (error) {
      setMyRequests([]);
      setLookedUp(true);
      setNotice(error instanceof Error ? error.message : "Lookup failed.");
    }
  }

  async function changeDemoDate(value: string) {
    setToday(value);
    try {
      const response = await fetch("/api/lab-desk/today", {
        method: "PUT",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ date: value }),
      });
      const data = (await response.json()) as { error?: string };
      if (!response.ok) throw new Error(data.error || "Could not update the demo date.");
      setNotice("Demo date updated. Overdue fees have been recalculated.");
      await refreshDesk();
    } catch (error) {
      setNotice(error instanceof Error ? error.message : "Date update failed.");
    }
  }

  function goToRequest(itemId = "") {
    if (itemId) setSelectedItem(itemId);
    setTab("Request");
  }

  return (
    <main className="app-shell">
      <div className="ambient ambient-one" aria-hidden="true" />
      <div className="ambient ambient-two" aria-hidden="true" />

      <header className="topbar">
        <button className="brand" onClick={() => setTab("Equipment")} aria-label="LabKit home">
          <span className="brand-mark">L<span>K</span></span>
          <span className="brand-copy">
            <strong>labkit<span>.</span></strong>
            <small>THE INSTRUMENT INDEX</small>
          </span>
        </button>

        <nav className="desktop-nav" aria-label="Main navigation">
          {tabs.map((name, index) => (
            <button
              key={name}
              className={tab === name ? "nav-link active" : "nav-link"}
              onClick={() => setTab(name)}
            >
              <span className="nav-index">0{index + 1}</span>
              {name}
            </button>
          ))}
        </nav>

        <div className="system-status">
          <span className="status-pulse" />
          <span>LAB SYSTEM</span>
          <b>ONLINE</b>
        </div>
      </header>

      <section className="hero">
        <div className="hero-copy">
          <div className="eyebrow"><span className="eyebrow-line" /> STUDENT LABORATORY / EQUIPMENT LENDING</div>
          <h1>
            {tab === "Equipment" && <>Curiosity looks<br /><em>good on you.</em></>}
            {tab === "Request" && <>Your next idea<br /><em>starts here.</em></>}
            {tab === "My Requests" && <>Everything you<br /><em>have in motion.</em></>}
            {tab === "Lab Desk" && <>Keep the lab<br /><em>moving.</em></>}
          </h1>
          <p>
            {tab === "Equipment" && "A brighter little universe of lab tools, clever components and instruments ready for your next experiment."}
            {tab === "Request" && "Choose what you need. We’ll keep track of the details from here."}
            {tab === "My Requests" && "A clear view of your equipment requests, active loans and returns."}
            {tab === "Lab Desk" && "Review requests, protect shared stock and keep every hand-off organised."}
          </p>
          <div className="hero-actions">
            {tab === "Equipment" && <button className="button-primary" onClick={() => goToRequest()}>Make a request <span>↗</span></button>}
            {tab !== "Equipment" && <button className="button-primary" onClick={() => setTab("Equipment")}>Browse equipment <span>↗</span></button>}
            <span className="hero-note"><span className="mini-spark">✳</span> BUILT FOR BETTER EXPERIMENTS</span>
          </div>
        </div>

        <div className="hero-art" aria-label="Featured laboratory instrument">
          <div className="hero-scene-glow hero-scene-glow-a" />
          <div className="hero-scene-glow hero-scene-glow-b" />
          <div className="hero-orbit hero-orbit-a" />
          <div className="hero-orbit hero-orbit-b" />
          <div className="hero-orbit hero-orbit-c" />
          <div className="hero-scene-topline">
            <span><i /> LIVE COLLECTION</span>
            <b>OBJECT / {String(heroFeaturedIndex + 1).padStart(2, "0")}</b>
          </div>
          <div className="hero-stage">
            <div className="hero-stage-ring" />
            <div className="hero-stage-shadow" />
            <div className="hero-product-card" key={heroFeatured?.id ?? "empty"}>
              <div className="hero-product-top">
                <span>LABKIT / FIELD OBJECT</span>
                <b><i /> {heroFeatured && heroFeatured.available_units > 0 ? "READY TO BORROW" : "IN THE COLLECTION"}</b>
              </div>
              <div className={`hero-product-render illustration-${heroFeatured?.category.toLowerCase() ?? "boards"}`}>
                {heroFeatured ? equipmentVisual(heroFeatured) : <span className="hero-loading-mark">LK</span>}
              </div>
              <div className="hero-product-bottom">
                <div>
                  <small>FEATURED INSTRUMENT</small>
                  <strong>{heroFeatured?.name ?? "Explore the collection"}</strong>
                </div>
                <span className="hero-product-index">{String(heroFeaturedIndex + 1).padStart(2, "0")}</span>
              </div>
            </div>
          </div>
          <div className="hero-float-tag hero-float-tag-one"><span>01</span> PRECISION TOOLS</div>
          <div className="hero-float-tag hero-float-tag-two"><span>✳</span> SHARED INVENTORY</div>
          <div className="hero-scene-footer">
            <div className="hero-scene-caption">
              <span>SELECTED OBJECT / {heroFeatured ? heroFeatured.id : "—"}</span>
              <strong>{heroFeatured?.name ?? "Explore the collection"}</strong>
              <small>{heroFeatured ? `${heroFeatured.available_units} OF ${heroFeatured.total_units} UNITS AVAILABLE` : "LOADING LIVE INVENTORY"}</small>
            </div>
            <div className="hero-scene-controls">
              <button type="button" aria-label="Previous equipment" onClick={() => {
                if (items.length) setHeroSelectedId(items[(heroFeaturedIndex - 1 + items.length) % items.length].id);
              }}>←</button>
              <button type="button" aria-label="Next equipment" onClick={() => {
                if (items.length) setHeroSelectedId(items[(heroFeaturedIndex + 1) % items.length].id);
              }}>→</button>
              <button type="button" className="hero-scene-request" disabled={!heroFeatured || heroFeatured.available_units <= 0} onClick={() => heroFeatured && goToRequest(heroFeatured.id)}>REQUEST THIS ↗</button>
            </div>
          </div>
        </div>
      </section>

      <div className="motion-ribbon" aria-label="LabKit: discover, borrow, make">
        <div className="ribbon-track">
          <span>DISCOVER SOMETHING NEW</span><b>✳</b><span>BORROW WITH PURPOSE</span><b>✳</b><span>MAKE A LITTLE MAGIC</span><b>✳</b>
          <span>DISCOVER SOMETHING NEW</span><b>✳</b><span>BORROW WITH PURPOSE</span><b>✳</b><span>MAKE A LITTLE MAGIC</span><b>✳</b>
        </div>
      </div>

      <section className="metrics-strip" aria-label="Catalogue summary">
        <div className="metric">
          <span className="metric-icon">▦</span>
          <div><small>IN THE CATALOGUE</small><strong>{items.length.toString().padStart(2, "0")} <span>items</span></strong></div>
        </div>
        <div className="metric">
          <span className="metric-icon blue">◉</span>
          <div><small>READY TO BORROW</small><strong>{availableCount.toString().padStart(2, "0")} <span>units</span></strong></div>
        </div>
        <div className="metric metric-last">
          <span className="metric-icon pale">⌁</span>
          <div><small>SHARED STOCK</small><strong>{totalCount.toString().padStart(2, "0")} <span>total units</span></strong></div>
        </div>
        <div className="metric-date"><span>YOUR LAB / YOUR NEXT IDEA</span><b>{today || localDate()}</b></div>
      </section>

      {notice && (
        <div className="toast" role="status">
          <span className="toast-mark">✓</span>
          <span>{notice}</span>
          <button onClick={() => setNotice("")} aria-label="Dismiss message">×</button>
        </div>
      )}

      <div className="section-heading">
        <div>
          <span className="section-kicker">0{tabs.indexOf(tab) + 1} / 04 — {tab.toUpperCase()}</span>
          <h2>
            {tab === "Equipment" && "Find your instrument."}
            {tab === "Request" && "A few details, then done."}
            {tab === "My Requests" && "Your request history."}
            {tab === "Lab Desk" && "The request desk."}
          </h2>
        </div>
        <span className="section-side-note">LABKIT <i>·</i> EDITION 01</span>
      </div>

      {tab === "Equipment" && (
        <section className="catalogue-section">
          <div className="catalogue-tools">
            <label className="search-box">
              <span>⌕</span>
              <input
                value={search}
                onChange={(event) => setSearch(event.target.value)}
                placeholder="Search instruments, boards, sensors..."
                aria-label="Search equipment"
              />
              <kbd>⌘ K</kbd>
            </label>
            <label className="available-toggle">
              <input
                type="checkbox"
                checked={availableOnly}
                onChange={(event) => setAvailableOnly(event.target.checked)}
              />
              <span className="toggle-track"><i /></span>
              Available only
            </label>
          </div>

          <div className="category-row" aria-label="Filter by category">
            {categories.map((name) => (
              <button key={name} className={category === name ? "category-chip selected" : "category-chip"} onClick={() => setCategory(name)}>
                {name === "All" ? "Everything" : name}
                {name === "All" && <span>{items.length}</span>}
              </button>
            ))}
            <span className="results-count">{filteredItems.length} RESULTS</span>
          </div>

          {loading ? (
            <div className="catalogue-grid">
              {[0, 1, 2, 3, 4, 5].map((value) => <div className="skeleton-card" key={value} />)}
            </div>
          ) : filteredItems.length ? (
            <div className="catalogue-grid">
              {filteredItems.map((item, index) => (
                <article className={index === 0 ? "equipment-card equipment-card-featured" : "equipment-card"} style={{ "--card-index": index } as React.CSSProperties} key={item.id}>
                  <div className="card-topline">
                    <span className="item-category">{item.category}</span>
                    <span className="item-id">{index === 0 ? "EDITOR'S PICK" : item.id}</span>
                  </div>
                  <div className={`item-illustration illustration-${item.category.toLowerCase()}`} aria-hidden="true">
                    <span className="visual-index">FIG / {String(index + 1).padStart(2, "0")}</span>
                    {equipmentVisual(item)}
                    <span className="visual-caption">LABKIT · INSTRUMENT INDEX</span>
                  </div>
                  <div className="item-copy">
                    <h3>{item.name}</h3>
                    <p>{categoryDescription(item.category)}</p>
                  </div>
                  <div className="stock-row">
                    <div className="stock-copy">
                      <strong>{item.available_units.toString().padStart(2, "0")}</strong>
                      <span>of {item.total_units} available</span>
                    </div>
                    <span className={item.available_units > 0 ? "stock-state in-stock" : "stock-state out-stock"}>
                      <i /> {item.available_units > 0 ? "AVAILABLE" : "OUT OF STOCK"}
                    </span>
                  </div>
                  <div className="stock-meter"><i style={{ width: `${item.total_units ? (item.available_units / item.total_units) * 100 : 0}%` }} /></div>
                  <button className="card-action" disabled={item.available_units <= 0} onClick={() => goToRequest(item.id)}>
                    {item.available_units > 0 ? "Request this item" : "Currently unavailable"} <span>↗</span>
                  </button>
                </article>
              ))}
            </div>
          ) : (
            <div className="empty-state">
              <span className="empty-symbol">⌕</span>
              <h3>No instruments found</h3>
              <p>Try another search or clear the selected category and availability filters.</p>
              <button className="text-button" onClick={() => { setSearch(""); setCategory("All"); setAvailableOnly(false); }}>Clear filters ↗</button>
            </div>
          )}
        </section>
      )}

      {tab === "Request" && (
        <section className="request-layout">
          <aside className="request-aside">
            <span className="aside-index">REQUEST NOTE / 01</span>
            <h3>Borrow well.<br /><em>Build something.</em></h3>
            <p>Requests are reviewed by the lab desk. Approved loans reduce the available stock count until the item is returned.</p>
            <div className="aside-rule" />
            <div className="aside-tip"><span>✳</span><div><b>GOOD TO KNOW</b><small>You can borrow up to 2 units per request, for a maximum of 7 days.</small></div></div>
            <button className="back-link" onClick={() => setTab("Equipment")}>← Back to catalogue</button>
          </aside>

          <form className="request-form" onSubmit={submitRequest}>
            <div className="form-heading"><div><span>THE DETAILS</span><h3>Equipment request</h3></div><b>LK / FORM 01</b></div>
            <div className="form-grid">
              <label className="field full">
                <span>Student name <b>*</b></span>
                <input value={studentName} onChange={(event) => setStudentName(event.target.value)} placeholder="e.g. Aanya Sharma" maxLength={100} required />
              </label>
              <label className="field full">
                <span>Roll number <b>*</b></span>
                <input value={studentRoll} onChange={(event) => setStudentRoll(event.target.value)} placeholder="Enter your roll number" maxLength={40} required />
              </label>
              <label className="field full">
                <span>Equipment <b>*</b></span>
                <select value={selectedItem} onChange={(event) => setSelectedItem(event.target.value)} required>
                  <option value="">Choose from the catalogue</option>
                  {items.map((item) => <option key={item.id} value={item.id} disabled={item.available_units <= 0}>{item.name} — {item.available_units} available</option>)}
                </select>
                {selected && <small className="field-hint">{selected.category} / {selected.id} · {selected.available_units} available now</small>}
              </label>
              <label className="field">
                <span>Quantity <b>*</b></span>
                <select value={quantity} onChange={(event) => setQuantity(Number(event.target.value))}>
                  <option value={1}>01 unit</option>
                  <option value={2}>02 units</option>
                </select>
              </label>
              <label className="field">
                <span>Borrow date <b>*</b></span>
                <input type="date" min={today} value={borrowDate} onChange={(event) => { setBorrowDate(event.target.value); if (returnDate < event.target.value) setReturnDate(event.target.value); }} required />
              </label>
              <label className="field full">
                <span>Return by <b>*</b></span>
                <input type="date" min={borrowDate || today} max={borrowDate ? addDays(borrowDate, 7) : addDays(today, 7)} value={returnDate} onChange={(event) => setReturnDate(event.target.value)} required />
                <small className="field-hint">Return date must be within 7 days of the borrow date.</small>
              </label>
            </div>
            <div className="form-footer">
              <span><i /> REQUIRED FIELDS</span>
              <button className="button-primary" type="submit">Send request <span>↗</span></button>
            </div>
          </form>
        </section>
      )}

      {tab === "My Requests" && (
        <section className="my-requests-section">
          <form className="lookup-panel" onSubmit={lookupRequests}>
            <div><span>STUDENT LOOKUP</span><h3>Find your requests.</h3><p>Enter the roll number used when you submitted a request.</p></div>
            <div className="lookup-input-wrap">
              <input value={lookupRoll} onChange={(event) => { setLookupRoll(event.target.value); setLookedUp(false); }} placeholder="Your roll number" aria-label="Your roll number" required />
              <button className="button-primary" type="submit">Look up <span>↗</span></button>
            </div>
          </form>

          {lookedUp && (
            <div className="request-results">
              <div className="results-heading"><div><span>RECORDS / {myRequests.length.toString().padStart(2, "0")}</span><h3>Requests for {lookupRoll}</h3></div><span>PRIVATE LOOKUP VIEW</span></div>
              {myRequests.length ? myRequests.map((request) => (
                <article className="request-row" key={request.id}>
                  <div className="request-row-main">
                    <span className="request-id">{request.id}</span>
                    <h4>{items.find((item) => item.id === request.equipment_id)?.name || request.equipment_id}</h4>
                    <small>{request.student_name} · Qty {request.quantity}</small>
                  </div>
                  <div className="request-dates"><span>COLLECT</span><b>{prettyDate(request.borrow_date)}</b><i>→</i><span>RETURN BY</span><b>{prettyDate(request.return_date)}</b></div>
                  <span className={`request-status ${statusClass(request.status)}`}>{request.status}</span>
                  <div className="fine-cell"><small>FINAL / CURRENT FINE</small><b>{money(request.fine ?? request.final_fine ?? 0)}</b></div>
                  {request.status === "Pending" && (
                    <button className="subtle-action" disabled={busyId === request.id} onClick={() => runAction(`/api/requests/${request.id}/cancel`, request.id)}>
                      {busyId === request.id ? "Cancelling…" : "Cancel request"}
                    </button>
                  )}
                </article>
              )) : (
                <div className="empty-state compact"><span className="empty-symbol">⌁</span><h3>No requests yet</h3><p>There are no requests recorded for that roll number.</p><button className="text-button" onClick={() => setTab("Equipment")}>Browse equipment ↗</button></div>
              )}
            </div>
          )}
          {!lookedUp && <div className="lookup-empty"><span className="lookup-empty-mark">01 /</span><p>Your requests will appear here after you look them up.</p></div>}
        </section>
      )}

      {tab === "Lab Desk" && (
        <section className="desk-section">
          <div className="desk-overview">
            <div className="desk-stat"><span>WAITING FOR REVIEW</span><strong>{pendingCount.toString().padStart(2, "0")}</strong><i className="stat-line pink-line" /></div>
            <div className="desk-stat"><span>ACTIVE LOANS</span><strong>{activeLoans.toString().padStart(2, "0")}</strong><i className="stat-line blue-line" /></div>
            <div className="desk-stat"><span>OVERDUE TODAY</span><strong>{overdueCount.toString().padStart(2, "0")}</strong><i className="stat-line coral-line" /></div>
            <div className="desk-date-card"><label htmlFor="demo-date">DEMO DATE / SIMULATOR</label><input id="demo-date" type="date" value={today} onChange={(event) => void changeDemoDate(event.target.value)} /><small>Used to calculate late fees</small></div>
          </div>

          <div className="desk-heading">
            <div><span>OPERATIONS / 01</span><h3>Request queue</h3></div>
            <span className="queue-total">{deskRequests.length.toString().padStart(2, "0")} TOTAL RECORDS</span>
          </div>
          <div className="desk-filters">
            {["All", "Pending", "Approved", "Returned", "Rejected", "Cancelled"].map((value) => (
              <button key={value} className={deskFilter === value ? "desk-filter active" : "desk-filter"} onClick={() => setDeskFilter(value)}>{value}</button>
            ))}
            <button className="refresh-button" onClick={() => { setDeskLoading(true); void refreshDesk().catch((error) => setNotice(error instanceof Error ? error.message : "Refresh failed.")).finally(() => setDeskLoading(false)); }}>↻ Refresh</button>
          </div>

          {deskLoading ? <div className="desk-loading">Refreshing request queue…</div> : (
            <div className="desk-list">
              {deskRequests.filter((request) => deskFilter === "All" || request.status === deskFilter).map((request) => {
                const isOverdue = request.status === "Approved" && request.return_date < today;
                return (
                  <article className="desk-row" key={request.id}>
                    <div className="desk-person"><span className="request-id">{request.id}</span><h4>{request.student_name}</h4><small>{request.roll_number}</small></div>
                    <div className="desk-item"><b>{items.find((item) => item.id === request.equipment_id)?.name || request.equipment_id}</b><small>Quantity / {request.quantity}</small></div>
                    <div className="desk-period"><small>{prettyDate(request.borrow_date)}</small><i>→</i><small>{prettyDate(request.return_date)}</small>{isOverdue && <em>OVERDUE</em>}</div>
                    <span className={`request-status ${statusClass(request.status)}`}>{request.status}</span>
                    <div className="desk-fine"><small>FINE</small><b>{money(request.fine ?? request.final_fine ?? 0)}</b></div>
                    <div className="desk-actions">
                      {request.status === "Pending" && <>
                        <button className="approve-button" disabled={busyId === request.id} onClick={() => runAction(`/api/lab-desk/${request.id}/approve`, request.id)}>Approve</button>
                        <button className="reject-button" disabled={busyId === request.id} onClick={() => runAction(`/api/lab-desk/${request.id}/reject`, request.id)}>Reject</button>
                      </>}
                      {request.status === "Approved" && <button className="return-button" disabled={busyId === request.id} onClick={() => runAction(`/api/lab-desk/${request.id}/return`, request.id)}>Mark returned</button>}
                      {busyId === request.id && <small>Saving…</small>}
                    </div>
                  </article>
                );
              })}
              {!deskRequests.length && <div className="empty-state compact"><span className="empty-symbol">⌁</span><h3>The queue is clear</h3><p>New student requests will show up here.</p></div>}
              {!!deskRequests.length && !deskRequests.some((request) => deskFilter === "All" || request.status === deskFilter) && <div className="empty-state compact"><h3>Nothing in this view</h3><p>Try another status filter.</p></div>}
            </div>
          )}
          <p className="desk-footnote"><span>✳</span> Pending requests do not reserve stock. Approval checks live availability again. Late returns accrue ₹10 per calendar day.</p>
        </section>
      )}

      <footer className="footer">
        <div className="footer-brand"><b>labkit<span>.</span></b><small>THE INSTRUMENT INDEX</small></div>
        <span>MADE FOR THE NEXT BIG IDEA.</span>
        <span>LOCAL DATABASE / DEMO BUILD</span>
      </footer>

      <nav className="mobile-nav" aria-label="Mobile navigation">
        {tabs.map((name, index) => (
          <button key={name} className={tab === name ? "mobile-link active" : "mobile-link"} onClick={() => setTab(name)}>
            <span>{["▦", "＋", "≡", "⌘"][index]}</span><small>{name}</small>
          </button>
        ))}
      </nav>
    </main>
  );
}
